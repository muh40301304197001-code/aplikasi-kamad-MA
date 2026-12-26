import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export async function listClassrooms(madrasahId) {
  return db.classrooms
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
}

export const saveClassroom = (data, madrasahId, userId = null) =>
  saveEntityLocal('classrooms', 'classrooms', data, madrasahId, userId);

export const deleteClassroom = (id, userId = null) =>
  softDeleteEntityLocal('classrooms', 'classrooms', id, userId);
