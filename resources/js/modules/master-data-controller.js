import { saveMasterRecord, softDeleteMasterRecord } from './master-data';
import { findDuplicateField, findScheduleConflict } from './academic-validation';

export async function createOrUpdateEmployee(payload, excludeId = null) {
    if (payload.nip) {
        const dupNip = await findDuplicateField('employees', 'nip', payload.nip, excludeId);
        if (dupNip) {
            throw new Error(`NIP ${payload.nip} sudah terdaftar pada ${dupNip.name}.`);
        }
    }
    return saveMasterRecord('employees', { ...payload, id: excludeId ?? payload.id });
}

export async function createOrUpdateStudent(payload, excludeId = null) {
    if (payload.nis) {
        const dupNis = await findDuplicateField('siswas', 'nis', payload.nis, excludeId);
        if (dupNis) {
            throw new Error(`NIS ${payload.nis} sudah terdaftar pada ${dupNis.name}.`);
        }
    }
    return saveMasterRecord('siswas', { ...payload, id: excludeId ?? payload.id });
}

export async function createOrUpdateSchedule(payload, excludeId = null) {
    const conflict = await findScheduleConflict(payload, excludeId);
    if (conflict) {
        throw new Error(
            `Bentrok jadwal pada ${conflict.day} (${conflict.start_time}–${conflict.end_time}).`
        );
    }
    return saveMasterRecord('schedules', { ...payload, id: excludeId ?? payload.id });
}

export async function removeMasterRecord(storeName, id) {
    return softDeleteMasterRecord(storeName, id);
}
