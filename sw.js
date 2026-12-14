// Service worker voor de ACT Routesimulator (PWA).
// Doel: de app na de eerste keer laden ook offline kunnen openen en snel starten.
// Projecten staan in de browser zelf (localStorage / JSON-export) en worden hier niet aangeraakt.
const VERSION = 'v1';
const SHELL_CACHE = `act-shell-${VERSION}`;
const LIB_CACHE = `act-libs-${VERSION}`;
const TILE_CACHE = `act-tiles-${VERSION}`;
const MAX_TILES = 600;

const SHELL = [
    './',
    './index.html',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SHELL_CACHE)
            .then((cache) => cache.addAll(SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((k) => ![SHELL_CACHE, LIB_CACHE, TILE_CACHE].includes(k))
                    .map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

async function trimCache(name, max) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

// Netwerk eerst (altijd de nieuwste versie), cache als terugval als je offline bent.
async function networkFirst(request, cacheName, fallbackUrl) {
    const cache = await caches.open(cacheName);
    try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone());
        }
        return response;
    } catch (err) {
        const cached = (await cache.match(request)) || (fallbackUrl && (await cache.match(fallbackUrl)));
        if (cached) return cached;
        throw err;
    }
}

// Uit de cache tonen, op de achtergrond verversen.
async function staleWhileRevalidate(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    const refresh = fetch(request)
        .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) cache.put(request, response.clone());
            return response;
        })
        .catch(() => null);
    return cached || (await refresh) || Response.error();
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    // Kaarttegels: netwerk eerst, bekeken tegels blijven beperkt beschikbaar offline.
    if (url.hostname === 'tile.openstreetmap.org') {
        event.respondWith(
            networkFirst(request, TILE_CACHE).then((res) => {
                trimCache(TILE_CACHE, MAX_TILES);
                return res;
            })
        );
        return;
    }

    // De app zelf (zelfde origin): netwerk eerst zodat updates direct binnenkomen.
    if (url.origin === self.location.origin) {
        event.respondWith(
            networkFirst(request, SHELL_CACHE, request.mode === 'navigate' ? './index.html' : undefined)
        );
        return;
    }

    // Externe bibliotheken (Leaflet, Tailwind): uit cache, op de achtergrond verversen.
    if (url.hostname === 'unpkg.com' || url.hostname === 'cdn.tailwindcss.com') {
        event.respondWith(staleWhileRevalidate(request, LIB_CACHE));
    }
});
