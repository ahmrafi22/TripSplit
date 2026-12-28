// Opens TripSplit without a connection and sends waiting changes after it was closed.
//
// It only steps in for pages, the app's own scripts and styles, and profile photos.
// Trip data is not cached here: the app keeps that in IndexedDB (see lib/offline).

const PAGES = 'pages-v1';
const ASSETS = 'assets-v1';
const PHOTOS = 'photos-v1';

// All trip pages have the same HTML except for the id, so one copy serves every trip
const ANY_TRIP = '00000000-0000-4000-8000-000000000000';
const TRIP_PAGE = /^\/trips\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/?$/i;
const ASSET_URL = /\/_next\/static\/[^"'\\&<>\s)]+/g;

const PAGE_TIMEOUT = 3000;
const MAX_PHOTOS = 60;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Lets a page request start while the worker is still waking up
    await self.registration.navigationPreload?.enable();
    const keep = [PAGES, ASSETS, PHOTOS];
    for (const name of await caches.keys()) {
      if (!keep.includes(name)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'prepare') event.waitUntil(prepare(event.data.version).catch(() => {}));
  if (event.data?.type === 'forget') event.waitUntil(caches.delete(PHOTOS));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(openPage(event, url));
  } else if (url.origin === self.location.origin && url.pathname.startsWith('/_next/static/')) {
    // The file names change with their content, so a saved copy is never out of date
    event.respondWith(caches.match(request.url, { cacheName: ASSETS }).then((saved) => saved ?? fetch(request)));
  } else if (request.destination === 'image' && url.pathname.includes('/storage/v1/object/public/avatars/')) {
    event.respondWith(openPhoto(event));
  }
});

self.addEventListener('sync', (event) => {
  // A rejected promise makes the browser try again later
  if (event.tag === 'changes') event.waitUntil(navigator.locks.request('tripsplit-sync', sendChanges));
});

/* ---------- Pages ---------- */

/** Always prefers the server's page; the saved one is for when that is not coming. */
async function openPage(event, url) {
  const online = Promise.resolve(event.preloadResponse)
    .then((response) => response ?? fetch(event.request))
    .catch(() => null);
  event.waitUntil(online);

  // A weak signal can keep a page loading for minutes
  const timeout = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT, null));
  const response = await Promise.race([online, timeout]);
  if (response && response.status < 500) return response;

  return (await savedPage(url)) ?? (await online) ?? offlinePage();
}

async function savedPage(url) {
  const cache = await caches.open(PAGES);
  // The installed app opens at /trips; so does anyone who types the address offline
  if (url.pathname === '/' && (await cache.match('/trips'))) return Response.redirect('/trips');
  if (url.pathname === '/trips') return cache.match('/trips');

  const id = url.pathname.match(TRIP_PAGE)?.[1];
  const page = id && (await cache.match(`/trips/${ANY_TRIP}`));
  return page ? htmlResponse((await page.text()).replaceAll(ANY_TRIP, id)) : undefined;
}

const htmlResponse = (html, status = 200) =>
  new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

/** Saves everything the app needs to open offline. Does nothing if this version is already saved. */
async function prepare(version) {
  const pages = await caches.open(PAGES);
  const saved = await pages.match('/version');
  if (saved && (await saved.text()) === version) return;

  const urls = new Set();
  const html = new Map();
  await Promise.all(['/trips', `/trips/${ANY_TRIP}`].map(async (path) => {
    const response = await fetch(path);
    // A redirect means the login has ended
    if (!response.ok || response.redirected) throw new Error(`Could not load ${path}`);
    const text = await response.text();
    html.set(path, text);
    for (const [url] of text.matchAll(ASSET_URL)) urls.add(new URL(url, self.location.origin).href);
  }));

  const assets = await caches.open(ASSETS);
  await Promise.all([...urls].map(async (url) => {
    if (!(await assets.match(url))) await assets.add(url);
  }));

  // Only now, so a page is never saved without its scripts
  await Promise.all([...html].map(([path, text]) => pages.put(path, htmlResponse(text))));
  await pages.put('/version', new Response(version));

  for (const { url } of await assets.keys()) {
    if (!urls.has(url)) await assets.delete(url);
  }
}

function offlinePage() {
  return htmlResponse(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>TripSplit</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;padding:24px;
background:#0B2725;color:#EAF3F1;font:16px/1.5 system-ui,sans-serif;text-align:center}h1{margin:20px 0 6px;font-size:24px}
p{margin:0 0 24px;max-width:22em;color:#A3BFB9}button{padding:14px 26px;border:0;border-radius:12px;background:#FF6B4A;
color:#fff;font:inherit;font-weight:700}</style>
<svg viewBox="0 0 64 64" width="64"><rect width="64" height="64" rx="15" fill="#FF6B4A"/>
<path d="M8.5 30A18.5 18.5 0 0 1 45.5 30Z" fill="#FBF8F2"/><path d="M18.5 34A18.5 18.5 0 0 0 55.5 34Z" fill="#0B2725"/></svg>
<h1>You’re offline</h1><p>This page needs internet. Trips you already opened on this device work without it.</p>
<button onclick="location.reload()">Try again</button><script>addEventListener('online',()=>location.reload())</script></html>`, 503);
}

/* ---------- Profile photos ---------- */

async function openPhoto(event) {
  const { url } = event.request;
  const cache = await caches.open(PHOTOS);
  const saved = await cache.match(url);
  if (saved) return saved; // every upload gets a new address

  // Asked for with CORS, because browsers count other responses as several megabytes
  const response = await fetch(url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(event.request));
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil((async () => {
      await cache.put(url, copy);
      const all = await cache.keys();
      await Promise.all(all.slice(0, -MAX_PHOTOS).map((old) => cache.delete(old)));
    })().catch(() => {}));
  }
  return response;
}

/* ---------- Sending changes in the background ---------- */
// A short version of lib/offline/sync.ts for when the app is closed. Anything that
// needs the user, such as a refused change, is left for the app to deal with.

const done = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function sendChanges() {
  const opening = indexedDB.open('tripsplit', 1);
  // Without a database there is nothing to send, and creating an empty one here would break the app
  opening.onupgradeneeded = () => opening.transaction.abort();
  const db = await done(opening);

  try {
    const tx = db.transaction(['data', 'changes']);
    const [user, all] = await Promise.all([
      done(tx.objectStore('data').get('user')),
      done(tx.objectStore('changes').getAll()),
    ]);
    const batch = all.filter((c) => c.userId === user?.id && !c.error).slice(0, 50);
    if (batch.length === 0) return;

    await inOneStep(db, (data, changes) => {
      for (const sent of batch) edit(changes, sent.id, (now) => now && { ...now, sent: true });
    });

    const response = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // The app can't send anything while this is waiting for an answer
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        userId: user.id,
        sentAt: Date.now(),
        changes: batch.map(({ id, tripId, kind, isNew, expense, editedAt }) =>
          ({ id, tripId, kind, isNew, expense, editedAt })),
      }),
    });
    if (response.status === 401 || response.status === 409) return; // the app asks to log in again
    if (!response.ok) throw new Error('The server could not take the changes');

    const { results } = await response.json();
    const accepted = batch.filter((c) => results.some((r) => r.id === c.id && r.status === 'done'));

    await inOneStep(db, (data, changes) => {
      for (const tripId of new Set(accepted.map((c) => c.tripId))) {
        const mine = accepted.filter((c) => c.tripId === tripId);
        edit(data, `trip:${tripId}`, (saved) => saved && {
          ...saved,
          expenses: [
            ...mine.filter((c) => c.kind === 'save').map((c) => c.expense),
            ...saved.expenses.filter((e) => !mine.some((c) => c.id === e.id)),
          ],
        });
      }
      for (const sent of accepted) {
        // Keep it if it was edited again while it was being sent
        edit(changes, sent.id, (now) => (now?.editedAt === sent.editedAt ? undefined : now));
      }
    });
    new BroadcastChannel('tripsplit').postMessage('changed');
    if (results.some((r) => r.status === 'retry')) throw new Error('Some changes have to be sent again');
  } finally {
    db.close();
  }
}

function inOneStep(db, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['data', 'changes'], 'readwrite');
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
    action(tx.objectStore('data'), tx.objectStore('changes'));
  });
}

function edit(store, key, change) {
  const current = store.get(key);
  current.onsuccess = () => {
    const next = change(current.result);
    if (next === undefined) store.delete(key);
    else store.put(next, key);
  };
}
