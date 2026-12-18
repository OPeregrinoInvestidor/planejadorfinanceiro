/* Bloqueio do app com PIN.
   A pessoa liga no Perfil: cria um PIN de 4 a 8 números e escolhe quando o app bloqueia (assim que sai do app, ou depois de 1 ou 5 minutos fora).
   Com o bloqueio ligado, o app pede o PIN ao abrir e ao voltar para ele, e esconde tudo enquanto não for digitado.
   - O PIN vale só para este aparelho (fica em localStorage "pi-bloqueio"). Guardamos só um resumo (PBKDF2 com sal), nunca o PIN.
   - Ele esconde os números de quem pegar o celular ou o computador destravado. Não é criptografia: os dados do navegador continuam como antes.
   - Errou 5 vezes: espera 30 segundos, e o tempo dobra a cada novo erro (até 15 minutos).
   - Esqueceu o PIN: com conta, sai da conta neste aparelho e entra de novo com e-mail e senha (os dados estão na conta).
     Sem conta, só dá para apagar os dados deste aparelho e começar de novo.
   - Recarregar a página (trocar o país, atualização do app) não pede o PIN de novo, desde que a pessoa não tenha saído do app.
   Este arquivo carrega logo no começo do <body>, antes do resto, para a tela de bloqueio aparecer antes de qualquer número. */
(function () {
'use strict';
var K = 'pi-bloqueio', KS = 'pi-bloqueio-s', LK = 'peregrino-investidor-v1';
var T = window.T || function (s) { return s; }, tl = window.t || function (s) { var a = [].slice.call(arguments, 1), r = ''; for (var i = 0; i < s.length; i++) r += s[i] + (i < a.length ? a[i] : ''); return r; };
var ITER = 120000, MAXF = 5;
function cfg() { try { var c = JSON.parse(localStorage.getItem(K) || 'null'); return c && c.h && c.s ? c : null; } catch (e) { return null; } }
function gravar(c) { try { if (c) localStorage.setItem(K, JSON.stringify(c)); else localStorage.removeItem(K); } catch (e) {} }
function ses() { try { return JSON.parse(sessionStorage.getItem(KS) || 'null') || {}; } catch (e) { return {}; } }
function gravarSes(o) { try { sessionStorage.setItem(KS, JSON.stringify(o)); } catch (e) {} }
function espera(c) { return c && c.t ? c.t * 1000 : 0; }
function comConta() { try { return Object.keys(localStorage).some(function (k) { return /^sb-.+-auth-token$/.test(k); }); } catch (e) { return false; } }

var b64 = function (u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
var deB64 = function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function resumo(pin, sal, it) {
  var c = window.crypto && crypto.subtle;
  if (!c) return Promise.reject(new Error('sem-crypto'));
  return c.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
    .then(function (k) { return c.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: it }, k, 256); })
    .then(function (b) { return b64(new Uint8Array(b)); });
}
function novoCfg(pin, t) {
  var sal = crypto.getRandomValues(new Uint8Array(16));
  return resumo(pin, sal, ITER).then(function (h) { return { v: 1, s: b64(sal), h: h, it: ITER, l: pin.length, t: t || 0, f: 0, ate: 0 }; });
}
function confere(pin, c) {
  return resumo(pin, deB64(c.s), c.it || ITER).then(function (h) {
    /* comparação sem atalho, para não vazar por tempo */
    var d = h.length ^ c.h.length; for (var i = 0; i < h.length && i < c.h.length; i++) d |= h.charCodeAt(i) ^ c.h.charCodeAt(i);
    return d === 0;
  });
}

/* ---------- Estado: bloqueado ou não ---------- */
var html = document.documentElement, preso = false, indo = false, escolhendo = 0, filaModal = [];
function bloquear() {
  if (!cfg()) return;
  preso = true; html.classList.add('pin-on'); gravarSes({ ok: 0 });
  var el = document.getElementById('pinLock'); if (el) { el.hidden = false; montar(); }
  try { var a = document.activeElement; if (a && a.blur && a !== document.body) a.blur(); } catch (e) {}
}
function liberar() {
  preso = false; html.classList.remove('pin-on'); gravarSes({ ok: 1, saiu: 0 });
  var el = document.getElementById('pinLock'); if (el) el.hidden = true;
  digitado = '';
  /* janelas que o app tentou abrir enquanto estava bloqueado */
  var f = filaModal; filaModal = []; f.forEach(function (d) { try { if (d.isConnected && !d.open) abrirModal.call(d); } catch (e) {} });
  try { window.dispatchEvent(new Event('pi-desbloqueado')); } catch (e) {}
}

/* Ao abrir: pede o PIN, a não ser que seja só uma recarga de quem já estava com o app aberto. */
(function () {
  var c = cfg(); if (!c) return;
  var s = ses(), agora = Date.now();
  if (s.ok && (!s.saiu || agora - s.saiu < Math.max(3000, espera(c)))) { gravarSes({ ok: 1, saiu: 0 }); return; }
  preso = true; html.classList.add('pin-on');
  var box = document.getElementById('pinLock'); if (box) { box.hidden = false; montar(); }
})();

/* Uma janela (dialog) aberta como modal deixaria a tela do PIN sem resposta: enquanto bloqueado, ela espera o desbloqueio. */
var abrirModal = window.HTMLDialogElement && HTMLDialogElement.prototype.showModal;
if (abrirModal) HTMLDialogElement.prototype.showModal = function () {
  if (preso) { if (filaModal.indexOf(this) < 0) filaModal.push(this); return; }
  return abrirModal.apply(this, arguments);
};

/* Escolher foto ou arquivo abre outra tela no celular: isso não conta como sair do app. */
document.addEventListener('click', function (e) { var t = e.target; if (t && t.matches && t.matches('input[type=file]')) escolhendo = Date.now(); }, true);
addEventListener('beforeunload', function () { indo = true; if (!preso && cfg()) gravarSes({ ok: 1, saiu: Date.now() }); });
document.addEventListener('visibilitychange', function () {
  var c = cfg(); if (!c || preso) return;
  if (document.hidden) {
    if (indo) return;
    if (escolhendo && Date.now() - escolhendo < 60000) return;
    if (!espera(c)) bloquear(); else gravarSes({ ok: 1, saiu: Date.now() });
    return;
  }
  indo = false; escolhendo = 0;
  var s = ses();
  if (s.saiu && Date.now() - s.saiu >= espera(c)) bloquear(); else gravarSes({ ok: 1, saiu: 0 });
});
/* Voltou pelo botão "voltar" do navegador para uma página guardada na memória */
addEventListener('pageshow', function (e) { if (e.persisted && cfg()) { indo = false; var s = ses(); if (!s.ok || (s.saiu && Date.now() - s.saiu >= Math.max(3000, espera(cfg())))) bloquear(); } });

/* ---------- Tela do PIN ---------- */
var digitado = '', ocupado = false, relogio = 0;
function el(id) { return document.getElementById(id); }
function montar() {
  var box = el('pinLock'); if (!box) return;
  if (!box.dataset.ok) {
    box.dataset.ok = '1';
    var tecla = function (v, rot, cls) { return '<button type="button" class="pl-k' + (cls ? ' ' + cls : '') + '" data-k="' + v + '"' + (rot ? ' aria-label="' + rot + '"' : '') + '>' + (v === 'x' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11v12H9l-6-6z"/><path d="m12 9.5 5 5m0-5-5 5"/></svg>' : v) + '</button>'; };
    var k = ''; for (var i = 1; i <= 9; i++) k += tecla(String(i));
    k += '<span></span>' + tecla('0') + tecla('x', T('Apagar'), 'pl-del');
    box.innerHTML = '<div class="pl-art" id="pinArt" aria-hidden="true"></div><div class="pl-in">' +
      '<h2 id="pinT">' + T('App bloqueado') + '</h2><p class="pl-p" id="pinP">' + T('Digite seu PIN para ver seus números.') + '</p>' +
      '<div class="pl-dots" id="pinDots" aria-hidden="true"></div><p class="pl-err" id="pinErr" role="alert"></p>' +
      '<div class="pl-kp" id="pinKp">' + k + '</div>' +
      '<button type="button" class="pl-link" id="pinEsq">' + T('Esqueci o PIN') + '</button>' +
      '<div class="pl-esq" id="pinEsqBox" hidden></div></div>';
    el('pinKp').addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) tocar(b.dataset.k); });
    el('pinEsq').addEventListener('click', esqueci);
  }
  /* a montanha com o personagem da pessoa subindo: desenhada pelo index.html (window.piArte), que carrega depois deste arquivo */
  try { if (window.piArte) window.piArte(); } catch (e) {}
  digitado = ''; pontos(); el('pinEsqBox').hidden = true; el('pinEsq').hidden = false; aviso();
}
function pontos(erro) {
  var c = cfg(), n = (c && c.l) || 4, h = '';
  for (var i = 0; i < n; i++) h += '<i' + (i < digitado.length ? ' class="on"' : '') + '></i>';
  var d = el('pinDots'); if (!d) return; d.innerHTML = h; d.classList.toggle('erro', !!erro);
  if (erro) { d.classList.remove('treme'); void d.offsetWidth; d.classList.add('treme'); }
}
function aviso() {
  var c = cfg(), e = el('pinErr'); if (!c || !e) return;
  clearInterval(relogio);
  var falta = function () { return Math.ceil(((c.ate || 0) - Date.now()) / 1000); };
  if (falta() > 0) {
    var mostra = function () { var s = falta(); if (s <= 0) { clearInterval(relogio); e.textContent = ''; travar(false); return; } e.textContent = tl`Muitas tentativas. Tente de novo em ${s} s.`; };
    travar(true); mostra(); relogio = setInterval(mostra, 1000);
  } else { travar(false); if (!c.f) e.textContent = ''; }
}
function travar(on) { var kp = el('pinKp'); if (kp) kp.classList.toggle('off', on); }
function tocar(v) {
  var c = cfg(); if (!c) { liberar(); return; }
  if (ocupado || (c.ate && c.ate > Date.now())) return;
  if (v === 'x') { digitado = digitado.slice(0, -1); pontos(); return; }
  if (digitado.length >= (c.l || 8)) return;
  digitado += v; pontos();
  if (digitado.length === (c.l || 4)) testar();
}
function testar() {
  var c = cfg(); ocupado = true;
  confere(digitado, c).then(function (ok) {
    ocupado = false;
    c = cfg() || c;
    if (ok) { c.f = 0; c.ate = 0; gravar(c); liberar(); return; }
    c.f = (c.f || 0) + 1;
    if (c.f >= MAXF) c.ate = Date.now() + Math.min(15 * 60, 30 * Math.pow(2, c.f - MAXF)) * 1000;
    gravar(c); digitado = ''; pontos(true);
    var e = el('pinErr'); if (e) e.textContent = c.f >= MAXF ? '' : (MAXF - c.f === 1 ? T('PIN errado. Falta 1 tentativa antes de esperar.') : tl`PIN errado. Restam ${MAXF - c.f} tentativas antes de esperar.`);
    aviso();
  }, function () { ocupado = false; liberar(); });
}
document.addEventListener('keydown', function (e) {
  if (!preso) return;
  if (/^[0-9]$/.test(e.key)) { e.preventDefault(); tocar(e.key); }
  else if (e.key === 'Backspace') { e.preventDefault(); tocar('x'); }
  else if (e.key === 'Tab') { /* deixa navegar entre os botões da tela do PIN */ }
  else if (!e.metaKey && !e.ctrlKey) e.preventDefault();
}, true);

function esqueci() {
  var b = el('pinEsqBox'), conta = comConta();
  el('pinEsq').hidden = true; b.hidden = false;
  if (conta) {
    b.innerHTML = '<p>' + T('Saia da conta neste aparelho e entre de novo com seu e-mail e senha. Seus dados estão salvos na conta. Depois, se quiser, crie um PIN novo no Perfil.') + '</p>' +
      '<div class="pl-bt"><button type="button" id="pinVolta">' + T('Voltar') + '</button><button type="button" class="pri" id="pinSair">' + T('Sair e entrar com a senha') + '</button></div>';
    el('pinSair').onclick = function () {
      this.disabled = true; this.textContent = T('Saindo...');
      /* dá um instante para o app enviar à conta o que ainda estiver pendente */
      try { if (window.cloudSave) window.cloudSave(); } catch (e) {}
      setTimeout(function () { limpar(true); }, 1500);
    };
  } else {
    b.innerHTML = '<p>' + T('Sem conta, seus dados ficam só neste aparelho e o PIN protege esses dados. Para usar o app sem o PIN, é preciso apagar os dados deste aparelho e começar de novo.') + '</p>' +
      '<div class="pl-bt"><button type="button" id="pinVolta">' + T('Voltar') + '</button><button type="button" class="pl-dng" id="pinApaga">' + T('Apagar os dados deste aparelho') + '</button></div>';
    el('pinApaga').onclick = function () {
      if (!this.dataset.ok) { this.dataset.ok = '1'; this.textContent = T('Sim, apagar tudo'); return; }
      limpar(false);
    };
  }
  el('pinVolta').onclick = function () { b.hidden = true; el('pinEsq').hidden = false; };
}
function limpar(conta) {
  try {
    Object.keys(localStorage).forEach(function (k) {
      if (k === K || k === 'pi-anon' || k.indexOf(LK) === 0 || /^sb-.+-auth-token/.test(k)) localStorage.removeItem(k);
    });
    sessionStorage.removeItem(KS);
    if (conta) sessionStorage.setItem('pi-ir', 'entrar');
  } catch (e) {}
  location.reload();
}

/* ---------- Perfil: ligar, trocar e desligar ---------- */
var modo = '';
function perfil() {
  var box = el('pinBox'); if (!box) return;
  var c = cfg(), h = '';
  var campo = function (id, rot) { return '<label>' + T(rot) + '<input id="' + id + '" type="password" inputmode="numeric" autocomplete="off" maxlength="8" pattern="[0-9]*" class="pin-in"></label>'; };
  if (!c && !modo) {
    h = '<p class="note" style="margin:4px 0 14px">' + T('Peça um PIN toda vez que abrir ou voltar para o app, para ninguém ver seus números se pegar seu celular ou computador.') + '</p>' +
      '<div class="nt-bt"><button class="pri" type="button" data-pa="criar">' + T('Criar PIN e ligar o bloqueio') + '</button></div>';
  } else if (modo === 'criar' || modo === 'trocar') {
    h = '<p class="note" style="margin:4px 0 14px">' + T('Use de 4 a 8 números. Não use a data do seu aniversário nem números em sequência.') + '</p><div class="pin-f">' +
      (modo === 'trocar' ? campo('pinAt', 'PIN atual') : '') + campo('pinN1', modo === 'trocar' ? 'PIN novo' : 'PIN') + campo('pinN2', 'Repita o PIN') + '</div>' +
      '<div class="nt-bt"><button class="pri" type="button" data-pa="salvar">' + T(modo === 'trocar' ? 'Salvar PIN novo' : 'Ligar o bloqueio') + '</button><button type="button" data-pa="cancelar">' + T('Cancelar') + '</button></div>';
  } else if (modo === 'desligar') {
    h = '<p class="note" style="margin:4px 0 14px">' + T('Digite o PIN atual para desligar o bloqueio neste aparelho.') + '</p><div class="pin-f">' + campo('pinAt', 'PIN atual') + '</div>' +
      '<div class="nt-bt"><button type="button" data-pa="desligarOk" style="color:var(--red);border-color:var(--red)">' + T('Desligar o bloqueio') + '</button><button type="button" data-pa="cancelar">' + T('Cancelar') + '</button></div>';
  } else {
    var op = [[0, 'Assim que sair do app'], [60, 'Depois de 1 minuto fora do app'], [300, 'Depois de 5 minutos fora do app']];
    h = '<p class="note" style="margin:4px 0 14px">' + T('Ligado neste aparelho. O app pede o PIN ao abrir e ao voltar para ele.') + '</p>' +
      '<label class="nt-hora">' + T('Bloquear') + '<select id="pinQuando">' + op.map(function (o) { return '<option value="' + o[0] + '"' + ((c.t || 0) === o[0] ? ' selected' : '') + '>' + T(o[1]) + '</option>'; }).join('') + '</select></label>' +
      '<div class="nt-bt"><button type="button" class="pri" data-pa="agora">' + T('Bloquear agora') + '</button><button type="button" data-pa="trocar">' + T('Trocar o PIN') + '</button><button type="button" data-pa="desligar">' + T('Desligar') + '</button></div>';
  }
  box.querySelector('.pin-c').innerHTML = h;
  msg('');
  var q = el('pinQuando'); if (q) q.onchange = function () { var c2 = cfg(); if (!c2) return; c2.t = +q.value || 0; gravar(c2); msg(T('Pronto, salvo.')); };
  var p = box.querySelector('.pin-in'); if (p) try { p.focus(); } catch (e) {}
  var m = el('lockM'); if (m) m.hidden = !cfg();
}
function msg(s) { var m = el('pinMsg'); if (m) m.textContent = s; }
function so(id) { var i = el(id); return i ? i.value.trim() : ''; }
function acao(a) {
  var c = cfg();
  if (a === 'criar' || a === 'trocar' || a === 'desligar') { modo = a; perfil(); return; }
  if (a === 'cancelar') { modo = ''; perfil(); return; }
  if (a === 'agora') { bloquear(); return; }
  if (a === 'salvar') {
    var n1 = so('pinN1'), n2 = so('pinN2');
    if (!/^[0-9]{4,8}$/.test(n1)) { msg(T('O PIN precisa ter de 4 a 8 números.')); return; }
    if (/^(\d)\1+$/.test(n1) || '0123456789012'.indexOf(n1) >= 0 || '9876543210987'.indexOf(n1) >= 0) { msg(T('Esse PIN é fácil de adivinhar. Escolha outro.')); return; }
    if (n1 !== n2) { msg(T('Os dois PINs não são iguais. Digite de novo.')); return; }
    if (!(window.crypto && crypto.subtle)) { msg(T('Este navegador não consegue guardar o PIN com segurança. Atualize o navegador e tente de novo.')); return; }
    var antes = modo === 'trocar' ? confere(so('pinAt'), c) : Promise.resolve(true);
    antes.then(function (ok) {
      if (!ok) { msg(T('O PIN atual está errado.')); return; }
      return novoCfg(n1, c ? c.t : 0).then(function (nc) { gravar(nc); gravarSes({ ok: 1, saiu: 0 }); var era = modo; modo = ''; perfil(); msg(T(era === 'trocar' ? 'PIN trocado.' : 'Bloqueio ligado. Na próxima vez que você sair do app, ele vai pedir o PIN.')); });
    }).catch(function () { msg(T('Não foi possível salvar o PIN. Tente de novo.')); });
    return;
  }
  if (a === 'desligarOk') {
    if (!c) { modo = ''; perfil(); return; }
    confere(so('pinAt'), c).then(function (ok) {
      if (!ok) { msg(T('O PIN atual está errado.')); return; }
      gravar(null); modo = ''; perfil(); msg(T('Bloqueio desligado neste aparelho.'));
    }, function () { msg(T('Não foi possível conferir o PIN. Tente de novo.')); });
  }
}

document.addEventListener('DOMContentLoaded', function () {
  if (preso) bloquear();
  var box = el('pinBox');
  if (box) {
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-pa]'); if (b) acao(b.dataset.pa); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('.pin-in')) { e.preventDefault(); var b = box.querySelector('[data-pa="salvar"],[data-pa="desligarOk"]'); if (b) b.click(); } });
    box.addEventListener('input', function (e) { if (e.target.matches('.pin-in')) e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); });
    perfil();
  }
  var m = el('lockM'); if (m) m.addEventListener('click', function () { var menu = el('menu'); if (menu) menu.hidden = true; var a = el('avBtn'); if (a) a.setAttribute('aria-expanded', 'false'); bloquear(); });
});

/* ---------- Convite: avisa uma vez que existe o bloqueio com PIN ----------
   Aparece uma vez por aparelho (localStorage "pi-pin-convite"), com a pessoa já dentro do app, sem PIN ligado,
   sem passo a passo, vídeo, janela ou painel abertos e depois de uns 8 segundos de uso.
   Não aparece logo depois do convite para instalar o app. Enquanto aparece, o balão da consultoria fica escondido (CSS em index.html). "Ligar agora" leva ao Perfil com o formulário do PIN aberto. */
(function () {
  var CK = 'pi-pin-convite';
  function visto() { try { return !!localStorage.getItem(CK); } catch (e) { return true; } }
  function marcar(v) { try { localStorage.setItem(CK, JSON.stringify({ v: v, t: Date.now() })); } catch (e) {} }
  function oculto(id) { var e = el(id); return !e || e.hidden; }
  function livre() {
    var b = document.body, a = document.activeElement;
    if (document.hidden || preso || !b || b.classList.contains('locked') || b.classList.contains('intro')) return false;
    if (document.querySelector('dialog[open]') || !oculto('tour') || !oculto('vid')) return false;
    if (document.querySelector('.cs-p:not([hidden]),.fb-p:not([hidden])')) return false;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    if (location.hash === '#perfil') return false;
    try { var ic = JSON.parse(localStorage.getItem('pi-inst-convite') || 'null'); if (ic && ic.t && Date.now() - ic.t < 10 * 60000) return false; } catch (e) {}
    return true;
  }
  var tic = 0, vigia = 0;
  function mostrar() {
    var c = document.createElement('div');
    c.id = 'pinConv'; c.className = 'pin-conv'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', T('Bloqueio com PIN'));
    c.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>' +
      '<div><b>' + T('Proteja seus números com um PIN') + '</b><p>' + T('Se quiser, o app pode pedir um PIN toda vez que você abrir, para ninguém ver seus números se pegar seu celular ou computador.') + '</p>' +
      '<div class="pin-conv-bt"><button type="button" class="pri" data-pc="sim">' + T('Ligar agora') + '</button><button type="button" data-pc="nao">' + T('Agora não') + '</button></div></div>';
    document.body.appendChild(c);
    c.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pc]'); if (!b) return;
      var sim = b.dataset.pc === 'sim'; marcar(sim ? 'sim' : 'nao'); c.remove();
      if (sim) {
        location.hash = 'perfil';
        setTimeout(function () { if (!cfg()) { modo = 'criar'; perfil(); } var bx = el('pinBox'); if (bx) { bx.scrollIntoView({ behavior: 'smooth', block: 'center' }); var i = bx.querySelector('.pin-in'); if (i) try { i.focus({ preventScroll: true }); } catch (er) {} } }, 350);
      }
    });
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (visto() || !(window.crypto && crypto.subtle)) return;
    vigia = setInterval(function () {
      if (cfg()) { marcar('ligado'); clearInterval(vigia); return; }
      tic = livre() ? tic + 1 : 0; if (tic < 4) return;
      clearInterval(vigia); mostrar();
    }, 2000);
  });
})();

window.PIBloqueio = { ativo: function () { return !!cfg(); }, bloquear: bloquear, preso: function () { return preso; } };
})();
