import Dexie from 'dexie';
import { DB_NAME, DB_VERSION, STORES_V1 } from './schema';

export const db = new Dexie(DB_NAME);
db.version(DB_VERSION).stores(STORES_V1);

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
