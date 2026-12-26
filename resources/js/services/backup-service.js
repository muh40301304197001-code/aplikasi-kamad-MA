import { db, getDeviceId } from '../db/database';
import { DB_NAME, DB_VERSION } from '../db/schema';

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createLocalBackup(madrasahId = null) {
  const tables = db.tables.map((t) => t.name);
  const data = {};
  let totalRecords = 0;

  for (const name of tables) {
    const rows = await db[name].toArray();
    data[name] = rows;
    totalRecords += rows.length;
  }

  const databaseJson = JSON.stringify(data);
  const checksum = await sha256Hex(databaseJson);

  const manifest = {
    app: 'SIMKAMAD',
    app_version: '1.0',
    db_name: DB_NAME,
    db_version: DB_VERSION,
    madrasah_id: madrasahId,
    created_at: new Date().toISOString(),
    device_id: getDeviceId(),
    total_records: totalRecords,
    tables,
    checksum_sha256: checksum
  };

  return { manifest, data };
}

export async function restoreLocalBackup(backupPayload, { overwrite = false } = {}) {
  if (!backupPayload?.manifest || !backupPayload?.data) {
    throw new Error('Format file backup tidak valid (manifest atau data hilang).');
  }

  const { manifest, data } = backupPayload;
  const serialized = JSON.stringify(data);
  const computedHash = await sha256Hex(serialized);

  if (manifest.checksum_sha256 && computedHash !== manifest.checksum_sha256) {
    throw new Error('Integritas backup gagal (checksum SHA-256 tidak cocok).');
  }

  if (Number(manifest.db_version) > DB_VERSION) {
    throw new Error(`Versi skema backup (${manifest.db_version}) lebih baru dari aplikasi (${DB_VERSION}).`);
  }

  const validNames = new Set(db.tables.map((t) => t.name));
  const tablesToRestore = Object.keys(data).filter((name) => validNames.has(name));

  await db.transaction('rw', tablesToRestore.map((n) => db[n]), async () => {
    for (const name of tablesToRestore) {
      const rows = Array.isArray(data[name]) ? data[name] : [];
      if (overwrite) {
        await db[name].clear();
      }
      if (rows.length) {
        await db[name].bulkPut(rows);
      }
    }
  });

  return {
    restored_tables: tablesToRestore.length,
    manifest_created_at: manifest.created_at
  };
}

export async function pushBackupManifestToServer(manifest, { token = null, apiBase = '/api' } = {}) {
  if (!navigator.onLine) {
    return { skipped: true, reason: 'offline' };
  }

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Device-Id': manifest.device_id || getDeviceId()
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${apiBase}/backup`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      madrasah_id: manifest.madrasah_id,
      device_id: manifest.device_id || getDeviceId(),
      checksum_sha256: manifest.checksum_sha256,
      total_records: manifest.total_records
    })
  });

  if (!response.ok) {
    throw new Error(`Upload manifest backup gagal (HTTP ${response.status})`);
  }

  return response.json();
}
