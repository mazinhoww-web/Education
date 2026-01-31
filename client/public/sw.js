const CACHE_NAME = 'lista-escolar-v1';
const STATIC_CACHE = 'static-v1';
const DYNAMIC_CACHE = 'dynamic-v1';

// Assets to cache on install
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/favicon.png'
];

// API routes to cache with network-first strategy
const API_CACHE_ROUTES = [
    '/api/schools',
    '/api/grades',
    '/api/categories'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('[SW] Installing service worker...');
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then((cache) => {
                console.log('[SW] Pre-caching static assets');
                return cache.addAll(STATIC_ASSETS);
            })
            .then(() => self.skipWaiting())
    );
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating service worker...');
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter((name) => name !== STATIC_CACHE && name !== DYNAMIC_CACHE)
                        .map((name) => {
                            console.log('[SW] Deleting old cache:', name);
                            return caches.delete(name);
                        })
                );
            })
            .then(() => self.clients.claim())
    );
});

// Fetch event - handle requests
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }

    // Skip external requests
    if (!url.origin.includes(self.location.origin)) {
        return;
    }

    // API requests - Network first, fallback to cache
    if (url.pathname.startsWith('/api/')) {
        event.respondWith(networkFirst(request));
        return;
    }

    // Static assets - Cache first
    if (isStaticAsset(url.pathname)) {
        event.respondWith(cacheFirst(request));
        return;
    }

    // HTML pages - Network first with offline fallback
    if (request.headers.get('accept')?.includes('text/html')) {
        event.respondWith(networkFirstWithOffline(request));
        return;
    }

    // Default - Network first
    event.respondWith(networkFirst(request));
});

// Check if request is for a static asset
function isStaticAsset(pathname) {
    return pathname.match(/\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$/);
}

// Cache first strategy - good for static assets
async function cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) {
        return cached;
    }

    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(STATIC_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (error) {
        console.error('[SW] Cache first error:', error);
        throw error;
    }
}

// Network first strategy - good for API data
async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (error) {
        console.log('[SW] Network failed, trying cache...');
        const cached = await caches.match(request);
        if (cached) {
            return cached;
        }
        throw error;
    }
}

// Network first with offline page fallback
async function networkFirstWithOffline(request) {
    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (error) {
        console.log('[SW] Network failed for HTML, trying cache...');
        const cached = await caches.match(request);
        if (cached) {
            return cached;
        }

        // Return cached homepage as fallback
        const homeCached = await caches.match('/');
        if (homeCached) {
            return homeCached;
        }

        // Generate offline page
        return new Response(
            `<!DOCTYPE html>
      <html lang="pt-BR">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Offline - Lista Escolar</title>
          <style>
            body {
              font-family: system-ui, -apple-system, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              background: linear-gradient(135deg, #f5f3ff 0%, #ffffff 50%, #eff6ff 100%);
            }
            .container {
              text-align: center;
              padding: 2rem;
            }
            .icon {
              font-size: 4rem;
              margin-bottom: 1rem;
            }
            h1 {
              color: #7c3aed;
              margin-bottom: 0.5rem;
            }
            p {
              color: #6b7280;
              margin-bottom: 1.5rem;
            }
            button {
              background: #7c3aed;
              color: white;
              border: none;
              padding: 0.75rem 1.5rem;
              border-radius: 0.5rem;
              font-size: 1rem;
              cursor: pointer;
            }
            button:hover {
              background: #6d28d9;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon">📚</div>
            <h1>Você está offline</h1>
            <p>Verifique sua conexão com a internet e tente novamente.</p>
            <button onclick="window.location.reload()">Tentar novamente</button>
          </div>
        </body>
      </html>`,
            {
                headers: { 'Content-Type': 'text/html' }
            }
        );
    }
}

// Background sync for cart actions
self.addEventListener('sync', (event) => {
    console.log('[SW] Background sync event:', event.tag);

    if (event.tag === 'cart-sync') {
        event.waitUntil(syncCart());
    }

    if (event.tag === 'event-sync') {
        event.waitUntil(syncEvents());
    }
});

// Sync cart data
async function syncCart() {
    try {
        // Get pending cart actions from IndexedDB
        const pending = await getPendingCartActions();

        for (const action of pending) {
            await fetch('/api/events/internal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(action)
            });
        }

        // Clear pending actions
        await clearPendingCartActions();
        console.log('[SW] Cart synced successfully');
    } catch (error) {
        console.error('[SW] Cart sync failed:', error);
    }
}

// Sync pending events
async function syncEvents() {
    try {
        const pending = await getPendingEvents();

        for (const event of pending) {
            await fetch('/api/events/internal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(event)
            });
        }

        await clearPendingEvents();
        console.log('[SW] Events synced successfully');
    } catch (error) {
        console.error('[SW] Events sync failed:', error);
    }
}

// Placeholder functions for IndexedDB operations
// These would be implemented with actual IndexedDB logic
async function getPendingCartActions() {
    return [];
}

async function clearPendingCartActions() {
    return;
}

async function getPendingEvents() {
    return [];
}

async function clearPendingEvents() {
    return;
}

// Push notifications (for future use)
self.addEventListener('push', (event) => {
    console.log('[SW] Push received:', event);

    const data = event.data?.json() ?? {
        title: 'Lista Escolar',
        body: 'Você tem uma atualização!',
        icon: '/icons/icon-192x192.png'
    };

    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: data.icon || '/icons/icon-192x192.png',
            badge: '/icons/badge-72x72.png',
            vibrate: [100, 50, 100],
            data: data.url || '/'
        })
    );
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
    console.log('[SW] Notification clicked:', event);
    event.notification.close();

    event.waitUntil(
        clients.openWindow(event.notification.data || '/')
    );
});
