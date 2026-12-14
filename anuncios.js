/* Anúncios do Google AdSense nas páginas de Conteúdo (artigos e lista de artigos).
   - Ficam DESLIGADOS até ANUNCIOS_ATIVOS=true e o código da conta (CLIENTE) e dos blocos (BLOCOS) estarem preenchidos. Passo a passo: ANUNCIOS.md.
   - Nunca aparecem dentro do planejador (orçamento, gastos, investimentos...): só nas páginas de artigos, que são públicas.
   - Quem tem o Peregrino+ (assinante ou no mês grátis) não vê anúncio. O planejador guarda o plano neste navegador em localStorage "pi-plano".
   - Nada carrega do Google antes de a pessoa responder o aviso de anúncios. Quem recusar os personalizados vê só anúncios não personalizados.
   - Para ver como fica sem ligar para ninguém: abra um artigo com ?anuncios=teste no fim do endereço (aparecem caixas cinzas no lugar dos anúncios,
     sem carregar nada do Google). ?anuncios=off volta ao normal. Isso só muda o seu navegador. */
(function(){
  var ANUNCIOS_ATIVOS=false;
  var CLIENTE='ca-pub-0000000000000000';   /* o seu "ID do editor" do AdSense, no formato ca-pub- e 16 números */
  var BLOCOS={meio:'',fim:''};             /* o data-ad-slot de cada bloco de anúncio criado no AdSense (só números) */

  if(window.__piAds)return;window.__piAds=1;
  var ls={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},
          set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}},
          del:function(k){try{localStorage.removeItem(k)}catch(e){}}};
  var q=null;try{q=new URLSearchParams(location.search).get('anuncios')}catch(e){}
  if(q==='teste')ls.set('pi-anuncios-teste','1');else if(q==='off')ls.del('pi-anuncios-teste');
  var teste=ls.get('pi-anuncios-teste')==='1';
  var contaOk=/^ca-pub-\d{16}$/.test(CLIENTE)&&!/^ca-pub-0+$/.test(CLIENTE);
  if(!teste&&!(ANUNCIOS_ATIVOS&&contaOk))return;
  if(ls.get('pi-plano')==='plus')return;   /* Peregrino+: sem anúncios */

  var CONS='pi-anuncios-escolha';           /* 'sim' = aceita personalizados, 'nao' = só não personalizados */

  var css=
'.pub{margin:32px 0;padding:10px 0 12px;border-top:1px solid var(--line,#dbe4e2);border-bottom:1px solid var(--line,#dbe4e2);min-height:130px}'+
'.pub>span{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut,#566765);margin-bottom:6px}'+
'.pub:has(ins[data-ad-status=unfilled]){display:none}'+
'.pub-teste{display:grid;place-items:center;height:110px;border-radius:10px;background:repeating-linear-gradient(45deg,var(--card,#f3f7f6) 0 12px,transparent 12px 24px);'+
  'border:1px dashed var(--line,#dbe4e2);color:var(--mut,#566765);font-size:14px;font-weight:600}'+
'.pub-av{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:max(12px,env(safe-area-inset-bottom,0px));z-index:40;width:min(520px,calc(100vw - 24px));'+
  'background:var(--bg,#fff);color:var(--ink,#10201e);border:1px solid var(--line,#dbe4e2);border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.25);'+
  'padding:16px 18px;font:15px/1.45 Archivo,system-ui,sans-serif;display:grid;gap:10px}'+
'.pub-av p{margin:0}.pub-av a{color:inherit}'+
'.pub-av div{display:flex;flex-wrap:wrap;gap:8px}'+
'.pub-av button{font:inherit;font-weight:700;border-radius:99px;padding:9px 16px;cursor:pointer;border:1px solid var(--line,#dbe4e2);background:none;color:inherit}'+
'.pub-av button.ok{background:var(--sun,#ffb000);color:var(--sunink,#2a1d00);border-color:transparent}'+
'.pub-av button:focus-visible{outline:3px solid var(--sun,#ffb000);outline-offset:2px}'+
'@media print{.pub,.pub-av{display:none!important}}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  function bloco(pos){
    var a=document.createElement('aside');a.className='pub';a.setAttribute('aria-label','Publicidade');
    a.innerHTML='<span>Publicidade</span>';
    if(teste){var t=document.createElement('div');t.className='pub-teste';t.textContent='Anúncio de teste ('+pos+')';a.appendChild(t);return a}
    var i=document.createElement('ins');i.className='adsbygoogle';i.style.display='block';
    i.setAttribute('data-ad-client',CLIENTE);i.setAttribute('data-ad-slot',BLOCOS[pos]);
    i.setAttribute('data-ad-format','auto');i.setAttribute('data-full-width-responsive','true');
    a.appendChild(i);return a}

  /* Lugares: no meio do artigo (antes do subtítulo do meio) e no fim do artigo, antes de "Continue lendo".
     Na lista de artigos, só um, depois dos cartões. */
  function colocar(){
    var feitos=[],art=document.querySelector('main article'),usar=function(pos){return teste||!!BLOCOS[pos]};
    if(art){
      var h=art.querySelectorAll(':scope > h2');
      if(h.length>=3&&usar('meio')){var el=bloco('meio');art.insertBefore(el,h[Math.floor(h.length/2)]);feitos.push(el)}
      if(usar('fim')){var f=bloco('fim');art.parentNode.insertBefore(f,art.nextSibling);feitos.push(f)}
    }else{
      var cards=document.querySelector('main ul.cards');
      if(cards&&usar('fim')){var c=bloco('fim');cards.parentNode.insertBefore(c,cards.nextSibling);feitos.push(c)}
    }
    return feitos}

  var carregado=false;
  function carregar(escolha){
    if(teste||carregado)return;carregado=true;
    var ads=window.adsbygoogle=window.adsbygoogle||[];
    if(escolha!=='sim')ads.requestNonPersonalizedAds=1;
    var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(CLIENTE);
    document.head.appendChild(s);
    document.querySelectorAll('.pub ins.adsbygoogle').forEach(function(){try{ads.push({})}catch(e){}})}

  function aviso(){
    var d=document.createElement('div');d.className='pub-av';d.setAttribute('role','dialog');d.setAttribute('aria-label','Aviso de anúncios');
    d.innerHTML='<p><b>Este site mostra anúncios do Google</b> nas páginas de artigos. Eles ajudam a manter o planejador gratuito. '+
      'Você aceita anúncios personalizados, que usam cookies do Google? Nada do que você digita no planejador é usado para anúncios. '+
      '<a href="../privacidade.html#anuncios">Saiba mais</a>.</p>'+
      '<div><button type="button" class="ok" data-r="sim">Aceitar</button><button type="button" data-r="nao">Só anúncios não personalizados</button></div>';
    d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      ls.set(CONS,b.dataset.r);d.remove();carregar(b.dataset.r)});
    document.body.appendChild(d)}

  function iniciar(){
    if(!colocar().length)return;
    var esc=ls.get(CONS);
    if(esc==='sim'||esc==='nao')carregar(esc);else aviso()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
