import Dexie from 'dexie';
import { DB_NAME } from './schema';
import { applyDexieMigrations } from './migrations';

export const db = new Dexie(DB_NAME);
applyDexieMigrations(db);

export async function requestPersistentStorage() {
  if (navigator.storage && navigator.storage.persist) {
    return navigator.storage.persist();
  }
  return false;
}

export function getDeviceId() {
  const KEY = 'simkamad_device_uuid';
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function clearLocalSession() {
  localStorage.removeItem('simkamad_offline_token');
  localStorage.removeItem('simkamad_server_cursor');
}
