export const DB_NAME = 'simkamad_db';
export const DB_VERSION = 5;

export const STORES_V1 = {
  madrasahs: 'id, nsm, npsn, madrasah_id, updated_at, sync_status',
  employees: 'id, madrasah_id, nip, name, position, updated_at, deleted_at, sync_status',
  gurus: 'id, madrasah_id, employee_id, nip, nuptk, updated_at, deleted_at, sync_status',
  siswas: 'id, madrasah_id, nis, nisn, name, status, updated_at, deleted_at, sync_status',
  classrooms: 'id, madrasah_id, academic_year_id, name, grade, updated_at, deleted_at, sync_status',
  financial_transactions: 'id, madrasah_id, transaction_number, transaction_date, type, sync_status',
  incoming_letters: 'id, madrasah_id, letter_number, received_date, sync_status',
  work_programs: 'id, madrasah_id, year, status, updated_at, sync_status',
  documents: 'id, madrasah_id, category, title, updated_at, sync_status',
  sync_queue: '++local_seq, id, entity_type, entity_id, operation, version, device_id, sync_status, created_at',
  sync_conflicts: 'id, entity_type, entity_id, status, detected_at',
  settings: 'key, updated_at'
};

export const STORES_V2 = {
  ...STORES_V1,
  academic_years: 'id, madrasah_id, name, is_active, updated_at, deleted_at, sync_status',
  subjects: 'id, madrasah_id, code, name, updated_at, deleted_at, sync_status',
  schedules: 'id, madrasah_id, academic_year_id, classroom_id, employee_id, day, updated_at, deleted_at, sync_status'
};

export const STORES_V3 = {
  ...STORES_V2,
  assets: 'id, madrasah_id, asset_code, category_id, condition, updated_at, deleted_at, sync_status',
  attendances: 'id, madrasah_id, session_id, person_type, person_id, date, status, updated_at, deleted_at, sync_status'
};

export const STORES_V4 = {
  ...STORES_V3,
  meetings: 'id, madrasah_id, meeting_date, location, updated_at, deleted_at, sync_status'
};

export const STORES_V5 = {
  ...STORES_V4,
  supervisions: 'id, madrasah_id, program_id, employee_id, status, updated_at, deleted_at, sync_status',
  student_achievements: 'id, madrasah_id, student_id, level, date, updated_at, deleted_at, sync_status'
};
