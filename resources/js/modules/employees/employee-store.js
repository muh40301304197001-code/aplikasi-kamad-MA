import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export async function listEmployees(madrasahId, keyword = '') {
  const rows = await db.employees
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();

  const q = keyword.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    (r) =>
      (r.name || '').toLowerCase().includes(q) ||
      (r.nip || '').toLowerCase().includes(q) ||
      (r.position || '').toLowerCase().includes(q)
  );
}

export const saveEmployee = (data, madrasahId, userId = null) =>
  saveEntityLocal('employees', 'employees', data, madrasahId, userId);

export const deleteEmployee = (id, userId = null) =>
  softDeleteEntityLocal('employees', 'employees', id, userId);
