export interface DailyBackupCounts {
  trades: number;
  blog: number;
  setups: number;
  cashflows: number;
  accounts: number;
  customPairs: number;
  images: number;
}

export interface DailyBackup {
  name: string;
  size: number;
  updatedAt: string;
  counts: DailyBackupCounts | null;
  includesImageFiles: boolean;
  valid: boolean;
}

export interface DailyBackupRestoreResult {
  success: boolean;
  counts: {
    trades: number;
    blog: number;
    setups: number;
    cashflows: number;
    accounts: number;
    customPairs: number;
    images: number;
  };
  includesImageFiles: boolean;
}

async function readResponse<T>(response: Response): Promise<T> {
  const result = await response.json() as { error?: string } & T;
  if (!response.ok) throw new Error(result.error || `API error: ${response.statusText}`);
  return result;
}

export async function getDailyBackups(): Promise<DailyBackup[]> {
  const response = await fetch('/api/backups');
  const backups = await readResponse<DailyBackup[]>(response);
  if (!Array.isArray(backups)) throw new Error('Dữ liệu danh sách backup không hợp lệ');
  return backups;
}

export async function restoreDailyBackup(name: string): Promise<DailyBackupRestoreResult> {
  const response = await fetch('/api/backups/restore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  return readResponse<DailyBackupRestoreResult>(response);
}

export async function createRecoveryPoint(): Promise<void> {
  const response = await fetch('/api/backups/snapshot', { method: 'POST' });
  await readResponse<{ success: boolean }>(response);
}
