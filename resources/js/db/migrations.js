import { DB_VERSION, STORES_V1 } from './schema';

export function applyDexieMigrations(db) {
  // Versi 1: skema inti SIMKAMAD (UUID, madrasah_id, version, deleted_at, sync_status)
  db.version(DB_VERSION).stores(STORES_V1);

  // Contoh pola migrasi versi berikutnya (tanpa menghapus data pengguna):
  // db.version(2).stores({ ...STORES_V1 }).upgrade(async (tx) => { ... });
}
