import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export async function listStudentAchievements(madrasahId, studentId = null) {
  if (!db.student_achievements) return [];
  const rows = await db.student_achievements
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
  return studentId ? rows.filter((r) => r.student_id === studentId) : rows;
}

export const saveStudentAchievement = (data, madrasahId, userId = null) => {
  if (!db.student_achievements) {
    throw new Error('Store student_achievements belum terdaftar di skema Dexie.');
  }
  return saveEntityLocal('student_achievements', 'student_achievements', data, madrasahId, userId);
};

export const deleteStudentAchievement = (id, userId = null) =>
  softDeleteEntityLocal('student_achievements', 'student_achievements', id, userId);
