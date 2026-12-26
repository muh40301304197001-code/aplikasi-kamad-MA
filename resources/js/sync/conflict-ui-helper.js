import { db } from '../db/database';
import { resolveConflict, CONFLICT_RESOLUTION } from './conflict-handler';

export async function listOpenConflicts(madrasahId = null) {
  const rows = await db.sync_conflicts
    .where('status')
    .equals('open')
    .toArray();

  if (!madrasahId) return rows;
  return rows.filter((r) => {
    const payload = r.local_payload || r.server_payload || {};
    return !payload.madrasah_id || payload.madrasah_id === madrasahId;
  });
}

export async function applyConflictDecision(conflictId, decision, resolvedBy = null) {
  const validDecisions = new Set([
    CONFLICT_RESOLUTION.KEEP_LOCAL,
    CONFLICT_RESOLUTION.ACCEPT_SERVER,
    CONFLICT_RESOLUTION.MERGE
  ]);

  if (!validDecisions.has(decision)) {
    throw new Error(`Keputusan konflik tidak valid: ${decision}`);
  }

  return resolveConflict(conflictId, decision, resolvedBy);
}
