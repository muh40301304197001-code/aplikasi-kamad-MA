import { db, getDeviceId } from '../db/database';
import { getPendingQueue, markQueueSynced, markQueueFailed, SYNC_STATUS } from './sync-queue';
import { recordConflict } from './conflict-handler';

const CURSOR_KEY = 'sync_server_cursor';

async function getCursor() {
  const row = await db.settings.get(CURSOR_KEY);
  return row?.value ?? null;
}

async function setCursor(cursor) {
  if (!cursor) return;
  await db.settings.put({
    key: CURSOR_KEY,
    value: cursor,
    updated_at: new Date().toISOString()
  });
}

export async function pushPendingChanges({ madrasahId, token = null, apiBase = '/api' }) {
  if (!navigator.onLine) {
    return { skipped: true, reason: 'offline' };
  }

  const pending = await getPendingQueue();
  if (!pending.length) {
    return { pushed: 0, conflicts: 0 };
  }

  const batchId = crypto.randomUUID();
  const deviceId = getDeviceId();
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Idempotency-Key': batchId,
    'X-Device-Id': deviceId
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const changes = pending.map((item) => ({
    entity: item.entity_type,
    id: item.entity_id,
    operation: item.operation,
    version: item.version || 1,
    data: item.payload || {}
  }));

  const response = await fetch(`${apiBase}/sync/push`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      device_id: deviceId,
      batch_id: batchId,
      madrasah_id: madrasahId,
      changes
    })
  });

  if (!response.ok) {
    for (const item of pending) {
      await markQueueFailed(item.local_seq, `HTTP ${response.status}`);
    }
    throw new Error(`Sync push gagal (HTTP ${response.status})`);
  }

  const result = await response.json();
  const conflictIds = new Set((result.conflicts || []).map((c) => c.id));

  for (const item of pending) {
    if (conflictIds.has(item.entity_id)) {
      const serverConflict = (result.conflicts || []).find((c) => c.id === item.entity_id);
      await recordConflict({
        entityType: item.entity_type,
        entityId: item.entity_id,
        localVersion: item.version || 1,
        serverVersion: serverConflict?.server_version ?? item.version ?? 1,
        localPayload: item.payload || {},
        serverPayload: serverConflict?.server_data || {},
        queueLocalSeq: item.local_seq
      });
    } else {
      await markQueueSynced(item.local_seq);
      if (db[item.entity_type]?.get) {
        const current = await db[item.entity_type].get(item.entity_id);
        if (current) {
          await db[item.entity_type].put({
            ...current,
            sync_status: SYNC_STATUS.SYNCED
          });
        }
      }
    }
  }

  if (result.server_cursor) {
    await setCursor(result.server_cursor);
  }

  return {
    batch_id: batchId,
    accepted: result.accepted ?? 0,
    conflicts: (result.conflicts || []).length,
    server_cursor: result.server_cursor ?? null
  };
}

export async function pullServerChanges({ madrasahId, token = null, apiBase = '/api' }) {
  if (!navigator.onLine) {
    return { skipped: true, reason: 'offline' };
  }

  const cursor = await getCursor();
  const params = new URLSearchParams({ madrasah_id: madrasahId });
  if (cursor) params.set('cursor', cursor);

  const headers = {
    'Accept': 'application/json',
    'X-Device-Id': getDeviceId()
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${apiBase}/sync/pull?${params.toString()}`, { headers });
  if (!response.ok) {
    throw new Error(`Sync pull gagal (HTTP ${response.status})`);
  }

  const result = await response.json();
  const changes = Array.isArray(result.changes) ? result.changes : [];

  for (const ch of changes) {
    const table = db[ch.entity_type];
    if (!table) continue;

    const payload = typeof ch.payload === 'string' ? JSON.parse(ch.payload) : (ch.payload || {});
    if (ch.operation === 'delete') {
      await table.delete(ch.entity_id);
    } else {
      await table.put({
        ...payload,
        id: ch.entity_id,
        madrasah_id: ch.madrasah_id,
        version: ch.version,
        sync_status: SYNC_STATUS.SYNCED
      });
    }
  }

  if (result.server_cursor) {
    await setCursor(result.server_cursor);
  }

  return { pulled: changes.length, server_cursor: result.server_cursor ?? null };
}
