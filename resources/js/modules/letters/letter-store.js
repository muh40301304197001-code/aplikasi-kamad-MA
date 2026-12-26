import { db } from '../../db/database';
import { saveEntityLocal } from '../../services/local-repository';

export const LETTER_STATUS = {
  RECEIVED: 'Diterima',
  RECORDED: 'Dicatat',
  REVIEWED: 'Diperiksa Kepala Madrasah',
  DISPOSED: 'Didisposisi',
  FOLLOW_UP: 'Ditindaklanjuti',
  ARCHIVED: 'Diarsipkan'
};

export async function listIncomingLetters(madrasahId) {
  return db.incoming_letters
    .where('madrasah_id')
    .equals(madrasahId)
    .toArray();
}

export async function saveIncomingLetter(data, madrasahId, userId = null) {
  const status = data.status || LETTER_STATUS.RECEIVED;
  const history = Array.isArray(data.disposition_history) ? [...data.disposition_history] : [];

  if (data.disposition_note) {
    history.push({
      at: new Date().toISOString(),
      by: userId,
      to: data.assigned_to || null,
      note: data.disposition_note,
      status
    });
  }

  return saveEntityLocal(
    'incoming_letters',
    'incoming_letters',
    { ...data, status, disposition_history: history },
    madrasahId,
    userId
  );
}
