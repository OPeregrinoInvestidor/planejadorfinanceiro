/* Planejador Peregrino: junta o que mudou em dois aparelhos da mesma conta.
   PI_JUNTAR(base, aqui, conta) compara os dois lados com a última versão que este aparelho sincronizou (base):
   - o que só um lado mudou, vale o desse lado; o que foi apagado num lado e não mudou no outro, continua apagado;
   - listas de itens com id (gastos, metas, lançamentos, cartões...) são juntadas item por item, sem perder nenhum;
   - o mesmo campo mudado nos dois lados fica com o valor deste aparelho, que é o que a pessoa está vendo.
   Sem base (primeira vez), nada é apagado: fica a soma dos dois lados. */
(function () {
  'use strict';
  var tem = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var obj = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
  /* O banco devolve as chaves em outra ordem, por isso a comparação não pode ser pelo texto. */
  function igual(a, b) {
    if (a === b) return true;
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every(function (x, i) { return igual(x, b[i]); });
    if (!obj(a) || !obj(b)) return false;
    var ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(function (k) { return tem(b, k) && igual(a[k], b[k]); });
  }
  function comId(l) {
    var v = {};
    return l.every(function (x) { if (!obj(x) || typeof x.id !== 'string' || tem(v, x.id)) return false; v[x.id] = 1; return true; });
  }
  function listaIds(b, l, r) {
    var ix = function (a) { var m = new Map(); a.forEach(function (x) { m.set(x.id, x); }); return m; };
    var B = ix(b), L = ix(l), R = ix(r), out = [];
    l.forEach(function (x) {
      var y = R.get(x.id), z = B.get(x.id);
      if (y) out.push(junta(z, x, y));
      else if (!z || !igual(x, z)) out.push(x); /* novo aqui, ou mudado aqui depois de apagado lá */
    });
    r.forEach(function (y) {
      if (L.has(y.id)) return;
      var z = B.get(y.id);
      if (!z || !igual(y, z)) out.push(y);
    });
    return out;
  }
  /* O chat não tem id nas mensagens: ficam as daqui, mais as que chegaram do outro aparelho. */
  function chat(b, l, r) {
    var dentro = function (a, x) { return a.some(function (y) { return igual(x, y); }); };
    return r.filter(function (x) { return !dentro(b, x) && !dentro(l, x); }).concat(l).slice(-60);
  }
  function junta(b, l, r, chave) {
    if (igual(l, r) || igual(r, b)) return l;
    if (igual(l, b)) return r;
    if (Array.isArray(l) && Array.isArray(r)) {
      var bb = Array.isArray(b) ? b : [];
      if (chave === 'chat') return chat(bb, l, r);
      return comId(l) && comId(r) && comId(bb) ? listaIds(bb, l, r) : l;
    }
    if (obj(l) && obj(r)) {
      var o = obj(b) ? b : {}, out = {};
      Object.keys(l).concat(Object.keys(r).filter(function (k) { return !tem(l, k); })).forEach(function (k) {
        var nl = tem(l, k), nr = tem(r, k), nb = tem(o, k);
        if (nl && nr) out[k] = junta(nb ? o[k] : undefined, l[k], r[k], k);
        else { var v = nl ? l[k] : r[k]; if (!nb || !igual(v, o[k])) out[k] = v; }
      });
      return out;
    }
    return l;
  }
  function juntar(b, l, r) {
    var out = junta(b || undefined, l, r);
    if (obj(out) && out === l) out = Object.assign({}, l);
    out.upd = Math.max(+l.upd || 0, +r.upd || 0);
    return out;
  }
  window.PI_JUNTAR = juntar;
  window.PI_IGUAL = igual;
})();
