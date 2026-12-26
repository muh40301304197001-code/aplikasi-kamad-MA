import { db } from '../db/database';
import { SYNC_STATUS, getPendingQueue } from './sync-queue';

function makeBatchId() {
    return globalThis.crypto?.randomUUID
        ? crypto.randomUUID()
        : `batch-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function pushPendingChanges({
    deviceId = 'web-client',
    endpoint = '/api/sync/push',
    headers = {},
} = {}) {
    if (!navigator.onLine) {
        return { ok: false, reason: 'offline', pushed: 0 };
    }

    const queue = typeof getPendingQueue === 'function' ? await getPendingQueue() : [];
    if (!queue.length) {
        return { ok: true, pushed: 0, conflicts: [] };
    }

    const batchId = makeBatchId();
    const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': batchId,
            ...headers,
        },
        body: JSON.stringify({
            device_id: deviceId,
            batch_id: batchId,
            changes: queue,
        }),
    });

    if (!res.ok) {
        throw new Error(`Push sinkronisasi gagal (HTTP ${res.status}).`);
    }

    const result = await res.json();
    const queueTable = db.table('sync_queue');
    const conflictsTable = db.table('sync_conflicts');

    const acceptedIds = new Set(result.accepted_ids ?? []);
    for (const id of acceptedIds) {
        await queueTable.update(id, {
            sync_status: SYNC_STATUS?.SYNCED ?? 'Tersinkron',
            synced_at: new Date().toISOString(),
        });
    }

    const conflicts = Array.isArray(result.conflicts) ? result.conflicts : [];
    for (const conflict of conflicts) {
        await conflictsTable.put({
            id: conflict.id ?? makeBatchId(),
            entity_type: conflict.entity,
            entity_id: conflict.entity_id,
            local_version: conflict.local_version,
            server_version: conflict.server_version,
            local_payload: conflict.local_payload ?? null,
            server_payload: conflict.server_payload ?? null,
            status: 'pending',
            detected_at: new Date().toISOString(),
        });
        if (conflict.queue_id) {
            await queueTable.update(conflict.queue_id, {
                sync_status: SYNC_STATUS?.CONFLICT ?? 'Konflik',
            });
        }
    }

    return {
        ok: true,
        batch_id: batchId,
        pushed: acceptedIds.size,
        conflicts,
        server_cursor: result.server_cursor ?? null,
    };
}

export async function pullServerChanges({
    cursor = null,
    endpoint = '/api/sync/pull',
    headers = {},
} = {}) {
    if (!navigator.onLine) {
        return { ok: false, reason: 'offline', applied: 0 };
    }

    const url = new URL(endpoint, window.location.origin);
    if (cursor) url.searchParams.set('cursor', cursor);

    const res = await fetch(url.toString(), {
        headers: { Accept: 'application/json', ...headers },
    });
    if (!res.ok) {
        throw new Error(`Pull sinkronisasi gagal (HTTP ${res.status}).`);
    }

    const data = await res.json();
    const changes = Array.isArray(data.changes) ? data.changes : [];
    const availableStores = new Set(db.tables.map((t) => t.name));
    let applied = 0;

    for (const item of changes) {
        if (!availableStores.has(item.entity) || !item.record) continue;
        const table = db.table(item.entity);
        const existing = await table.get(item.record.id);

        if (existing && (existing.version ?? 0) > (item.record.version ?? 0)) {
            await db.table('sync_conflicts').put({
                id: makeBatchId(),
                entity_type: item.entity,
                entity_id: item.record.id,
                local_version: existing.version,
                server_version: item.record.version,
                local_payload: existing,
                server_payload: item.record,
                status: 'pending',
                detected_at: new Date().toISOString(),
            });
            continue;
        }

        await table.put({
            ...item.record,
            sync_status: SYNC_STATUS?.SYNCED ?? 'Tersinkron',
        });
        applied += 1;
    }

    return {
        ok: true,
        applied,
        server_cursor: data.server_cursor ?? cursor,
    };
}
