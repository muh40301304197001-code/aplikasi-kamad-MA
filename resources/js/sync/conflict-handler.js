import { db } from '../db/database';
import { SYNC_STATUS } from './sync-queue';

export const CONFLICT_STRATEGIES = {
  employees: 'version_prompt',       // Deteksi versi & minta keputusan
  gurus: 'version_prompt',
  siswas: 'record_conflict',         // Deteksi konflik per catatan
  incoming_letters: 'history_log',   // Riwayat disposisi
  financial_transactions: 'ledger_append_only', // Koreksi lewat transaksi baru
  work_programs: 'merge_non_conflicting'
};

export async function recordConflict({ entityType, entityId, localVersion, serverVersion, localPayload, serverPayload, queueLocalSeq }) {
  const conflict = {
    id: crypto.randomUUID(),
    entity_type: entityType,
    entity_id: entityId,
    local_version: localVersion,
    server_version: serverVersion,
    local_payload: localPayload,
    server_payload: serverPayload,
    strategy: CONFLICT_STRATEGIES[entityType] || 'version_prompt',
    status: 'Terbuka',
    detected_at: new Date().toISOString()
  };

  await db.sync_conflicts.put(conflict);
  if (queueLocalSeq !== undefined) {
    await db.sync_queue.update(queueLocalSeq, { sync_status: SYNC_STATUS.CONFLICT });
  }
  return conflict;
}
