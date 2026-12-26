import { db, getDeviceId } from '../db/database';

export const SYNC_STATUS = {
  PENDING: 'Menunggu',
  PROCESSING: 'Memproses',
  SYNCED: 'Tersinkron',
  CONFLICT: 'Konflik'
};

export async function enqueueChange({ entityType, entityId, operation, version, payload }) {
  const entry = {
    id: crypto.randomUUID(),
    entity_type: entityType,
    entity_id: entityId,
    operation,
    version: version ?? 1,
    device_id: getDeviceId(),
    sync_status: SYNC_STATUS.PENDING,
    payload,
    created_at: new Date().toISOString()
  };
  await db.sync_queue.add(entry);
  return entry;
}

export async function getPendingQueue() {
  return db.sync_queue.where('sync_status').equals(SYNC_STATUS.PENDING).toArray();
}

export async function markQueueStatus(localSeq, status) {
  await db.sync_queue.update(localSeq, { sync_status: status });
}

export const SYNC_STATUS = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  SYNCED: 'synced',
  FAILED: 'failed',
  CONFLICT: 'conflict'
});

export async function markQueueSynced(localSeq) {
  return markQueueStatus(localSeq, SYNC_STATUS.SYNCED);
}

export async function markQueueFailed(localSeq, _reason = null) {
  return markQueueStatus(localSeq, SYNC_STATUS.FAILED);
}

export const SYNC_STATUS = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  SYNCED: 'synced',
  FAILED: 'failed',
  CONFLICT: 'conflict'
});

export async function markQueueSynced(localSeq) {
  return markQueueStatus(localSeq, SYNC_STATUS.SYNCED);
}

export async function markQueueFailed(localSeq, _reason = null) {
  return markQueueStatus(localSeq, SYNC_STATUS.FAILED);
}
