import './bootstrap';
import { db, requestPersistentStorage, clearLocalSession } from './db/database';
import { pushPendingChanges } from './sync/sync-engine';

function updateNetworkBadge() {
  const online = navigator.onLine;
  const el = document.getElementById('simkamad-net-status');
  if (!el) return;
  el.textContent = online ? 'Online' : 'Offline siap';
  el.dataset.state = online ? 'online' : 'offline';
}

async function tryAutoSync() {
  if (!navigator.onLine) return;
  try {
    await pushPendingChanges();
  } catch (err) {
    console.warn('Sinkronisasi tertunda:', err.message);
  }
}

window.addEventListener('online', () => {
  updateNetworkBadge();
  tryAutoSync();
});
window.addEventListener('offline', updateNetworkBadge);

document.addEventListener('DOMContentLoaded', async () => {
  updateNetworkBadge();
  await requestPersistentStorage();
  await tryAutoSync();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('SW gagal didaftarkan:', err);
    });
  }
});

window.simkamadDb = db;
window.simkamadClearSession = clearLocalSession;
