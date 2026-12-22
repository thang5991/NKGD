import { getAllTrades, saveTrade } from '../db/tradeRepository';
import { getAllBlogPosts, saveBlogPost } from '../db/blogRepository';
import { getAllCustomPairs, saveCustomPair } from '../db/pairRepository';
import { getSettings, saveSettings } from '../db/settingsRepository';
import { dbGetAll, dbClear, STORES } from '../db/indexedDb';
import { ImageRecord } from '../types/trade';
import { BackupPayload } from '../types/database';
import { blobToDataUrl, dataUrlToBlob, getImageById, saveImage } from '../db/imageRepository';
import { getAllAccounts, saveAccount } from '../db/accountRepository';
import { getAllSetups, saveSetup } from '../db/playbookRepository';
import { getAllCashflows, saveCashflow } from '../db/cashflowRepository';
import { CashflowRecord } from '../types/cashflow';

export interface BackupPreview {
  tradesCount: number;
  blogCount: number;
  setupsCount: number;
  cashflowsCount: number;
  accountsCount: number;
  customPairsCount: number;
  imagesCount: number;
}

type BackupData = Record<string, unknown>;

const ARRAY_FIELDS = ['trades', 'blog', 'notes', 'setups', 'cashflows', 'accounts', 'customPairs', 'images'];

async function readBackupFile(file: File): Promise<BackupData> {
  const parsed: unknown = JSON.parse(await file.text());
  if (Array.isArray(parsed)) return { trades: parsed };
  if (!parsed || typeof parsed !== 'object') throw new Error('Định dạng file không hợp lệ');

  const data = parsed as BackupData;
  if (!ARRAY_FIELDS.some((field) => Object.prototype.hasOwnProperty.call(data, field)) && !data.settings) {
    throw new Error('File không chứa dữ liệu sao lưu hợp lệ');
  }
  for (const field of ARRAY_FIELDS) {
    if (data[field] !== undefined && !Array.isArray(data[field])) {
      throw new Error(`Dữ liệu ${field} trong file backup không hợp lệ`);
    }
  }
  if (data.settings !== undefined && (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings))) {
    throw new Error('Thiết lập trong file backup không hợp lệ');
  }
  return data;
}

export async function inspectBackup(file: File): Promise<BackupPreview> {
  const data = await readBackupFile(file);
  const count = (field: string) => Array.isArray(data[field]) ? (data[field] as unknown[]).length : 0;
  return {
    tradesCount: count('trades'),
    blogCount: count('blog') || count('notes'),
    setupsCount: count('setups'),
    cashflowsCount: count('cashflows'),
    accountsCount: count('accounts'),
    customPairsCount: count('customPairs'),
    imagesCount: count('images'),
  };
}

export async function exportBackup(): Promise<void> {
  const trades = await getAllTrades();
  const blog = await getAllBlogPosts();
  const customPairs = await getAllCustomPairs();
  const settings = await getSettings();
  const accounts = await getAllAccounts();
  const setups = await getAllSetups();
  const cashflows = await getAllCashflows();
  const rawImages = await dbGetAll<ImageRecord>(STORES.images);

  const imagesExport: BackupPayload['images'] = [];
  for (const img of rawImages) {
    let dataUrl = img.dataUrl || (img.blob ? await blobToDataUrl(img.blob) : '');
    if (!dataUrl && img.id) {
      const loaded = await getImageById(img.id);
      dataUrl = loaded?.dataUrl || '';
    }
    if (dataUrl) {
      imagesExport.push({
        id: img.id,
        ownerType: img.ownerType,
        ownerId: img.ownerId,
        name: img.name,
        mimeType: img.mimeType,
        dataUrl,
        createdAt: img.createdAt,
      });
    }
  }

  const payload: BackupPayload = {
    version: '2.3',
    exportedAt: new Date().toISOString(),
    trades,
    blog,
    customPairs,
    setups,
    cashflows,
    accounts,
    settings,
    images: imagesExport,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trading-journal-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackup(file: File): Promise<BackupPreview> {
  const data = await readBackupFile(file);

  // Clear existing stores before restoring
  await dbClear(STORES.trades);
  await dbClear(STORES.blog);
  await dbClear(STORES.images);
  await dbClear(STORES.customPairs);
  await dbClear(STORES.accounts);
  await dbClear(STORES.setups);
  await dbClear(STORES.cashflows);

  let tradesCount = 0;
  let blogCount = 0;
  let customPairsCount = 0;
  let accountsCount = 0;
  let imagesCount = 0;

  // Restore Trades (support array or BackupPayload format)
  const tradesList = Array.isArray(data.trades) ? data.trades : [];
  for (const trade of tradesList) {
    if (trade && trade.id) {
      await saveTrade(trade);
      tradesCount++;
    }
  }

  // Restore Blog
  const blogList = Array.isArray(data.blog) ? data.blog : Array.isArray(data.notes) ? data.notes : [];
  for (const post of blogList) {
    if (post && post.id) {
      await saveBlogPost(post);
      blogCount++;
    }
  }

  // Restore Custom Pairs
  if (Array.isArray(data.customPairs)) {
    for (const pair of data.customPairs) {
      if (pair && pair.symbol) {
        await saveCustomPair({
          id: pair.id || pair.symbol,
          symbol: pair.symbol,
          displayName: pair.displayName || pair.name || pair.symbol,
          assetType: pair.assetType || 'custom',
          pipSize: pair.pipSize || 0.0001,
          contractSize: pair.contractSize || 100000,
          createdAt: pair.createdAt || new Date().toISOString(),
        });
        customPairsCount++;
      }
    }
  }

  const accounts = Array.isArray(data.accounts) ? data.accounts : [];
  for (const account of accounts) {
    if (account?.id && account?.name) {
      await saveAccount(account);
      accountsCount++;
    }
  }

  let restoredSetups = 0;
  if (Array.isArray(data.setups)) {
    for (const setup of data.setups) {
      if (typeof setup?.id === 'string' && typeof setup?.name === 'string' && setup.name.trim()) {
        const now = new Date().toISOString();
        await saveSetup({
          id: setup.id,
          name: setup.name,
          description: setup.description || '',
          timeframes: setup.timeframes || '',
          checklist: Array.isArray(setup.checklist)
            ? setup.checklist.filter((item: unknown): item is string => typeof item === 'string')
            : [],
          createdAt: typeof setup.createdAt === 'string' ? setup.createdAt : now,
          updatedAt: typeof setup.updatedAt === 'string' ? setup.updatedAt : now,
        });
        restoredSetups++;
      }
    }
  }

  let cashflowsCount = 0;
  const cashflows = Array.isArray(data.cashflows) ? data.cashflows : [];
  for (const cashflow of cashflows) {
    if (
      typeof cashflow?.id === 'string' &&
      typeof cashflow?.accountId === 'string' &&
      (cashflow.type === 'deposit' || cashflow.type === 'withdrawal') &&
      Number.isFinite(cashflow.amount) &&
      typeof cashflow.date === 'string'
    ) {
      const now = new Date().toISOString();
      const record: CashflowRecord = {
        id: cashflow.id,
        accountId: cashflow.accountId,
        type: cashflow.type,
        amount: cashflow.amount,
        date: cashflow.date,
        note: typeof cashflow.note === 'string' ? cashflow.note : '',
        createdAt: typeof cashflow.createdAt === 'string' ? cashflow.createdAt : now,
      };
      await saveCashflow(record);
      cashflowsCount++;
    }
  }

  // Restore Settings
  if (data.settings) {
    await saveSettings(data.settings);
  }

  // Restore Images
  if (Array.isArray(data.images)) {
    for (const img of data.images) {
      if (img.dataUrl && img.id) {
        const blob = dataUrlToBlob(img.dataUrl);
        await saveImage({
          id: img.id,
          ownerType: img.ownerType || 'trade',
          ownerId: img.ownerId || '',
          name: img.name || 'image.jpg',
          mimeType: img.mimeType || blob.type || 'image/jpeg',
          blob,
          createdAt: img.createdAt || new Date().toISOString(),
        });
        imagesCount++;
      }
    }
  }

  return {
    tradesCount,
    blogCount,
    setupsCount: restoredSetups,
    cashflowsCount,
    accountsCount,
    customPairsCount,
    imagesCount,
  };
}

export async function clearAllDatabase(): Promise<void> {
  await dbClear(STORES.trades);
  await dbClear(STORES.blog);
  await dbClear(STORES.images);
  await dbClear(STORES.customPairs);
  await dbClear(STORES.accounts);
  await dbClear(STORES.setups);
  await dbClear(STORES.cashflows);
}
