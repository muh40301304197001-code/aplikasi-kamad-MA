import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export async function listMeetings(madrasahId) {
  if (!db.meetings) return [];
  return db.meetings
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
}

export async function saveMeeting(data, madrasahId, userId = null) {
  if (!db.meetings) {
    throw new Error('Store meetings belum terdaftar di skema Dexie.');
  }

  return saveEntityLocal(
    'meetings',
    'meetings',
    {
      ...data,
      meeting_date: data.meeting_date || new Date().toISOString().slice(0, 10),
      minutes: data.minutes || '',
      action_items: Array.isArray(data.action_items) ? data.action_items : []
    },
    madrasahId,
    userId
  );
}

export const deleteMeeting = (id, userId = null) =>
  softDeleteEntityLocal('meetings', 'meetings', id, userId);
