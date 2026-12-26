import { db } from '../../db/database';
import { saveEntityLocal, softDeleteEntityLocal } from '../../services/local-repository';

export const DOCUMENT_CATEGORIES = [
  'Kelembagaan',
  'Kepegawaian',
  'Akademik',
  'Keuangan',
  'Sarana Prasarana',
  'Supervisi',
  'Akreditasi',
  'Kegiatan'
];

export async function listDocuments(madrasahId, category = null) {
  const rows = await db.documents
    .where('madrasah_id')
    .equals(madrasahId)
    .filter((r) => !r.deleted_at)
    .toArray();
  return category ? rows.filter((r) => r.category === category) : rows;
}

export async function saveDocument(data, madrasahId, userId = null) {
  const category = data.category || 'Kelembagaan';
  if (!DOCUMENT_CATEGORIES.includes(category)) {
    throw new Error('Kategori dokumen tidak valid.');
  }

  return saveEntityLocal(
    'documents',
    'documents',
    {
      ...data,
      category,
      doc_version: Number(data.doc_version || 1)
    },
    madrasahId,
    userId
  );
}

export const deleteDocument = (id, userId = null) =>
  softDeleteEntityLocal('documents', 'documents', id, userId);
