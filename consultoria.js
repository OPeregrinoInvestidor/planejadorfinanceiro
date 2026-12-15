/* Consultoria de planejamento financeiro com o Ramon.
   - Bolha com a foto do Ramon no canto inferior esquerdo (a de "Sugestões e bugs" fica no direito).
   - Na primeira visita, depois de alguns segundos, aparece um balãozinho "Quer ajuda...?" uma única vez.
   - A bolha abre um painel que apresenta a consultoria e leva direto para o WhatsApp do Ramon, com uma mensagem pronta.
     O valor não é fixo: depende do tema e do tempo, e é combinado no WhatsApp.
   - Só aparece no Brasil (html[data-pais=BR]); em inglês fica escondida.
   - Outros pontos da página abrem o mesmo painel com window.PIConsultoria.abrir() ou com qualquer elemento [data-consultoria]. */
(function(){
  if(window.PIConsultoria)return;
  var WHATS='5511961411648',TEXTO='Olá, Ramon! Vim pelo Peregrino e quero saber mais sobre a consultoria de planejamento financeiro.';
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
'.cs-preco{background:color-mix(in srgb,var(--sun,#ffb000),var(--bg,#fff) 84%);border-radius:12px;padding:10px 12px;font-size:14px}'+
'.cs-go{display:flex;align-items:center;justify-content:center;gap:10px;background:#25d366;color:#0b3d1f;border:0;border-radius:99px;font:inherit;font-weight:800;padding:10px 20px;min-height:50px;cursor:pointer;text-decoration:none}'+
'.cs-wa{position:sticky;bottom:12px;box-shadow:0 0 0 12px var(--bg,#fff),0 -8px 24px 12px var(--bg,#fff)}'+
'.cs-go svg{width:24px;height:24px}.cs-go:hover{filter:brightness(1.05)}';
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
  '<ol class="cs-pass"><li>Você me chama no WhatsApp</li><li>A gente combina o tema, o tempo e o valor</li><li>Montamos o seu plano juntos</li></ol>'+
  '<p class="cs-preco"><b>Quanto custa?</b> O valor depende do tema e do tempo de cada encontro. A gente conversa e combina tudo pelo WhatsApp, sem compromisso.</p>'+
  '<a class="cs-go cs-wa" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>Falar no WhatsApp</a>'+
'</div>';

  function q(s){return p.querySelector(s)}
  var wa=q('.cs-wa');wa.href='https://wa.me/'+WHATS+'?text='+encodeURIComponent(TEXTO);
  wa.addEventListener('click',function(){try{window.goatcounter&&goatcounter.count&&goatcounter.count({path:'/consultoria/whatsapp',title:'Consultoria: WhatsApp',event:true})}catch(_){}});

  var DK='pi-cs-dica';
  function visto(){try{localStorage.setItem(DK,'1')}catch(_){}}
  function esconderDica(){d.hidden=true;visto()}

  function abrir(){
    esconderDica();
    var fb=document.getElementById('fbP');if(fb&&!fb.hidden){var x=fb.querySelector('.fb-x');x&&x.click()}
    p.hidden=false;b.setAttribute('aria-expanded','true');
    try{window.goatcounter&&goatcounter.count&&goatcounter.count({path:'/consultoria/aberta',title:'Consultoria aberta',event:true})}catch(_){}
    setTimeout(function(){q('.cs-x').focus()},30);
  }
  function fechar(foco){p.hidden=true;b.setAttribute('aria-expanded','false');if(foco)b.focus()}
  b.onclick=function(){p.hidden?abrir():fechar(false)};
  d.onclick=function(e){if(e.target.closest('button'))esconderDica();else abrir()};
  q('.cs-x').onclick=function(){fechar(true)};
  document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-consultoria]');if(t){e.preventDefault();abrir()}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden)fechar(true)});
  document.addEventListener('pointerdown',function(e){if(!p.hidden&&!p.contains(e.target)&&!b.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-consultoria]')))fechar(false)});

  /* Some enquanto a pessoa digita em outro campo (teclado aberto no celular), igual à bolha de sugestões. */
  document.addEventListener('focusin',function(e){var t=e.target;if(!p.contains(t)&&t.matches&&t.matches('input,textarea,select,[contenteditable]')){b.classList.add('cs-hide');d.classList.add('cs-hide')}});
  document.addEventListener('focusout',function(){setTimeout(function(){var t=document.activeElement;if(!t||p.contains(t)||!t.matches('input,textarea,select,[contenteditable]')){b.classList.remove('cs-hide');d.classList.remove('cs-hide')}},50)});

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
