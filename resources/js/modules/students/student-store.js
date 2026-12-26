import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export async function listStudents(madrasahId, keyword = '') {
  const rows = await db.siswas
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();

  const q = keyword.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    (r) =>
      (r.name || '').toLowerCase().includes(q) ||
      (r.nis || '').toLowerCase().includes(q) ||
      (r.nisn || '').toLowerCase().includes(q)
  );
}

export const saveStudent = (data, madrasahId, userId = null) =>
  saveEntityLocal('siswas', 'siswas', data, madrasahId, userId);

export const deleteStudent = (id, userId = null) =>
  softDeleteEntityLocal('siswas', 'siswas', id, userId);
