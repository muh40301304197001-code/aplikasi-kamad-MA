import './bootstrap';
import { SYNC_STATUS, getPendingQueue } from './sync/sync-queue';
import { pushPendingChanges, pullServerChanges } from './sync/sync-engine';

let isSyncing = false;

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

export async function runSyncCycle() {
    if (isSyncing || !navigator.onLine) return;
    isSyncing = true;
    const btn = document.getElementById('btn-sync-now');
    if (btn) btn.disabled = true;

    try {
        await pushPendingChanges();
        const cursor = localStorage.getItem('simkamad_sync_cursor') || null;
        const pulled = await pullServerChanges({ cursor });
        if (pulled?.server_cursor) {
            localStorage.setItem('simkamad_sync_cursor', pulled.server_cursor);
        }
    } catch (err) {
        console.warn('Sinkronisasi tertunda:', err?.message ?? err);
    } finally {
        isSyncing = false;
        if (btn) btn.disabled = false;
        await updateQueueCount();
    }
}

window.addEventListener('online', () => {
    updateNetworkBadge();
    updateQueueCount();
    runSyncCycle();
});
window.addEventListener('offline', updateNetworkBadge);

document.addEventListener('DOMContentLoaded', () => {
    updateNetworkBadge();
    updateQueueCount();
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const btn = document.getElementById('btn-sync-now');
    if (btn) {
        btn.addEventListener('click', () => runSyncCycle());
    }
});
