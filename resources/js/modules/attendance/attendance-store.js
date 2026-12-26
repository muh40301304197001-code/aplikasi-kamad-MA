import { db } from '../../db/database';
import { saveEntityLocal } from '../../services/local-repository';

export const ATTENDANCE_STATUS = [
  'Hadir',
  'Izin',
  'Sakit',
  'Dinas luar',
  'Tanpa keterangan'
];

export async function listAttendancesByDate(madrasahId, date) {
  if (!db.attendances) return [];
  return db.attendances
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at && r.date === date)
    .toArray();
}

export async function recordAttendance(data, madrasahId, userId = null) {
  if (!db.attendances) {
    throw new Error('Store attendances belum terdaftar di skema Dexie.');
  }
  if (!ATTENDANCE_STATUS.includes(data.status)) {
    throw new Error('Status absensi tidak valid.');
  }

  return saveEntityLocal(
    'attendances',
    'attendances',
    {
      ...data,
      date: data.date || new Date().toISOString().slice(0, 10),
      check_in: data.check_in || null,
      check_out: data.check_out || null
    },
    madrasahId,
    userId
  );
}
