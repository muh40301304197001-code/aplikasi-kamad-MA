import './bootstrap';
import { db, requestPersistentStorage } from './db/database';

function updateNetworkBadge() {
  const online = navigator.onLine;
  const el = document.getElementById('simkamad-net-status');
  if (!el) return;
  el.textContent = online ? 'Online' : 'Offline siap';
  el.dataset.state = online ? 'online' : 'offline';
}

window.addEventListener('online', updateNetworkBadge);
window.addEventListener('offline', updateNetworkBadge);

document.addEventListener('DOMContentLoaded', async () => {
  updateNetworkBadge();
  await requestPersistentStorage();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('SW gagal didaftarkan:', err);
    });
  }
});

window.simkamadDb = db;
