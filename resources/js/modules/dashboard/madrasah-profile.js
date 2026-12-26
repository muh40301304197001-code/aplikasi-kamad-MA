import { db } from '../../db/database';
import { saveEntityLocal } from '../../services/local-repository';

export async function getActiveMadrasah() {
  const list = await db.madrasahs.toArray();
  return list[0] || null;
}

export async function saveMadrasahProfile(data, userId = null) {
  const id = data.id || crypto.randomUUID();
  return saveEntityLocal('madrasahs', 'madrasahs', { ...data, id }, id, userId);
}
