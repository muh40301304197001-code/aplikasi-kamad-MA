import { db, getDeviceId } from '../db/database';
import { enqueueChange } from '../sync/sync-queue';

export async function saveEntityLocal(storeName, entityType, record, madrasahId, userId = null) {
  const now = new Date().toISOString();
  const existing = record.id ? await db[storeName].get(record.id) : null;
  const nextVersion = existing ? (existing.version || 1) + 1 : (record.version || 1);

  const payload = {
    ...record,
    id: record.id || crypto.randomUUID(),
    madrasah_id: record.madrasah_id || madrasahId,
    created_at: existing?.created_at || record.created_at || now,
    updated_at: now,
    deleted_at: record.deleted_at ?? null,
    version: nextVersion,
    device_id: getDeviceId(),
    created_by: existing?.created_by || userId,
    updated_by: userId,
    sync_status: 'Menunggu'
  };

  await db[storeName].put(payload);
  await enqueueChange({
    entityType,
    entityId: payload.id,
    operation: 'upsert',
    version: payload.version,
    payload
  });

  return payload;
}

export async function softDeleteEntityLocal(storeName, entityType, id, userId = null) {
  const existing = await db[storeName].get(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const payload = {
    ...existing,
    deleted_at: now,
    updated_at: now,
    version: (existing.version || 1) + 1,
    device_id: getDeviceId(),
    updated_by: userId,
    sync_status: 'Menunggu'
  };

  await db[storeName].put(payload);
  await enqueueChange({
    entityType,
    entityId: payload.id,
    operation: 'delete',
    version: payload.version,
    payload: { id: payload.id, deleted_at: now, version: payload.version }
  });

  return payload;
}
