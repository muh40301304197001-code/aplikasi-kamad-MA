import { db } from '../db/database';

async function sha256Hex(text) {
    const encoded = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

export async function exportLocalBackup(meta = {}) {
    const stores = db.tables.map((t) => t.name);
    const snapshot = {};
    let totalRecords = 0;

    for (const name of stores) {
        const rows = await db.table(name).toArray();
        snapshot[name] = rows;
        totalRecords += rows.length;
    }

    const databaseJson = JSON.stringify(snapshot, null, 2);
    const checksum = await sha256Hex(databaseJson);

    const manifest = {
        app: 'SIMKAMAD',
        schema_version: db.verno,
        madrasah_id: meta.madrasahId ?? null,
        device_id: meta.deviceId ?? 'web-client',
        exported_at: new Date().toISOString(),
        stores,
        total_records: totalRecords,
        integrity_sha256: checksum,
    };

    return {
        filename: `SIMKAMAD_BACKUP_${new Date().toISOString().slice(0, 10)}.json`,
        manifest,
        databaseJson,
        checksum,
    };
}

export async function verifyAndRestoreBackup(bundle) {
    if (!bundle?.manifest || !bundle?.databaseJson || !bundle?.checksum) {
        throw new Error('Format file backup tidak lengkap.');
    }

    const computed = await sha256Hex(bundle.databaseJson);
    if (computed !== bundle.checksum) {
        throw new Error('Integritas SHA-256 gagal: file backup rusak atau berubah.');
    }

    const parsed = JSON.parse(bundle.databaseJson);
    const availableStores = new Set(db.tables.map((t) => t.name));

    await db.transaction('rw', db.tables, async () => {
        for (const [storeName, rows] of Object.entries(parsed)) {
            if (!availableStores.has(storeName) || !Array.isArray(rows)) continue;
            const table = db.table(storeName);
            await table.clear();
            if (rows.length) {
                await table.bulkPut(rows);
            }
        }
    });

    return {
        restored_at: new Date().toISOString(),
        schema_version: bundle.manifest.schema_version,
        checksum: computed,
    };
}
