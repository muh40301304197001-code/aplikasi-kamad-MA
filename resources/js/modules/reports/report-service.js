import { db } from '../../db/database';

export function toCsv(rows = []) {
  if (!rows.length) return '';
  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set())
  );

  const escape = (val) => {
    const str = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  return [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(','))
  ].join('\n');
}

export async function buildSummaryReport(madrasahId) {
  const [employees, students, letters, finance, assets, programs, supervisions, documents] =
    await Promise.all([
      db.employees.where('madrasah_id').equals(madrasahId).filter((r) => !r.deleted_at).count(),
      db.siswas.where('madrasah_id').equals(madrasahId).filter((r) => !r.deleted_at).count(),
      db.incoming_letters.where('madrasah_id').equals(madrasahId).count(),
      db.financial_transactions.where('madrasah_id').equals(madrasahId).toArray(),
      db.assets ? db.assets.where('madrasah_id').equals(madrasahId).filter((r) => !r.deleted_at).count() : 0,
      db.work_programs.where('madrasah_id').equals(madrasahId).count(),
      db.supervisions ? db.supervisions.where('madrasah_id').equals(madrasahId).filter((r) => !r.deleted_at).count() : 0,
      db.documents.where('madrasah_id').equals(madrasahId).count()
    ]);

  const totals = finance.reduce(
    (acc, tx) => {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'income') acc.income += amt;
      if (tx.type === 'expense') acc.expense += amt;
      return acc;
    },
    { income: 0, expense: 0 }
  );

  return {
    generated_at: new Date().toISOString(),
    madrasah_id: madrasahId,
    counts: { employees, students, letters, assets, programs, supervisions, documents },
    finance: {
      income: Number(totals.income.toFixed(2)),
      expense: Number(totals.expense.toFixed(2)),
      balance: Number((totals.income - totals.expense).toFixed(2))
    }
  };
}
