import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export const ASSET_CONDITIONS = [
  'Baik',
  'Perlu Perbaikan',
  'Rusak Berat',
  'Dihapuskan'
];

export async function listAssets(madrasahId, condition = null) {
  if (!db.assets) return [];
  const rows = await db.assets
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
  return condition ? rows.filter((r) => r.condition === condition) : rows;
}

export async function saveAsset(data, madrasahId, userId = null) {
  if (!db.assets) {
    throw new Error('Store assets belum terdaftar di skema Dexie.');
  }
  const condition = data.condition || 'Baik';
  if (!ASSET_CONDITIONS.includes(condition)) {
    throw new Error('Kondisi aset tidak valid.');
  }

  return saveEntityLocal(
    'assets',
    'assets',
    {
      ...data,
      condition,
      quantity: Number(data.quantity ?? 1)
    },
    madrasahId,
    userId
  );
}

export const deleteAsset = (id, userId = null) =>
  softDeleteEntityLocal('assets', 'assets', id, userId);
