/* Aplica nas páginas de Conteúdo a aparência (tema e cores) que a pessoa escolheu no planejador.
   O planejador guarda a escolha neste navegador em localStorage "pi-theme". Mantenha as cores abaixo iguais às de PRESETS em index.html. */
(function(){
  var P={claro:{p:'#12453f',b:'#ffffff',a:'#ffb000'},oceano:{p:'#0f3a57',b:'#ffffff',a:'#ffb000'},vinho:{p:'#4a1530',b:'#ffffff',a:'#ffb000'},
         terra:{p:'#4a2e1c',b:'#ffffff',a:'#f2c14e'},grafite:{p:'#1f2429',b:'#ffffff',a:'#ff7a1a'}};
  var t;try{t=JSON.parse(localStorage.getItem('pi-theme')||'null')}catch(e){}
  if(!t||!t.m)return;
  var r=document.documentElement;
  if(t.m==='escuro'){r.dataset.theme='dark';return}
  if(t.m==='auto')return;
  if(t.m==='claro'){r.dataset.theme='light';return}
  var c=t.m==='custom'?(t.c||P.claro):(P[t.m]||P.claro);
  if(!/^#[0-9a-f]{6}$/i.test(c.p)||!/^#[0-9a-f]{6}$/i.test(c.b)||!/^#[0-9a-f]{6}$/i.test(c.a))return;
  function lum(h){var n=parseInt(h.slice(1),16),v=[n>>16,n>>8&255,n&255].map(function(x){x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]}
  var dark=lum(c.b)<.25,ink=dark?'#e7efed':'#10201e',lightP=lum(c.p)>.35;
  function set(k,v){r.style.setProperty(k,v)}
  r.dataset.theme=dark?'dark':'light';
  set('--pine',c.p);set('--pine2',dark?'color-mix(in srgb,'+c.p+',#fff 35%)':'color-mix(in srgb,'+c.p+',#fff 12%)');set('--sun',c.a);set('--bg',c.b);set('--ink',ink);set('--mut',dark?'#9fb2ae':'#566765');
  set('--card','color-mix(in srgb,'+c.b+','+(dark?'#fff':c.p)+' '+(dark?6:5)+'%)');set('--line','color-mix(in srgb,'+c.b+','+ink+' 14%)');
  set('--on',lightP?'#10201e':'#f6faf9');set('--on2',lightP?'#22302e':'color-mix(in srgb,#fff 80%,'+c.p+')');
  var m=document.querySelector('meta[name=theme-color]');if(m)m.content=c.p;
})();
