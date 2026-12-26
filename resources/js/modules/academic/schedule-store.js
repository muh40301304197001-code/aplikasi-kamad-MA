import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

function hasTimeOverlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

export async function listSchedules(madrasahId, day = null) {
  if (!db.schedules) return [];
  const rows = await db.schedules
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
  return day ? rows.filter((r) => r.day === day) : rows;
}

export async function saveSchedule(data, madrasahId, userId = null) {
  if (!db.schedules) {
    throw new Error('Store schedules belum terdaftar di skema Dexie.');
  }

  const existingRows = await listSchedules(madrasahId, data.day);
  const conflict = existingRows.find(
    (row) =>
      row.id !== data.id &&
      hasTimeOverlap(data.start_time, data.end_time, row.start_time, row.end_time) &&
      (row.classroom_id === data.classroom_id || row.employee_id === data.employee_id)
  );

  if (conflict) {
    throw new Error('Bentrok jadwal: kelas atau guru sudah terpakai pada rentang jam tersebut.');
  }

  return saveEntityLocal('schedules', 'schedules', data, madrasahId, userId);
}

export const deleteSchedule = (id, userId = null) =>
  softDeleteEntityLocal('schedules', 'schedules', id, userId);
