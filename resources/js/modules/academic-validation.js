import { db } from '../db/database';

function toMinutes(hhmm) {
    const [h = 0, m = 0] = String(hhmm || '').split(':').map(Number);
    return h * 60 + m;
}

export function isTimeOverlap(startA, endA, startB, endB) {
    const a1 = toMinutes(startA);
    const a2 = toMinutes(endA);
    const b1 = toMinutes(startB);
    const b2 = toMinutes(endB);
    return a1 < b2 && b1 < a2;
}

export async function findDuplicateField(storeName, field, value, excludeId = null) {
    if (!value) return null;
    const normalized = String(value).trim().toLowerCase();
    const rows = await db.table(storeName).toArray();
    return rows.find((r) => {
        if (r.deleted_at) return false;
        if (excludeId && r.id === excludeId) return false;
        return String(r[field] ?? '').trim().toLowerCase() === normalized;
    }) ?? null;
}

export async function findScheduleConflict(candidate, excludeId = null) {
    const rows = await db.table('schedules').toArray();
    return rows.find((r) => {
        if (r.deleted_at) return false;
        if (excludeId && r.id === excludeId) return false;
        if (r.day !== candidate.day) return false;

        const sameTime = isTimeOverlap(
            candidate.start_time,
            candidate.end_time,
            r.start_time,
            r.end_time
        );
        if (!sameTime) return false;

        const sameAssignment =
            candidate.teaching_assignment_id &&
            r.teaching_assignment_id === candidate.teaching_assignment_id;
        const sameClassroom =
            candidate.classroom_id && r.classroom_id === candidate.classroom_id;

        return sameAssignment || sameClassroom;
    }) ?? null;
}
