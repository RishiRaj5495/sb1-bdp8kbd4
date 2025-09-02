const CACHE_NAME = 'geo-share-pwa-v1.0.0';
const urlsToCache = [
  '/',
  '/index.html',
  '/history.html',
  '/styles.css',
  '/app.js',
  '/history.js',
  '/manifest.json'
];

// Install event - cache resources
self.addEventListener('install', (event) => {
  console.log('[SW] Install event');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching app shell');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('[SW] Skip waiting');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW] Cache error during install:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activate event');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[SW] Claiming clients');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests and external URLs
  if (event.request.method !== 'GET' || 
      !event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // Return cached version if available
        if (cachedResponse) {
          // Update cache in background for HTML files
          if (event.request.destination === 'document') {
            updateCacheInBackground(event.request);
          }
          return cachedResponse;
        }

        // Fetch from network
        return fetch(event.request)
          .then((response) => {
            // Don't cache if not a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone the response
            const responseToCache = response.clone();

            // Add to cache
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch((error) => {
            console.error('[SW] Fetch failed:', error);
            
            // Return offline page for HTML requests
            if (event.request.destination === 'document') {
              return caches.match('/index.html');
            }
            
            throw error;
          });
      })
  );
});

// Background cache update
function updateCacheInBackground(request) {
  fetch(request)
    .then((response) => {
      if (response && response.status === 200) {
        caches.open(CACHE_NAME)
          .then((cache) => {
            cache.put(request, response);
          });
      }
    })
    .catch((error) => {
      console.warn('[SW] Background update failed:', error);
    });
}

// Push notification handling
self.addEventListener('push', (event) => {
  console.log('[SW] Push received');
  
  let notificationData = {};
  
  try {
    notificationData = event.data ? event.data.json() : {};
  } catch (error) {
    console.error('[SW] Error parsing push data:', error);
    notificationData = {
      title: 'New Location Shared',
      body: 'Someone shared their location with you'
    };
  }

  const options = {
    body: notificationData.body || 'Someone shared their location with you',
    icon: 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'192\' height=\'192\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%230074D9\' stroke-width=\'2\'%3E%3Cpath d=\'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z\'/%3E%3Ccircle cx=\'12\' cy=\'10\' r=\'3\'/%3E%3C/svg%3E',
    badge: 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'72\' height=\'72\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23ffffff\' stroke-width=\'2\'%3E%3Cpath d=\'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z\'/%3E%3Ccircle cx=\'12\' cy=\'10\' r=\'3\'/%3E%3C/svg%3E',
    tag: notificationData.tag || 'location-share',
    requireInteraction: true,
    actions: [
      {
        action: 'open-location',
        title: 'Open Directions',
        icon: 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%230074D9\' stroke-width=\'2\'%3E%3Cpath d=\'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z\'/%3E%3Ccircle cx=\'12\' cy=\'10\' r=\'3\'/%3E%3C/svg%3E'
      },
      {
        action: 'view-app',
        title: 'Open App',
        icon: 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%230074D9\' stroke-width=\'2\'%3E%3Cpath d=\'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\'/%3E%3Cpolyline points=\'15,3 21,3 21,9\'/%3E%3Cline x1=\'10\' y1=\'14\' x2=\'21\' y2=\'3\'/%3E%3C/svg%3E'
      }
    ],
    data: notificationData.data || {}
  };

  event.waitUntil(
    self.registration.showNotification(
      notificationData.title || '📍 New Location Shared',
      options
    )
  );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event);
  
  event.notification.close();

  const { action } = event;
  const { data } = event.notification;

  let urlToOpen = '/';
  
  if (action === 'open-location' && data.locationLink) {
    urlToOpen = data.locationLink;
  } else if (action === 'view-app') {
    urlToOpen = '/';
  } else if (data.locationLink) {
    urlToOpen = data.locationLink;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Check if app is already open
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            // Send message to existing client
            client.postMessage({
              type: 'NOTIFICATION_CLICKED',
              notificationId: data.notificationId,
              locationLink: data.locationLink,
              action
            });
            return client.focus();
          }
        }

        // Open new window
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync:', event.tag);
  
  if (event.tag === 'location-share') {
    event.waitUntil(syncPendingShares());
  }
});

// Sync pending location shares
async function syncPendingShares() {
  try {
    // Get pending shares from IndexedDB or localStorage
    const pendingShares = JSON.parse(localStorage.getItem('pendingShares') || '[]');
    
    for (const share of pendingShares) {
      try {
        const response = await fetch('http://localhost:5000/api/notifications/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(share),
        });

        if (response.ok) {
          // Remove from pending list
          const index = pendingShares.indexOf(share);
          pendingShares.splice(index, 1);
        }
      } catch (error) {
        console.error('[SW] Failed to sync share:', error);
      }
    }

    // Update pending shares
    localStorage.setItem('pendingShares', JSON.stringify(pendingShares));
    
  } catch (error) {
    console.error('[SW] Background sync error:', error);
  }
}

// Handle app updates
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Cleanup old data periodically
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'cleanup') {
    event.waitUntil(cleanupOldData());
  }
});

async function cleanupOldData() {
  try {
    // Clean up old cache entries
    const cacheStorage = await caches.open(CACHE_NAME);
    const requests = await cacheStorage.keys();
    
    // Remove cached items older than 7 days
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    for (const request of requests) {
      const response = await cacheStorage.match(request);
      if (response) {
        const dateHeader = response.headers.get('date');
        if (dateHeader && new Date(dateHeader).getTime() < oneWeekAgo) {
          await cacheStorage.delete(request);
        }
      }
    }
    
    console.log('[SW] Cleanup completed');
  } catch (error) {
    console.error('[SW] Cleanup error:', error);
  }
}