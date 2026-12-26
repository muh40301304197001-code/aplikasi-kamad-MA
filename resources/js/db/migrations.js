import { STORES_V1, STORES_V2, STORES_V3 } from './schema';

export function applyDexieMigrations(db) {
  db.version(1).stores(STORES_V1);
  db.version(2).stores(STORES_V2);
  db.version(3).stores(STORES_V3);
}
