/* Consultoria de planejamento financeiro com o Ramon.
   - Bolha com a foto do Ramon no canto inferior esquerdo (a de "Sugestões e bugs" fica no direito).
   - Na primeira visita, depois de alguns segundos, aparece um balãozinho "Quer ajuda...?" uma única vez.
   - A bolha abre um painel que apresenta a consultoria e tem um formulário curto (nome, contato e o que a pessoa quer resolver).
   - O pedido vai para a mesma tabela "feedback" do Supabase, com tipo 'consultoria' (veja supabase/consultoria.sql).
     Enquanto esse SQL não foi rodado, o pedido vai como tipo 'ideia' com "[Consultoria]" no começo da mensagem.
   - Só aparece no Brasil (html[data-pais=BR]); em inglês fica escondida.
   - Outros pontos da página abrem o mesmo painel com window.PIConsultoria.abrir() ou com qualquer elemento [data-consultoria]. */
(function(){
  if(window.PIConsultoria)return;
  var URL_='https://scninmlzjckxxxqnoexh.supabase.co/rest/v1/feedback',KEY='sb_publishable_qK40kBRCi107TTQsalO2lw_R7MLKZE1';
  var base=(document.querySelector('script[src*="consultoria.js"]')||{}).src||location.href;
  var FOTO=new URL('midia/ramon.jpg',base).href;
  var L='max(16px,env(safe-area-inset-left,0px))',B='max(16px,env(safe-area-inset-bottom,0px))';
  var css=
'html[data-pais]:not([data-pais=BR]) .cs-btn,html[data-pais]:not([data-pais=BR]) .cs-p,html[data-pais]:not([data-pais=BR]) .cs-dica{display:none!important}'+
'.cs-btn{position:fixed;left:'+L+';bottom:'+B+';z-index:30;width:56px;height:56px;border-radius:50%;border:3px solid var(--sun,#ffb000);cursor:pointer;padding:0;overflow:visible;'+
  'background:#12453f;box-shadow:0 6px 20px rgba(0,0,0,.28);transition:transform .15s,bottom .2s,opacity .15s}'+
'.cs-btn img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}'+
'.cs-btn::after{content:"";position:absolute;right:-1px;bottom:1px;width:14px;height:14px;border-radius:50%;background:#2ecc71;border:2px solid #fff}'+
'.cs-btn:hover{transform:scale(1.06)}'+
'.cs-btn:focus-visible,.cs-p :focus-visible,.cs-dica :focus-visible{outline:3px solid var(--sun,#ffb000);outline-offset:2px}'+
'body:has(#toast:not([hidden])) .cs-btn,body:has(#toast:not([hidden])) .cs-dica{bottom:calc('+B+' + 64px)}'+
'.cs-btn.cs-hide,.cs-dica.cs-hide{opacity:0;pointer-events:none;transform:scale(.6)}'+
'@media(max-width:600px){.cs-btn{width:50px;height:50px}}'+
'@media print{.cs-btn,.cs-p,.cs-dica{display:none!important}}'+
'.cs-dica{position:fixed;left:calc('+L+' + 66px);bottom:calc('+B+' + 6px);z-index:30;max-width:min(250px,calc(100vw - 170px));background:var(--bg,#fff);color:var(--ink,#10201e);'+
  'border:1px solid var(--line,#dbe4e2);border-radius:16px 16px 16px 4px;box-shadow:0 10px 30px rgba(0,0,0,.22);padding:10px 34px 10px 14px;font:600 14px/1.35 Archivo,system-ui,sans-serif;cursor:pointer;'+
  'animation:csIn .3s ease both;transition:bottom .2s,opacity .15s}'+
'.cs-dica small{display:block;font-weight:400;color:var(--mut,#566765);font-size:13px;margin-top:2px}'+
'.cs-dica button{position:absolute;top:4px;right:4px;width:28px;height:28px;border:0;border-radius:50%;background:none;color:inherit;font-size:20px;line-height:1;cursor:pointer}'+
'.cs-dica button:hover{background:var(--card,#f3f7f6)}.cs-dica[hidden]{display:none}'+
'@keyframes csIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'+
'@media(prefers-reduced-motion:reduce){.cs-dica{animation:none}}'+
'.cs-p{position:fixed;left:'+L+';bottom:calc('+B+' + 68px);z-index:31;width:min(380px,calc(100vw - 32px));max-height:calc(100dvh - 110px);overflow:auto;'+
  'background:var(--bg,#fff);color:var(--ink,#10201e);border:1px solid var(--line,#dbe4e2);border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.28);'+
  'font:16px/1.45 Archivo,system-ui,sans-serif;display:grid}'+
'.cs-p[hidden]{display:none}.cs-p p{margin:0}'+
'.cs-hd{background:var(--pine,#12453f);color:#f1f7f5;padding:18px 18px 16px;display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;align-items:center;border-radius:17px 17px 0 0}'+
'.cs-hd img{width:64px;height:64px;border-radius:50%;object-fit:cover;border:3px solid var(--sun,#ffb000)}'+
'.cs-hd h2{font-size:19px;line-height:1.2;margin:0;font-weight:800;color:#fff}.cs-hd small{color:#cfe7e4;font-size:13px;display:block;margin-top:2px}'+
'.cs-x{background:none;border:0;color:inherit;font-size:26px;line-height:1;width:40px;height:40px;margin:-18px -8px 0 0;cursor:pointer;border-radius:50%;align-self:start}'+
'.cs-x:hover{background:rgba(255,255,255,.12)}'+
'.cs-bd{padding:16px 18px 18px;display:grid;gap:12px}'+
'.cs-bd ul{margin:0;padding:0;list-style:none;display:grid;gap:6px}'+
'.cs-bd li{display:flex;gap:8px;align-items:flex-start;font-size:15px}'+
'.cs-bd li::before{content:"";flex:none;width:18px;height:18px;margin-top:2px;border-radius:50%;background:var(--sun,#ffb000) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%232a1d00%27 stroke-width=%273.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M6 12.5l4 4 8-9%27/%3E%3C/svg%3E") center/12px no-repeat}'+
'.cs-pass{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0;padding:0;list-style:none;counter-reset:p}'+
'.cs-pass li{display:grid!important;gap:4px;background:var(--card,#f3f7f6);border-radius:12px;padding:10px;font-size:13px;line-height:1.3;counter-increment:p}'+
'.cs-pass li::before{content:counter(p)!important;width:22px!important;height:22px!important;margin:0!important;background:var(--pine,#12453f)!important;color:#fff;font-weight:800;font-size:12px;display:grid;place-items:center}'+
'.cs-mut{color:var(--mut,#566765);font-size:13px;font-weight:400}'+
'.cs-f{display:grid;gap:10px;margin:0;border-top:1px solid var(--line,#dbe4e2);padding-top:14px}.cs-f[hidden],.cs-ok[hidden]{display:none}'+
'.cs-f h3{margin:0;font-size:16px;font-weight:800}'+
'.cs-f label{display:grid;gap:4px;font-weight:600;font-size:14px}'+
'.cs-f textarea,.cs-f input[type=text]{font:inherit;font-weight:400;color:inherit;background:var(--card,#f3f7f6);border:1px solid var(--line,#dbe4e2);border-radius:12px;padding:10px 12px;width:100%;box-sizing:border-box}'+
'.cs-f textarea{min-height:76px;resize:vertical}'+
'.cs-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}'+
'.cs-go{background:var(--sun,#ffb000);color:var(--sunink,#2a1d00);border:0;border-radius:99px;font:inherit;font-weight:800;padding:10px 20px;min-height:46px;cursor:pointer}'+
'.cs-go:hover{filter:brightness(1.05)}.cs-go:disabled{opacity:.6;cursor:default}'+
'.cs-msg{font-size:14px;font-weight:600}.cs-msg:empty{display:none}.cs-msg.err{color:var(--red,#b3261e)}'+
'.cs-ok{text-align:center;display:grid;gap:8px;padding:8px 0}.cs-ok b{font-size:19px}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  var b=document.createElement('button');b.type='button';b.className='cs-btn';b.setAttribute('translate','no');
  b.innerHTML='<img src="'+FOTO+'" alt="" width="56" height="56" decoding="async">';
  b.setAttribute('aria-label','Consultoria de planejamento financeiro com o Ramon');b.title='Consultoria financeira com o Ramon';
  b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','csP');

  var d=document.createElement('div');d.className='cs-dica';d.hidden=true;d.setAttribute('translate','no');d.setAttribute('role','note');
  d.innerHTML='Quer ajuda com o seu planejamento?<small>Fale comigo, eu monto ele com você.</small><button type="button" aria-label="Fechar">×</button>';

  var p=document.createElement('div');p.className='cs-p';p.id='csP';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-labelledby','csT');p.setAttribute('translate','no');
  p.innerHTML=
'<div class="cs-hd"><img src="'+FOTO+'" alt="Foto do Ramon"><div><h2 id="csT">Consultoria de planejamento financeiro</h2><small>Com o Ramon, d\'O Peregrino Investidor</small></div><button type="button" class="cs-x" aria-label="Fechar">×</button></div>'+
'<div class="cs-bd">'+
  '<p>O app te dá o caminho. Na consultoria, eu olho a sua vida financeira junto com você e a gente monta um plano feito para você.</p>'+
  '<ul><li>Organizar o orçamento e entender para onde vai o dinheiro</li><li>Montar um plano para sair das dívidas</li><li>Reserva de emergência e metas com prazo e valor</li><li>Começar a investir com segurança</li></ul>'+
  '<ol class="cs-pass"><li>Você me conta sua situação aqui embaixo</li><li>Eu te chamo para combinar como vai ser</li><li>A gente monta o seu plano juntos</li></ol>'+
  '<form class="cs-f" novalidate>'+
    '<h3>Quero conversar sobre a consultoria</h3>'+
    '<label>Seu nome<input type="text" name="nome" maxlength="80" autocomplete="name" required></label>'+
    '<label>WhatsApp ou e-mail<input type="text" name="contato" maxlength="200" autocomplete="email" required placeholder="(11) 99999-9999 ou voce@email.com"></label>'+
    '<label>O que você quer resolver? <span class="cs-mut">(opcional)</span><textarea name="msg" maxlength="1500" placeholder="Ex.: tenho dívidas no cartão e quero começar a guardar dinheiro"></textarea></label>'+
    '<label class="cs-hp" aria-hidden="true">Não preencha<input type="text" name="site" tabindex="-1" autocomplete="off"></label>'+
    '<p class="cs-msg" role="status" aria-live="polite"></p>'+
    '<button type="submit" class="cs-go">Quero conversar</button>'+
    '<p class="cs-mut">Sem compromisso. Uso seu contato só para responder sobre a consultoria. Veja a <a href="#" class="cs-priv">política de privacidade</a>.</p>'+
  '</form>'+
  '<div class="cs-ok" hidden><b>Recebi, obrigado!</b><p>Vou te chamar em breve para a gente conversar.</p><button type="button" class="cs-go" style="justify-self:center">Fechar</button></div>'+
'</div>';

  function q(s){return p.querySelector(s)}
  var f=q('.cs-f'),nm=f.nome,ct=f.contato,ta=f.msg,msg=q('.cs-msg'),go=q('.cs-go'),ok=q('.cs-ok');
  q('.cs-priv').href=new URL('privacidade.html',base).href;

  var DK='pi-cs-dica';
  function visto(){try{localStorage.setItem(DK,'1')}catch(_){}}
  function esconderDica(){d.hidden=true;visto()}

  function abrir(){
    esconderDica();
    var fb=document.getElementById('fbP');if(fb&&!fb.hidden){var x=fb.querySelector('.fb-x');x&&x.click()}
    p.hidden=false;b.setAttribute('aria-expanded','true');f.hidden=false;ok.hidden=true;msg.textContent='';msg.className='cs-msg';
    if(!ct.value){var w=document.getElementById('whoEmail');var em=w&&!document.getElementById('who').hidden&&w.textContent.trim();if(em&&em.indexOf('@')>0)ct.value=em}
    try{window.goatcounter&&goatcounter.count&&goatcounter.count({path:'/consultoria/aberta',title:'Consultoria aberta',event:true})}catch(_){}
    setTimeout(function(){q('.cs-x').focus()},30);
  }
  function fechar(foco){p.hidden=true;b.setAttribute('aria-expanded','false');if(foco)b.focus()}
  b.onclick=function(){p.hidden?abrir():fechar(false)};
  d.onclick=function(e){if(e.target.closest('button'))esconderDica();else abrir()};
  q('.cs-x').onclick=function(){fechar(true)};
  ok.querySelector('button').onclick=function(){fechar(true)};
  document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-consultoria]');if(t){e.preventDefault();abrir()}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden)fechar(true)});
  document.addEventListener('pointerdown',function(e){if(!p.hidden&&!p.contains(e.target)&&!b.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-consultoria]'))&&!nm.value.trim()&&!ta.value.trim())fechar(false)});

  /* Some enquanto a pessoa digita em outro campo (teclado aberto no celular), igual à bolha de sugestões. */
  document.addEventListener('focusin',function(e){var t=e.target;if(!p.contains(t)&&t.matches&&t.matches('input,textarea,select,[contenteditable]')){b.classList.add('cs-hide');d.classList.add('cs-hide')}});
  document.addEventListener('focusout',function(){setTimeout(function(){var t=document.activeElement;if(!t||p.contains(t)||!t.matches('input,textarea,select,[contenteditable]')){b.classList.remove('cs-hide');d.classList.remove('cs-hide')}},50)});

  function enviar(corpo){
    return fetch(URL_,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(corpo)})
      .then(function(r){
        if(r.ok)return;
        /* Ainda sem o supabase/consultoria.sql: o banco só aceita sugestao/ideia/bug. */
        if(r.status===400&&corpo.tipo==='consultoria'){var c2={};for(var k in corpo)c2[k]=corpo[k];c2.tipo='ideia';c2.mensagem=('[Consultoria] '+corpo.mensagem).slice(0,2000);return enviar(c2)}
        throw r;
      });
  }
  f.onsubmit=function(e){
    e.preventDefault();msg.className='cs-msg';
    if(f.site.value){fechar(false);return}
    var n=nm.value.trim(),c=ct.value.trim(),tx=ta.value.trim();
    if(n.length<2){msg.className='cs-msg err';msg.textContent='Escreva seu nome.';nm.focus();return}
    if(c.length<6){msg.className='cs-msg err';msg.textContent='Deixe um WhatsApp ou e-mail para eu te responder.';ct.focus();return}
    var agora=Date.now(),h=[];try{h=JSON.parse(localStorage.getItem('pi-cs')||'[]').filter(function(t){return agora-t<864e5})}catch(_){}
    if(h.length>=3){msg.className='cs-msg err';msg.textContent='Já recebi seu pedido hoje. Vou te chamar em breve.';return}
    var corpo={tipo:'consultoria',mensagem:('Nome: '+n+(tx?'\n\n'+tx:'')).slice(0,2000),contato:c.slice(0,200),pagina:(location.pathname+location.hash).slice(0,300),aparelho:(navigator.userAgent||'').slice(0,400)};
    go.disabled=true;msg.textContent='Enviando…';
    enviar(corpo)
      .then(function(){h.push(agora);try{localStorage.setItem('pi-cs',JSON.stringify(h))}catch(_){}
        try{window.goatcounter&&goatcounter.count&&goatcounter.count({path:'/consultoria/pedido',title:'Pedido de consultoria',event:true})}catch(_){}
        ta.value='';msg.textContent='';f.hidden=true;ok.hidden=false;ok.querySelector('button').focus()})
      .catch(function(){msg.className='cs-msg err';msg.textContent=navigator.onLine===false?'Sem internet agora. Tente de novo quando conectar.':'Não foi possível enviar. Tente de novo em instantes.'})
      .then(function(){go.disabled=false});
  };

  /* Balãozinho: uma vez só, 8 segundos depois de abrir, e não enquanto um tour, vídeo ou outro painel estiver aberto. */
  function talvezDica(){
    try{if(localStorage.getItem(DK))return}catch(_){return}
    setTimeout(function(){
      if(!p.hidden||document.querySelector('.tour:not([hidden]),.vid:not([hidden])'))return;
      var fb=document.getElementById('fbP');if(fb&&!fb.hidden)return;
      d.hidden=false;setTimeout(function(){if(!d.hidden)esconderDica()},15000);
    },8000);
  }

  function por(){document.body.appendChild(b);document.body.appendChild(d);document.body.appendChild(p);talvezDica()}
  document.body?por():document.addEventListener('DOMContentLoaded',por);
  window.PIConsultoria={abrir:abrir,fechar:fechar};
})();
