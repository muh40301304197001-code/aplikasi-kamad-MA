import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export function computeAchievementPct(targetValue, actualValue) {
  const target = Number(targetValue || 0);
  const actual = Number(actualValue || 0);
  if (target <= 0) return 0;
  return Number(Math.min(100, Math.max(0, (actual / target) * 100)).toFixed(1));
}

export async function listWorkPrograms(madrasahId, year = null) {
  const rows = await db.work_programs
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
  return year ? rows.filter((r) => String(r.year) === String(year)) : rows;
}

export async function saveWorkProgram(data, madrasahId, userId = null) {
  const achievementPct = computeAchievementPct(data.target_value, data.actual_value);
  return saveEntityLocal(
    'work_programs',
    'work_programs',
    {
      ...data,
      achievement_pct: achievementPct,
      status: data.status || 'Berjalan'
    },
    madrasahId,
    userId
  );
}

export const deleteWorkProgram = (id, userId = null) =>
  softDeleteEntityLocal('work_programs', 'work_programs', id, userId);
