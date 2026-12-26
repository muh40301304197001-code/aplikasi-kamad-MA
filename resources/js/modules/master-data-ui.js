import { db } from '../db/database';
import {
    createOrUpdateEmployee,
    createOrUpdateStudent,
    createOrUpdateSchedule,
    removeMasterRecord,
} from './master-data-controller';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export async function listActiveRecords(storeName, query = '') {
    const q = query.trim().toLowerCase();
    const rows = await db.table(storeName).toArray();
    return rows
        .filter((r) => !r.deleted_at)
        .filter((r) => {
            if (!q) return true;
            return JSON.stringify(r).toLowerCase().includes(q);
        });
}

export function renderRecordsList(container, rows, columns, onEdit, onDelete) {
    if (!container) return;
    if (!rows.length) {
        container.innerHTML =
            '<p class="text-sm text-slate-500 py-4">Belum ada data tersimpan di perangkat ini.</p>';
        return;
    }

    const cards = rows
        .map((row) => {
            const fields = columns
                .map(
                    (col) =>
                        `<div class="text-xs"><span class="text-slate-500">${escapeHtml(col.label)}:</span> <span class="font-medium text-slate-800">${escapeHtml(row[col.key] ?? '-')}</span></div>`
                )
                .join('');
            return `
                <article class="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div class="flex items-start justify-between gap-2">
                        <div class="space-y-1">${fields}</div>
                        <span class="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">${escapeHtml(row.sync_status ?? 'Menunggu')}</span>
                    </div>
                    <div class="flex gap-2 pt-1">
                        <button type="button" data-action="edit" data-id="${escapeHtml(row.id)}" class="px-2.5 py-1 text-xs rounded border border-slate-300 text-slate-700">Edit</button>
                        <button type="button" data-action="delete" data-id="${escapeHtml(row.id)}" class="px-2.5 py-1 text-xs rounded border border-rose-200 text-rose-700">Hapus</button>
                    </div>
                </article>
            `;
        })
        .join('');

    container.innerHTML = `<div class="grid gap-2.5 sm:grid-cols-2">${cards}</div>`;

    container.querySelectorAll('button[data-action="edit"]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const row = rows.find((r) => r.id === btn.dataset.id);
            if (row && onEdit) onEdit(row);
        });
    });

    container.querySelectorAll('button[data-action="delete"]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (onDelete) await onDelete(btn.dataset.id);
        });
    });
}

export const handlers = {
    employees: { save: createOrUpdateEmployee, remove: (id) => removeMasterRecord('employees', id) },
    siswas: { save: createOrUpdateStudent, remove: (id) => removeMasterRecord('siswas', id) },
    schedules: { save: createOrUpdateSchedule, remove: (id) => removeMasterRecord('schedules', id) },
};
