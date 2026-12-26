import { db, getDeviceId } from '../db/database';
import { getPendingQueue, markQueueStatus, SYNC_STATUS } from './sync-queue';

const CURSOR_KEY = 'simkamad_server_cursor';

export function getServerCursor() {
  return localStorage.getItem(CURSOR_KEY) || null;
}

export function setServerCursor(cursor) {
  if (cursor) localStorage.setItem(CURSOR_KEY, cursor);
}

export async function pushPendingChanges(endpoint = '/api/sync/push', token = null) {
  if (!navigator.onLine) return { skipped: 'offline' };

  const pending = await getPendingQueue();
  if (!pending.length) return { pushed: 0 };

  const batchId = crypto.randomUUID();
  for (const item of pending) {
    await markQueueStatus(item.local_seq, SYNC_STATUS.PROCESSING);
  }

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const body = {
    device_id: getDeviceId(),
    batch_id: batchId,
    changes: pending.map((item) => ({
      entity: item.entity_type,
      id: item.entity_id,
      operation: item.operation,
      version: item.version,
      data: item.payload
    }))
  };

  const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) {
    for (const item of pending) {
      await markQueueStatus(item.local_seq, SYNC_STATUS.PENDING);
    }
    throw new Error(`Sync push gagal (${res.status})`);
  }

  const result = await res.json();
  if (result.server_cursor) setServerCursor(result.server_cursor);

  const conflictedIds = new Set((result.conflicts || []).map((c) => c.id));
  for (const item of pending) {
    const nextStatus = conflictedIds.has(item.entity_id) ? SYNC_STATUS.CONFLICT : SYNC_STATUS.SYNCED;
    await markQueueStatus(item.local_seq, nextStatus);
  }

  return result;
}
