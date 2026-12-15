export type CashflowType = 'deposit' | 'withdrawal';

export interface CashflowRecord {
  id: string;
  accountId: string;
  type: CashflowType;
  amount: number;
  date: string;
  note: string;
  createdAt: string;
}
