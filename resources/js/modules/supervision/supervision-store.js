import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export const SUPERVISION_STATUS = [
  'Direncanakan',
  'Dilaksanakan',
  'Dievaluasi',
  'Tindak Lanjut',
  'Selesai'
];

export async function listSupervisions(madrasahId, status = null) {
  if (!db.supervisions) return [];
  const rows = await db.supervisions
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
  return status ? rows.filter((r) => r.status === status) : rows;
}

export async function saveSupervision(data, madrasahId, userId = null) {
  if (!db.supervisions) {
    throw new Error('Store supervisions belum terdaftar di skema Dexie.');
  }
  const status = data.status || 'Direncanakan';
  if (!SUPERVISION_STATUS.includes(status)) {
    throw new Error('Status supervisi tidak valid.');
  }

  return saveEntityLocal(
    'supervisions',
    'supervisions',
    {
      ...data,
      status,
      findings: data.findings || '',
      recommendations: data.recommendations || '',
      follow_up: data.follow_up || ''
    },
    madrasahId,
    userId
  );
}

export const deleteSupervision = (id, userId = null) =>
  softDeleteEntityLocal('supervisions', 'supervisions', id, userId);
