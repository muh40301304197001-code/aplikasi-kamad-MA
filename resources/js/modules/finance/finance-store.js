import { db } from '../../db/database';
import { saveEntityLocal } from '../../services/local-repository';

export async function listFinancialTransactions(madrasahId) {
  return db.financial_transactions
    .where('madrasah_id')
    .equals(madrasahId)
    .toArray();
}

export async function calculateBalance(madrasahId) {
  const rows = await listFinancialTransactions(madrasahId);
  return rows.reduce((balance, tx) => {
    const amount = Number(tx.amount || 0);
    if (tx.type === 'income') return balance + amount;
    if (tx.type === 'expense') return balance - amount;
    return balance;
  }, 0);
}

// Append-only: koreksi dilakukan lewat transaksi baru (reversal/adjustment), bukan hapus/timpa.
export async function recordFinancialTransaction(data, madrasahId, userId = null) {
  const amount = Number(data.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Nominal transaksi harus lebih dari 0.');
  }
  if (!['income', 'expense'].includes(data.type)) {
    throw new Error('Tipe transaksi harus income atau expense.');
  }
  if (!data.transaction_number) {
    throw new Error('Nomor transaksi wajib diisi.');
  }

  return saveEntityLocal(
    'financial_transactions',
    'financial_transactions',
    {
      ...data,
      amount: amount.toFixed(2),
      is_correction: Boolean(data.is_correction),
      reference_transaction_id: data.reference_transaction_id || null
    },
    madrasahId,
    userId
  );
}
