/* Bolha "Sugestões e bugs": botão redondo no canto inferior direito que abre um formulário curto.
   As mensagens vão para a tabela "feedback" do Supabase (veja supabase/feedback.sql). Qualquer pessoa pode enviar,
   com ou sem conta, mas ninguém consegue ler pelo site: só o dono, no Table Editor do Supabase.
   Usado no planejador, na política de privacidade e nas páginas de Conteúdo. As cores seguem o tema escolhido. */
(function(){
  if(window.__piFb)return;window.__piFb=1;
  var URL_='https://scninmlzjckxxxqnoexh.supabase.co/rest/v1/feedback',KEY='sb_publishable_qK40kBRCi107TTQsalO2lw_R7MLKZE1';
  var TIPOS=[['sugestao','Sugestão'],['ideia','Ideia'],['bug','Problema / bug']];
  var css=
'.fb-btn{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:30;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;'+
  'background:var(--sun,#ffb000);color:var(--sunink,#2a1d00);box-shadow:0 6px 20px rgba(0,0,0,.28);display:grid;place-items:center;padding:0;transition:transform .15s,bottom .2s}'+
'.fb-btn:hover{transform:scale(1.06)}.fb-btn svg{width:28px;height:28px}'+
'.fb-btn:focus-visible,.fb-p :focus-visible{outline:3px solid var(--sun,#ffb000);outline-offset:2px}'+
'body:has(#toast:not([hidden])) .fb-btn{bottom:calc(max(16px,env(safe-area-inset-bottom,0px)) + 64px)}'+
'.fb-btn.fb-hide{opacity:0;pointer-events:none;transform:scale(.6)}'+
'@media(max-width:600px){.fb-btn{width:50px;height:50px}.fb-btn svg{width:25px;height:25px}}'+
'@media print{.fb-btn,.fb-p{display:none!important}}'+
'.fb-p{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(max(16px,env(safe-area-inset-bottom,0px)) + 68px);z-index:31;width:min(360px,calc(100vw - 32px));'+
  'max-height:calc(100dvh - 110px);overflow:auto;background:var(--bg,#fff);color:var(--ink,#10201e);border:1px solid var(--line,#dbe4e2);border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.28);'+
  'padding:18px;font:16px/1.45 Archivo,system-ui,sans-serif;display:grid;gap:12px}'+
'.fb-p[hidden]{display:none}'+
'.fb-p h2{font-size:19px;line-height:1.2;margin:0;font-weight:800}.fb-p p{margin:0}'+
'.fb-hd{display:flex;justify-content:space-between;align-items:start;gap:8px}'+
'.fb-x{background:none;border:0;color:inherit;font-size:26px;line-height:1;width:40px;height:40px;margin:-8px -8px 0 0;cursor:pointer;border-radius:50%}'+
'.fb-x:hover{background:var(--card,#f3f7f6)}'+
'.fb-t{display:flex;flex-wrap:wrap;gap:6px;border:0;margin:0;padding:0}'+
'.fb-t legend{font-weight:600;font-size:14px;margin-bottom:6px;padding:0}'+
'.fb-t label{position:relative;cursor:pointer}'+
'.fb-t input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}'+
'.fb-t span{display:block;padding:8px 14px;border-radius:99px;border:1px solid var(--line,#dbe4e2);font-weight:600;font-size:15px;min-height:40px;line-height:22px}'+
'.fb-t input:checked+span{background:var(--sun,#ffb000);color:var(--sunink,#2a1d00);border-color:var(--sun,#ffb000)}'+
'.fb-t input:focus-visible+span{outline:3px solid var(--sun,#ffb000);outline-offset:2px}'+
'.fb-p label.fb-l{display:grid;gap:4px;font-weight:600;font-size:14px}'+
'.fb-p textarea,.fb-p input[type=text]{font:inherit;font-weight:400;color:inherit;background:var(--card,#f3f7f6);border:1px solid var(--line,#dbe4e2);border-radius:12px;padding:10px 12px;width:100%;box-sizing:border-box}'+
'.fb-p textarea{min-height:110px;resize:vertical}'+
'.fb-mut{color:var(--mut,#566765);font-size:13px;font-weight:400}'+
'.fb-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}'+
'.fb-go{background:var(--pine,#12453f);color:#fff;border:0;border-radius:99px;font:inherit;font-weight:700;padding:10px 20px;min-height:44px;cursor:pointer;justify-self:end}'+
'.fb-go:disabled{opacity:.6;cursor:default}'+
'.fb-msg{font-size:14px;font-weight:600}.fb-msg.err{color:var(--red,#b3261e)}'+
'.fb-f{display:grid;gap:12px;margin:0}.fb-f[hidden],.fb-ok[hidden]{display:none}'+
'.fb-ok{text-align:center;display:grid;gap:8px;padding:8px 0}.fb-ok b{font-size:19px}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  var ico='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/></svg>';
  var b=document.createElement('button');b.type='button';b.className='fb-btn';b.innerHTML=ico;
  b.setAttribute('aria-label','Enviar sugestão, ideia ou problema');b.title='Sugestões, ideias e bugs';
  b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','fbP');

  var p=document.createElement('div');p.className='fb-p';p.id='fbP';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-labelledby','fbT');
  p.innerHTML=
'<div class="fb-hd"><div><h2 id="fbT">Ajude a melhorar o app</h2><p class="fb-mut">Conte o que você achou. Eu leio todas as mensagens.</p></div><button type="button" class="fb-x" aria-label="Fechar">×</button></div>'+
'<form class="fb-f" novalidate>'+
  '<fieldset class="fb-t"><legend>O que você quer enviar?</legend>'+TIPOS.map(function(t,i){return '<label><input type="radio" name="fbTipo" value="'+t[0]+'"'+(i?'':' checked')+'><span>'+t[1]+'</span></label>'}).join('')+'</fieldset>'+
  '<label class="fb-l"><span id="fbQ">Sua mensagem</span><textarea name="msg" maxlength="2000" required placeholder="Escreva aqui"></textarea></label>'+
  '<label class="fb-l">Contato (opcional)<input type="text" name="contato" maxlength="200" autocomplete="email" placeholder="E-mail ou @ do Instagram"><span class="fb-mut">Só se quiser que eu responda.</span></label>'+
  '<label class="fb-hp" aria-hidden="true">Não preencha<input type="text" name="site" tabindex="-1" autocomplete="off"></label>'+
  '<p class="fb-mut">Junto vão a página aberta e o tipo de aparelho e navegador, para ajudar a achar problemas. Veja a <a href="#" class="fb-priv">política de privacidade</a>.</p>'+
  '<p class="fb-msg" role="status" aria-live="polite"></p>'+
  '<button type="submit" class="fb-go">Enviar</button>'+
'</form>'+
'<div class="fb-ok" hidden><b>Obrigado!</b><p>Sua mensagem foi enviada.</p><button type="button" class="fb-go" style="justify-self:center">Fechar</button></div>';

  function q(s){return p.querySelector(s)}
  var f=q('.fb-f'),ta=q('textarea'),ct=q('input[name=contato]'),msg=q('.fb-msg'),go=q('.fb-go'),ok=q('.fb-ok');
  var base=(document.querySelector('script[src*="feedback.js"]')||{}).src||location.href;
  q('.fb-priv').href=new URL('privacidade.html',base).href;
  var PH={sugestao:'O que poderia ficar melhor?',ideia:'Qual ideia você tem para o app?',bug:'O que aconteceu? O que você estava fazendo quando deu o problema?'};
  f.addEventListener('change',function(e){if(e.target.name==='fbTipo'){ta.placeholder=PH[e.target.value];q('#fbQ').textContent=e.target.value==='bug'?'Descreva o problema':'Sua mensagem'}});
  ta.placeholder=PH.sugestao;

  function abrir(){
    p.hidden=false;b.setAttribute('aria-expanded','true');f.hidden=false;ok.hidden=true;msg.textContent='';msg.className='fb-msg';
    if(!ct.value){var w=document.getElementById('whoEmail');var em=w&&!document.getElementById('who').hidden&&w.textContent.trim();if(em&&em.indexOf('@')>0)ct.value=em}
    setTimeout(function(){ta.focus()},30);
  }
  function fechar(foco){p.hidden=true;b.setAttribute('aria-expanded','false');if(foco)b.focus()}
  b.onclick=function(){p.hidden?abrir():fechar(false)};
  q('.fb-x').onclick=function(){fechar(true)};
  ok.querySelector('button').onclick=function(){fechar(true)};
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden)fechar(true)});
  document.addEventListener('pointerdown',function(e){if(!p.hidden&&!p.contains(e.target)&&!b.contains(e.target)&&!ta.value.trim())fechar(false)});

  /* Some enquanto a pessoa digita em outro campo (teclado aberto no celular), para não cobrir botões como o Enviar do chat de gastos. */
  document.addEventListener('focusin',function(e){var t=e.target;if(!p.contains(t)&&t.matches&&t.matches('input,textarea,select,[contenteditable]'))b.classList.add('fb-hide')});
  document.addEventListener('focusout',function(){setTimeout(function(){var t=document.activeElement;if(!t||p.contains(t)||!t.matches('input,textarea,select,[contenteditable]'))b.classList.remove('fb-hide')},50)});
  function aparelho(){
    var n=navigator,ua=n.userAgent||'';
    var std=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||n.standalone?' · app instalado':'';
    return (ua+' · tela '+screen.width+'x'+screen.height+' · janela '+innerWidth+'x'+innerHeight+std).slice(0,400);
  }
  f.onsubmit=function(e){
    e.preventDefault();
    var tx=ta.value.trim();msg.className='fb-msg';
    if(f.site.value){fechar(false);return}
    if(tx.length<3){msg.className='fb-msg err';msg.textContent='Escreva um pouco mais antes de enviar.';ta.focus();return}
    var agora=Date.now(),h=[];try{h=JSON.parse(localStorage.getItem('pi-fb')||'[]').filter(function(t){return agora-t<864e5})}catch(_){}
    if(h.length&&agora-h[h.length-1]<20000){msg.className='fb-msg err';msg.textContent='Espere alguns segundos antes de enviar outra mensagem.';return}
    if(h.length>=10){msg.className='fb-msg err';msg.textContent='Você já enviou muitas mensagens hoje. Tente de novo amanhã.';return}
    var tipo=(f.querySelector('input[name=fbTipo]:checked')||{}).value||'sugestao';
    var corpo={tipo:tipo,mensagem:tx.slice(0,2000),contato:ct.value.trim().slice(0,200)||null,pagina:(location.pathname+location.hash).slice(0,300),aparelho:aparelho()};
    go.disabled=true;msg.textContent='Enviando…';
    fetch(URL_,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(corpo)})
      .then(function(r){if(!r.ok)throw r;h.push(agora);try{localStorage.setItem('pi-fb',JSON.stringify(h))}catch(_){}
        ta.value='';msg.textContent='';f.hidden=true;ok.hidden=false;ok.querySelector('button').focus()})
      .catch(function(){msg.className='fb-msg err';msg.textContent=navigator.onLine===false?'Sem internet agora. Tente de novo quando conectar.':'Não foi possível enviar. Tente de novo em instantes.'})
      .then(function(){go.disabled=false});
  };

  function por(){document.body.appendChild(b);document.body.appendChild(p)}
  document.body?por():document.addEventListener('DOMContentLoaded',por);
})();
