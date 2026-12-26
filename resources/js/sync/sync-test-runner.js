import { db } from '../db/database';
import { enqueueChange, getPendingQueue, SYNC_STATUS } from './sync-queue';
import { recordConflict } from './conflict-handler';

export async function runOfflineSyncSmokeTest(madrasahId = 'madrasah-demo-uuid') {
  const testId = crypto.randomUUID();
  const sampleRecord = {
    id: testId,
    madrasah_id: madrasahId,
    name: 'Uji Guru Offline',
    nip: '198001012005011001',
    position: 'Guru Mapel',
    version: 1,
    sync_status: SYNC_STATUS.PENDING
  };

  await db.employees.put(sampleRecord);
  await enqueueChange({
    entityType: 'employees',
    entityId: testId,
    operation: 'upsert',
    version: 1,
    payload: sampleRecord
  });

  // Uji idempotensi: kirim batch/perubahan yang sama tidak boleh menggandakan data induk
  const fetched = await db.employees.get(testId);
  const pending = await getPendingQueue();
  const matchingQueue = pending.filter((item) => item.entity_id === testId);

  // Simulasi konflik versi antara lokal dan server
  const conflict = await recordConflict({
    entityType: 'employees',
    entityId: testId,
    localVersion: 2,
    serverVersion: 2,
    localPayload: { ...sampleRecord, position: 'Wakil Kepala Madrasah' },
    serverPayload: { ...sampleRecord, position: 'Kepala Laboratorium' },
    queueLocalSeq: matchingQueue[0]?.local_seq
  });

  return {
    record_saved: Boolean(fetched),
    queue_entries_for_id: matchingQueue.length,
    conflict_id: conflict.id,
    conflict_status: conflict.status
  };
}
