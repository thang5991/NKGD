import { dbDelete, dbGetAll, dbPut, STORES } from './indexedDb';
import { CashflowRecord } from '../types/cashflow';

export async function getAllCashflows(): Promise<CashflowRecord[]> {
  const list = await dbGetAll<CashflowRecord>(STORES.cashflows);
  return list.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveCashflow(record: CashflowRecord): Promise<void> {
  await dbPut(STORES.cashflows, record);
}

export async function deleteCashflow(id: string): Promise<void> {
  await dbDelete(STORES.cashflows, id);
}
