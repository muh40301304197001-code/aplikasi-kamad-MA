import './bootstrap';
import { SYNC_STATUS, getPendingQueue } from './sync/sync-queue';

function updateNetworkBadge() {
    const badge = document.getElementById('net-status-badge');
    if (!badge) return;
    const online = navigator.onLine;
    badge.textContent = online ? 'Online' : 'Offline';
    badge.className = online
        ? 'text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800'
        : 'text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800';
}

async function updateQueueCount() {
    const el = document.getElementById('sync-queue-count');
    if (!el || typeof getPendingQueue !== 'function') return;
    try {
        const pending = await getPendingQueue();
        const count = Array.isArray(pending) ? pending.length : 0;
        el.textContent = `Antrean: ${count} (${SYNC_STATUS?.PENDING ?? 'Menunggu'})`;
    } catch {
        el.textContent = 'Antrean: 0';
    }
}

window.addEventListener('online', () => {
    updateNetworkBadge();
    updateQueueCount();
});
window.addEventListener('offline', updateNetworkBadge);

document.addEventListener('DOMContentLoaded', () => {
    updateNetworkBadge();
    updateQueueCount();
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
});
