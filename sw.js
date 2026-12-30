/* Service worker do app Planejador Peregrino.
   Guarda só os arquivos do próprio site (páginas, bibliotecas e ícones) para o app abrir rápido e funcionar sem internet.
   Nunca guarda respostas de outros endereços (Supabase, cotações, contador de visitas, fontes): essas passam direto pela rede,
   então os dados de uma conta nunca ficam no cache e não aparecem para outra pessoa depois de sair. */
const VERSAO = 'pi-v50';
const ARQUIVOS = [
  './', 'index.html', 'i18n.js', 'juntar.js', 'importar.js', 'importar-b3.js', 'lancar-lote.js', 'posicao-inicial.js', 'empresas.js', 'aulas.js', 'feedback.js', 'consultoria.js', 'bloqueio.js', 'privacidade.html', 'termos.html', 'manifest.webmanifest',
  'vendor/supabase.js', 'vendor/xlsx.full.min.js', 'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/badge-96.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('pi-') && k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Supabase, cotações, fontes e contador: sempre direto da rede
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (/\.(mp4|webm)$/i.test(url.pathname)) return; // vídeos: o navegador pede em pedaços (Range); não passam pelo cache

  // Páginas: tenta a rede primeiro (para receber atualizações) e usa a cópia guardada se estiver sem internet.
  if (req.mode === 'navigate') {
    // cache: 'no-cache' confere com o servidor se a página mudou, para não mostrar uma versão antiga guardada pelo navegador.
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => {
      if (r.redirected) return Response.redirect(r.url, 302);
      if (r.ok) { const c = r.clone(); caches.open(VERSAO).then(ca => ca.put(req, c)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
    return;
  }

  // Scripts e estilos do próprio site (importar.js, feedback.js, conteudo/estilo.css, conteudo/tema.js...):
  // rede primeiro, para nunca misturar uma página nova com um script antigo; sem internet, usa a cópia guardada.
  const fixo = /\/(vendor|icons)\//.test(url.pathname);
  if (!fixo) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok && r.type === 'basic') { const c = r.clone(); caches.open(VERSAO).then(ca => ca.put(req, c)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || Response.error())));
    return;
  }

  // Bibliotecas e ícones (mudam pouco): usa a cópia guardada e atualiza em segundo plano.
  e.respondWith(caches.open(VERSAO).then(ca => ca.match(req).then(hit => {
    const rede = fetch(req).then(r => { if (r.ok && r.type === 'basic') ca.put(req, r.clone()); return r; });
    if (hit) { e.waitUntil(rede.catch(() => {})); return hit; }
    return rede;
  })));
});

/* Avisos (notificações): a função "avisos" do Supabase manda { title, body, url, tag }. Ao tocar no aviso, abre o app na página certa. */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Planejador Peregrino', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: d.tag || 'peregrino', lang: d.lang || 'pt-BR',
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(c => c.url.startsWith(self.registration.scope));
    if (c) return c.focus().then(c2 => (c2 || c).navigate ? (c2 || c).navigate(url) : null).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
