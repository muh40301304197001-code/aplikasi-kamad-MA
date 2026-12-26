import { db } from '../db/database';
import { SYNC_STATUS, enqueueChange } from '../sync/sync-queue';

function makeId() {
    return globalThis.crypto?.randomUUID
        ? crypto.randomUUID()
        : `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function recordLetter(type, payload, deviceId = 'web-client') {
    const storeName = type === 'out' ? 'outgoing_letters' : 'incoming_letters';
    const table = db.table(storeName);
    const now = new Date().toISOString();
    const existing = payload.id ? await table.get(payload.id) : null;

    const record = {
        ...existing,
        ...payload,
        id: existing?.id ?? payload.id ?? makeId(),
        version: (existing?.version ?? 0) + 1,
        device_id: deviceId,
        sync_status: SYNC_STATUS?.PENDING ?? 'Menunggu',
        created_at: existing?.created_at ?? now,
        updated_at: now,
        deleted_at: null,
    };

    await table.put(record);
    if (typeof enqueueChange === 'function') {
        await enqueueChange({
            entity: storeName,
            entity_id: record.id,
            operation: existing ? 'update' : 'create',
            version: record.version,
            payload: record,
        });
    }
    return record;
}

export async function recordFinancialTransaction(payload, deviceId = 'web-client') {
    if (!payload.transaction_number) {
        throw new Error('Nomor transaksi wajib diisi.');
    }
    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Nominal transaksi harus lebih dari 0.');
    }

    const table = db.table('financial_transactions');
    const now = new Date().toISOString();
    const record = {
        id: payload.id ?? makeId(),
        madrasah_id: payload.madrasah_id,
        transaction_number: String(payload.transaction_number).trim(),
        transaction_date: payload.transaction_date ?? now.slice(0, 10),
        type: payload.type === 'expense' ? 'expense' : 'income',
        amount: amount.toFixed(2),
        description: payload.description ?? '',
        version: 1,
        device_id: deviceId,
        sync_status: SYNC_STATUS?.PENDING ?? 'Menunggu',
        created_at: now,
        updated_at: now,
        deleted_at: null,
    };

    await table.put(record);
    if (typeof enqueueChange === 'function') {
        await enqueueChange({
            entity: 'financial_transactions',
            entity_id: record.id,
            operation: 'create',
            version: record.version,
            payload: record,
        });
    }
    return record;
}

export async function recordAttendance(payload, deviceId = 'web-client') {
    const table = db.table('attendances');
    const now = new Date().toISOString();
    const record = {
        id: payload.id ?? makeId(),
        session_id: payload.session_id,
        person_type: payload.person_type,
        person_id: payload.person_id,
        status: payload.status ?? 'hadir',
        check_in: payload.check_in ?? null,
        check_out: payload.check_out ?? null,
        version: (payload.version ?? 0) + 1,
        device_id: deviceId,
        sync_status: SYNC_STATUS?.PENDING ?? 'Menunggu',
        created_at: payload.created_at ?? now,
        updated_at: now,
        deleted_at: null,
    };

    await table.put(record);
    if (typeof enqueueChange === 'function') {
        await enqueueChange({
            entity: 'attendances',
            entity_id: record.id,
            operation: 'upsert',
            version: record.version,
            payload: record,
        });
    }
    return record;
}
