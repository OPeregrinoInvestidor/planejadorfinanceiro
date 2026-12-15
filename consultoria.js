/* Consultoria financeira com o Ramon.
   - Bolha com a foto do Ramon no canto inferior esquerdo (a de "Sugestões e bugs" fica no direito).
   - Na primeira visita, depois de alguns segundos, aparece um balãozinho "Quer ajuda...?" uma única vez.
   - A bolha abre um painel que apresenta a consultoria com dois caminhos:
     "Novo chat": um chat guiado (sem IA) pergunta nome, o que a pessoa quer resolver, a situação de hoje e o melhor horário,
     monta a mensagem e abre o WhatsApp do Ramon com ela; ou "Ir direto para o WhatsApp", com uma mensagem curta pronta.
     O valor não é fixo: depende do tema e do tempo, e é combinado no WhatsApp. Nada é guardado nem enviado a servidor.
   - Só aparece no Brasil (html[data-pais=BR]); em inglês fica escondida.
   - Outros pontos da página abrem o mesmo painel com window.PIConsultoria.abrir() ou com qualquer elemento [data-consultoria]. */
(function(){
  if(window.PIConsultoria)return;
  var WHATS='5511961411648',TEXTO='Olá, Ramon! Vim pelo Peregrino e quero saber mais sobre a consultoria financeira.';
  var WA='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>';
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
'.cs-acts{position:sticky;bottom:0;display:grid;gap:4px;background:var(--bg,#fff);margin:0 -18px -18px;padding:12px 18px 14px;box-shadow:0 -10px 18px -8px var(--bg,#fff)}'+
'.cs-acts .cs-go{background:var(--sun,#ffb000);color:var(--sunink,#2a1d00)}'+
'.cs-seta{display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:700;color:var(--mut,#566765);margin:0 0 4px!important}'+
'.cs-seta svg{width:18px;height:18px;color:var(--sun,#ffb000);animation:csDesce 1.4s ease-in-out infinite}'+
'@keyframes csDesce{0%,100%{transform:translateY(-2px)}50%{transform:translateY(3px)}}'+
'@media(prefers-reduced-motion:reduce){.cs-seta svg{animation:none}}'+
'.cs-lnk{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;color:var(--pine2,#1d5c54);font-weight:700;font-size:15px;text-decoration:underline}'+
'.cs-lnk svg{width:18px;height:18px}'+
'.cs-chat[hidden],.cs-bd[hidden]{display:none}'+
'.cs-chat{display:grid;grid-template-rows:minmax(0,1fr) auto;height:min(470px,calc(100dvh - 200px))}'+
'.cs-log{overflow:auto;padding:14px 14px 6px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}'+
'.cs-m{max-width:86%;padding:9px 13px;border-radius:16px;font-size:15px;line-height:1.4;white-space:pre-line;animation:csIn .25s ease both;overflow-wrap:anywhere}'+
'.cs-m.r{align-self:flex-start;background:var(--card,#f3f7f6);border-bottom-left-radius:4px}'+
'.cs-m.u{align-self:flex-end;background:var(--pine,#12453f);color:#fff;border-bottom-right-radius:4px}'+
'.cs-m.pv{align-self:stretch;max-width:none;background:color-mix(in srgb,#25d366,var(--bg,#fff) 86%);border:1px dashed color-mix(in srgb,#25d366,var(--bg,#fff) 30%);font-size:14px}'+
'.cs-ent{border-top:1px solid var(--line,#dbe4e2);padding:10px 12px 12px;display:grid;gap:8px}'+
'.cs-ops{display:flex;flex-wrap:wrap;gap:6px}'+
'.cs-op{font:inherit;font-size:14px;font-weight:600;padding:7px 13px;min-height:38px;border-radius:99px;border:1px solid var(--line,#dbe4e2);background:var(--bg,#fff);color:inherit;cursor:pointer}'+
'.cs-op[aria-pressed=true]{background:var(--sun,#ffb000);color:var(--sunink,#2a1d00);border-color:var(--sun,#ffb000)}'+
'.cs-row{display:flex;gap:8px;align-items:flex-end}'+
'.cs-row textarea,.cs-row input{flex:1;min-width:0;font:inherit;font-size:15px;color:inherit;background:var(--card,#f3f7f6);border:1px solid var(--line,#dbe4e2);border-radius:14px;padding:9px 12px;resize:none;max-height:120px}'+
'.cs-env{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:var(--pine,#12453f);color:#fff;display:grid;place-items:center;cursor:pointer}'+
'.cs-env svg{width:20px;height:20px}.cs-env:disabled{opacity:.45;cursor:default}'+
'.cs-sec{display:flex;justify-content:space-between;gap:8px;align-items:center}'+
'.cs-sm{background:none;border:0;padding:6px 4px;font:inherit;font-size:14px;font-weight:600;color:var(--pine2,#1d5c54);text-decoration:underline;cursor:pointer;min-height:36px}'+
'.cs-ent .cs-go{min-height:46px}'+
'.cs-ent [data-a=ok]{background:var(--pine,#12453f);color:#fff;min-height:44px}.cs-ent [data-a=ok]:disabled{opacity:.45;cursor:default}'+
'@media(max-width:600px){.cs-hd{grid-template-columns:48px minmax(0,1fr) auto;padding:14px 16px 12px}.cs-hd img{width:48px;height:48px}.cs-hd h2{font-size:17px}'+
  '.cs-chat{height:min(560px,calc(100dvh - 160px))}.cs-op{font-size:13px;min-height:34px;padding:5px 11px}}'+
'.cs-go{display:flex;align-items:center;justify-content:center;gap:10px;background:#25d366;color:#0b3d1f;border:0;border-radius:99px;font:inherit;font-weight:800;padding:10px 20px;min-height:50px;cursor:pointer;text-decoration:none}'+
'.cs-go svg{width:24px;height:24px}.cs-go:hover{filter:brightness(1.05)}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  var b=document.createElement('button');b.type='button';b.className='cs-btn';b.setAttribute('translate','no');
  b.innerHTML='<img src="'+FOTO+'" alt="" width="56" height="56" decoding="async">';
  b.setAttribute('aria-label','Consultoria financeira com o Ramon');b.title='Consultoria financeira com o Ramon';
  b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','csP');

  var d=document.createElement('div');d.className='cs-dica';d.hidden=true;d.setAttribute('translate','no');d.setAttribute('role','note');
  d.innerHTML='Quer ajuda com o seu planejamento?<small>Fale comigo, eu monto ele com você.</small><button type="button" aria-label="Fechar">×</button>';

  var p=document.createElement('div');p.className='cs-p';p.id='csP';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-labelledby','csT');p.setAttribute('translate','no');
  p.innerHTML=
'<div class="cs-hd"><img src="'+FOTO+'" alt="Foto do Ramon"><div><h2 id="csT">Consultoria financeira</h2><small>Com o Ramon, O Peregrino Investidor</small></div><button type="button" class="cs-x" aria-label="Fechar">×</button></div>'+
'<div class="cs-bd">'+
  '<p>O app te dá o caminho. Na consultoria, eu olho a sua vida financeira junto com você e a gente monta um plano feito para você.</p>'+
  '<ul><li>Organizar o orçamento e entender para onde vai o dinheiro</li><li>Montar um plano para sair das dívidas</li><li>Reserva de emergência e metas com prazo e valor</li><li>Começar a investir com segurança</li></ul>'+
  '<ol class="cs-pass"><li>Você me chama no WhatsApp</li><li>A gente combina o tema, o tempo e o valor</li><li>Montamos o seu plano juntos</li></ol>'+
  '<div class="cs-acts"><p class="cs-seta">Inicie sua consultoria no chat abaixo<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg></p>'+
  '<button type="button" class="cs-go cs-ini"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/></svg>Novo chat</button>'+
  '<a class="cs-lnk cs-wa" target="_blank" rel="noopener">'+WA+'Ir direto para o WhatsApp</a></div>'+
'</div>'+
'<div class="cs-chat" hidden><div class="cs-log" role="log" aria-live="polite"></div><div class="cs-ent"></div></div>';

  function q(s){return p.querySelector(s)}
  function conta(path,title){try{window.goatcounter&&goatcounter.count&&goatcounter.count({path:path,title:title,event:true})}catch(_){}}
  function link(t){return 'https://wa.me/'+WHATS+'?text='+encodeURIComponent(t)}
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var wa=q('.cs-wa');wa.href=link(TEXTO);
  wa.addEventListener('click',function(){conta('/consultoria/whatsapp','Consultoria: WhatsApp direto')});

  /* Chat guiado: perguntas fixas, com botões e campo de texto. As respostas ficam só na memória da página. */
  var bd=q('.cs-bd'),chat=q('.cs-chat'),log=q('.cs-log'),ent=q('.cs-ent'),R={},emChat=false;
  var TEMAS=['Organizar o orçamento','Sair das dívidas','Montar a reserva de emergência','Definir metas','Começar a investir','Outro assunto'];
  var HORAS=['Manhã','Tarde','Noite','Fim de semana','Tanto faz'];
  var ENV='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function fala(t,cls){var m=document.createElement('div');m.className='cs-m '+(cls||'r');m.textContent=t;log.appendChild(m);log.scrollTop=log.scrollHeight;return m}
  function rodape(extra){return '<div class="cs-sec"><button type="button" class="cs-sm" data-a="volta">‹ Voltar</button>'+(extra||'')+'</div>'}
  function foca(sel){setTimeout(function(){var e=ent.querySelector(sel);e&&e.focus()},30)}
  function texto(ph,multi,pular,cb){
    ent.innerHTML='<form class="cs-row">'+(multi?'<textarea rows="2" maxlength="600"':'<input type="text" maxlength="60" autocomplete="given-name"')+' placeholder="'+esc(ph)+'" aria-label="'+esc(ph)+'">'+(multi?'</textarea>':'')+
      '<button type="submit" class="cs-env" aria-label="Enviar" disabled>'+ENV+'</button></form>'+rodape(pular?'<button type="button" class="cs-sm" data-a="pula">Pular</button>':'');
    var f=ent.querySelector('form'),c=f.querySelector('input,textarea'),go=f.querySelector('.cs-env');
    c.oninput=function(){go.disabled=!c.value.trim()};
    if(multi)c.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();f.requestSubmit?f.requestSubmit():f.onsubmit(e)}};
    f.onsubmit=function(e){e&&e.preventDefault&&e.preventDefault();var v=c.value.trim();if(!v)return;fala(v,'u');cb(v)};
    var pu=ent.querySelector('[data-a=pula]');if(pu)pu.onclick=function(){fala('Prefiro contar na conversa','u');cb('')};
    foca('input,textarea');
  }
  function opcoes(lista,varias,cb){
    var sel=[];
    ent.innerHTML='<div class="cs-ops" role="group">'+lista.map(function(o){return '<button type="button" class="cs-op" aria-pressed="false">'+esc(o)+'</button>'}).join('')+'</div>'+
      (varias?'<button type="button" class="cs-go" data-a="ok" disabled>Continuar</button>':'')+rodape();
    var ok=ent.querySelector('[data-a=ok]');
    [].forEach.call(ent.querySelectorAll('.cs-op'),function(bt){bt.onclick=function(){
      var v=bt.textContent;
      if(!varias){fala(v,'u');cb([v]);return}
      var i=sel.indexOf(v);if(i<0)sel.push(v);else sel.splice(i,1);
      bt.setAttribute('aria-pressed',i<0?'true':'false');ok.disabled=!sel.length;
    }});
    if(ok)ok.onclick=function(){var v=lista.filter(function(o){return sel.indexOf(o)>=0});fala(v.join(', '),'u');cb(v)};
    foca('.cs-op');
  }
  function mensagem(){
    var l=['Olá, Ramon! Vim pelo Peregrino e quero saber mais sobre a consultoria financeira.','','Nome: '+R.nome,'Quero ajuda com: '+R.temas.join(', ').toLowerCase()];
    if(R.sit)l.push('Minha situação hoje: '+R.sit);
    l.push('Melhor horário para conversar: '+R.hora.toLowerCase());
    return l.join('\n');
  }
  var PASSOS=[
    function(){fala('Oi! Eu sou o Ramon. Vou te fazer 4 perguntas rapidinhas e montar a mensagem para você me mandar no WhatsApp.');fala('Como posso te chamar?');
      texto('Seu nome',false,false,function(v){R.nome=v.slice(0,60);seg()})},
    function(){fala('Prazer, '+R.nome.split(' ')[0]+'! Com o que você quer ajuda? Pode escolher mais de um.');opcoes(TEMAS,true,function(v){R.temas=v;seg()})},
    function(){fala('Me conta em poucas palavras como está a sua situação hoje.');texto('Ex.: tenho dívida no cartão e não sobra nada no fim do mês',true,true,function(v){R.sit=v.slice(0,600);seg()})},
    function(){fala('Qual o melhor horário para a gente conversar?');opcoes(HORAS,false,function(v){R.hora=v[0];seg()})},
    function(){
      var t=mensagem();fala('Pronto! Montei a mensagem. É só enviar no WhatsApp que eu te respondo por lá.');fala(t,'pv');
      ent.innerHTML='<a class="cs-go cs-fim" target="_blank" rel="noopener">'+WA+'Enviar no WhatsApp</a>'+
        '<div class="cs-sec"><button type="button" class="cs-sm" data-a="volta">‹ Voltar</button><button type="button" class="cs-sm" data-a="de-novo">Começar de novo</button></div>';
      var a=ent.querySelector('.cs-fim');a.href=link(t);a.onclick=function(){conta('/consultoria/whatsapp-chat','Consultoria: WhatsApp pelo chat')};
      ent.querySelector('[data-a=de-novo]').onclick=iniciar;
      conta('/consultoria/chat-pronto','Consultoria: mensagem montada');foca('.cs-fim');
    }
  ];
  var passo=0;
  function seg(){passo++;setTimeout(function(){PASSOS[passo]();liga()},350)}
  function liga(){var v=ent.querySelector('[data-a=volta]');if(v)v.onclick=sair}
  function iniciar(){R={};passo=0;log.innerHTML='';bd.hidden=true;chat.hidden=false;emChat=true;PASSOS[0]();liga();conta('/consultoria/chat','Consultoria: chat iniciado')}
  function sair(){emChat=false;chat.hidden=true;bd.hidden=false;q('.cs-ini').focus()}
  q('.cs-ini').onclick=iniciar;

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
  document.addEventListener('pointerdown',function(e){if(!p.hidden&&!p.contains(e.target)&&!b.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-consultoria]'))&&!(emChat&&passo>0))fechar(false)});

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
