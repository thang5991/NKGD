import React, { useState, useRef, useEffect, useCallback } from 'react';
import { exportBackup, importBackup, inspectBackup, clearAllDatabase, BackupPreview } from '../../utils/exportImport';
import { DailyBackup, createRecoveryPoint, getDailyBackups, restoreDailyBackup } from '../../db/backupRepository';
import { seedDemoData } from '../../utils/demoData';
import { useToast } from '../../hooks/useToast';
import { BrokerParseResult, BrokerPlatform, importBrokerTrades, parseBrokerStatement } from '../../utils/brokerImport';
import { Modal } from '../../components/common/Modal';
import { formatDateTime, formatMoney } from '../../utils/formatters';
import { AccountManager } from './AccountManager';
import { PlaybookManager } from './PlaybookManager';
import { CashflowLedger } from './CashflowLedger';
import { useAccounts } from '../../hooks/useAccounts';
import { usePlaybook } from '../../hooks/usePlaybook';
import {
  Download,
  Upload,
  Sparkles,
  Trash2,
  FolderTree,
  HardDrive,
  ShieldCheck,
  FileCode,
  Image as ImageIcon,
  CandlestickChart,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  RotateCcw,
  Clock3,
} from 'lucide-react';

interface SettingsPageProps {
  onRefreshAll: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onRefreshAll }) => {
  const { showToast } = useToast();
  const { activeAccount } = useAccounts();
  const { refreshSetups } = usePlaybook();
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mt5InputRef = useRef<HTMLInputElement>(null);
  const cTraderInputRef = useRef<HTMLInputElement>(null);
  const [brokerPreview, setBrokerPreview] = useState<BrokerParseResult | null>(null);
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupPreview, setBackupPreview] = useState<BackupPreview | null>(null);
  const [dailyBackups, setDailyBackups] = useState<DailyBackup[]>([]);
  const [backupListLoading, setBackupListLoading] = useState(true);
  const [backupListError, setBackupListError] = useState('');
  const [restoringSnapshot, setRestoringSnapshot] = useState<string | null>(null);

  const loadDailyBackups = useCallback(async () => {
    setBackupListLoading(true);
    setBackupListError('');
    try {
      setDailyBackups(await getDailyBackups());
    } catch (err) {
      console.error('Failed to load daily backups:', err);
      setBackupListError('Không thể tải danh sách backup tự động');
    } finally {
      setBackupListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDailyBackups();
  }, [loadDailyBackups]);

  const handleExport = async () => {
    try {
      setBusy(true);
      await exportBackup();
      showToast('Đã xuất file sao lưu JSON thành công!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Không thể xuất file sao lưu', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setBusy(true);
      setBackupPreview(await inspectBackup(file));
      setBackupFile(file);
    } catch (err) {
      console.error(err);
      showToast(err instanceof Error ? err.message : 'File backup không hợp lệ', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!backupFile) return;
    try {
      setBusy(true);
      await createRecoveryPoint();
      const result = await importBackup(backupFile);
      await onRefreshAll();
      await refreshSetups();
      window.dispatchEvent(new Event('nkgd:data-restored'));
      await loadDailyBackups();
      setBackupPreview(null);
      setBackupFile(null);
      showToast(
        `Đã khôi phục ${result.tradesCount} lệnh, ${result.blogCount} bài viết, ${result.setupsCount} Setup và ${result.cashflowsCount} dòng tiền.`,
        'success'
      );
    } catch (err) {
      console.error(err);
      showToast(err instanceof Error ? err.message : 'Không thể khôi phục file backup', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreSnapshot = async (backup: DailyBackup) => {
    if (!backup.valid || restoringSnapshot) return;
    const imageMessage = backup.includesImageFiles
      ? ' File này có kèm ảnh.'
      : ' Backup cũ không có file ảnh; ảnh hiện tại sẽ được giữ nguyên.';
    if (!confirm(`Khôi phục bản sao lưu ${backup.name}? Dữ liệu hiện tại sẽ bị thay thế.${imageMessage}`)) return;

    try {
      setBusy(true);
      setRestoringSnapshot(backup.name);
      const result = await restoreDailyBackup(backup.name);
      await onRefreshAll();
      await refreshSetups();
      window.dispatchEvent(new Event('nkgd:data-restored'));
      showToast(
        `Đã khôi phục ${result.counts.trades} lệnh, ${result.counts.blog} bài viết, ${result.counts.setups} Setup và ${result.counts.cashflows} dòng tiền.`,
        'success'
      );
      await loadDailyBackups();
    } catch (err) {
      console.error('Failed to restore daily backup:', err);
      showToast(err instanceof Error ? err.message : 'Không thể khôi phục bản sao lưu', 'error');
    } finally {
      setBusy(false);
      setRestoringSnapshot(null);
    }
  };

  const handleSeedDemo = async () => {
    if (!confirm('Tạo dữ liệu giao dịch và blog mẫu vào thư mục data/?')) return;

    try {
      setBusy(true);
      const res = await seedDemoData(activeAccount?.id);
      await onRefreshAll();
      showToast(`Đã tạo mẫu ${res.trades} giao dịch và ${res.blog} bài viết blog vào local data!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Không thể tạo dữ liệu mẫu', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleClearAll = async () => {
    const promptText = prompt(
      'CẢNH BÁO: Toàn bộ giao dịch, bài viết blog, Playbook/Setup, dòng tiền và file ảnh trong thư mục data/ sẽ bị xóa vĩnh viễn!\n\nNhập chữ "XOA" để xác nhận:'
    );

    if (promptText === 'XOA' || promptText === 'xoa') {
      try {
        setBusy(true);
        await createRecoveryPoint();
        await clearAllDatabase();
        await refreshSetups();
        await onRefreshAll();
        window.dispatchEvent(new Event('nkgd:data-restored'));
        await loadDailyBackups();
        showToast('Đã xóa toàn bộ dữ liệu trong thư mục data/ thành công', 'info');
      } catch (err) {
        console.error(err);
        showToast('Có lỗi xảy ra khi xóa dữ liệu', 'error');
      } finally {
        setBusy(false);
      }
    } else if (promptText !== null) {
      showToast('Mã xác nhận không đúng. Đã hủy thao tác.', 'warn');
    }
  };

  const handleBrokerFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
    platform: BrokerPlatform
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setBusy(true);
      const preview = await parseBrokerStatement(file, platform);
      setBrokerPreview(preview);
    } catch (error) {
      console.error(error);
      showToast(
        error instanceof Error ? error.message : 'Không thể đọc file lịch sử giao dịch',
        'error'
      );
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  };

  const confirmBrokerImport = async () => {
    if (!brokerPreview) return;
    try {
      setBusy(true);
      const result = await importBrokerTrades(brokerPreview, activeAccount?.id, activeAccount?.currency);
      await onRefreshAll();
      setBrokerPreview(null);
      showToast(
        `Đã nhập ${result.imported} giao dịch · Bỏ qua ${result.duplicates} trùng lặp${
          result.failed ? ` · ${result.failed} lỗi` : ''
        }`,
        result.failed > 0 ? 'warn' : 'success'
      );
    } catch (error) {
      console.error(error);
      showToast('Không thể nhập lịch sử giao dịch', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <AccountManager />
      <CashflowLedger />
      <PlaybookManager />
      {/* Storage Architecture Info */}
      <div className="bg-surface border border-line rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-accent-soft text-accent">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-text tracking-tight">Lưu trữ Dữ liệu Ổ cứng Cá nhân (Local Disk Storage)</h3>
            <p className="text-xs text-muted">Toàn bộ dữ liệu được lưu thành các file JSON và file hình ảnh trực tiếp trong thư mục dự án</p>
          </div>
        </div>

        {/* Highlight Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-lg bg-bg-soft border border-line/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-text mb-1">
              <ShieldCheck className="w-4 h-4 text-profit" />
              <span>Không phụ thuộc Trình duyệt</span>
            </div>
            <p className="text-[11px] text-muted leading-relaxed">
              Dữ liệu không lưu vào cache/IndexedDB của trình duyệt. Xóa lịch sử duyệt web hoặc đổi trình duyệt không làm mất dữ liệu.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-bg-soft border border-line/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-text mb-1">
              <FolderTree className="w-4 h-4 text-accent" />
              <span>Quản lý Tệp Trực quan</span>
            </div>
            <p className="text-[11px] text-muted leading-relaxed">
              Bạn có thể mở và chỉnh sửa trực tiếp các file <code className="text-accent font-mono">.json</code> bằng VS Code hoặc bất kỳ trình soạn thảo văn bản nào.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-bg-soft border border-line/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-text mb-1">
              <ImageIcon className="w-4 h-4 text-accent" />
              <span>Thư mục Ảnh Riêng biệt</span>
            </div>
            <p className="text-[11px] text-muted leading-relaxed">
              Ảnh biểu đồ được nén tối ưu và lưu thành các file ảnh thực tế tại thư mục <code className="text-accent font-mono">data/uploads/</code>.
            </p>
          </div>
        </div>

        {/* File Structure Map */}
        <div className="bg-bg-soft border border-line/80 rounded-lg p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-muted mb-2">
            <FileCode className="w-4 h-4 text-accent" />
            <span>Cấu trúc Thư mục Dữ liệu Local</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
            <div className="flex items-center gap-2 text-muted-2">
              <span className="text-accent">📁 data/trades.json</span>
              <span className="text-[11px] text-muted">→ Lịch sử & thông số giao dịch</span>
            </div>
            <div className="flex items-center gap-2 text-muted-2">
              <span className="text-accent">📁 data/blog.json</span>
              <span className="text-[11px] text-muted">→ Bài viết, chiến lược & nhật ký</span>
            </div>
            <div className="flex items-center gap-2 text-muted-2">
              <span className="text-accent">📁 data/customPairs.json</span>
              <span className="text-[11px] text-muted">→ Cặp tiền & tài sản tùy chỉnh</span>
            </div>
            <div className="flex items-center gap-2 text-muted-2">
              <span className="text-accent">📁 data/accounts.json</span>
              <span className="text-[11px] text-muted">→ Tài khoản giao dịch & cấu hình vốn</span>
            </div>
            <div className="flex items-center gap-2 text-muted-2">
              <span className="text-accent">📁 data/uploads/</span>
              <span className="text-[11px] text-muted">→ Các file ảnh chụp biểu đồ (.jpg)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Broker statement import */}
      <div className="bg-surface border border-line rounded-xl p-5 shadow-sm space-y-4">
        <div className="border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <CandlestickChart className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-bold text-text tracking-tight">Nhập Nhật ký từ Nền tảng Giao dịch</h3>
          </div>
          <p className="text-xs text-muted mt-1">
            Tự động lấy lệnh đã đóng, thời gian, symbol, side, giá, lot, SL/TP, phí và P&L. Dữ liệu hiện có không bị ghi đè.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => mt5InputRef.current?.click()}
            className="group flex items-center gap-3 rounded-xl border border-line bg-bg-soft p-4 text-left transition-colors hover:border-accent-border hover:bg-surface-2 disabled:opacity-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <span>
              <strong className="block text-sm text-text">Import MetaTrader 5</strong>
              <span className="mt-0.5 block text-[11px] text-muted">Báo cáo Account History định dạng HTML hoặc CSV</span>
            </span>
          </button>
          <input
            ref={mt5InputRef}
            type="file"
            accept=".html,.htm,.csv,.txt,text/html,text/csv"
            onChange={(event) => void handleBrokerFile(event, 'mt5')}
            className="hidden"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => cTraderInputRef.current?.click()}
            className="group flex items-center gap-3 rounded-xl border border-line bg-bg-soft p-4 text-left transition-colors hover:border-accent-border hover:bg-surface-2 disabled:opacity-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <CandlestickChart className="h-5 w-5" />
            </span>
            <span>
              <strong className="block text-sm text-text">Import cTrader</strong>
              <span className="mt-0.5 block text-[11px] text-muted">Statement hoặc History đã lưu dưới dạng CSV</span>
            </span>
          </button>
          <input
            ref={cTraderInputRef}
            type="file"
            accept=".csv,.txt,text/csv"
            onChange={(event) => void handleBrokerFile(event, 'ctrader')}
            className="hidden"
          />
        </div>

        <div className="rounded-lg border border-line/60 bg-surface-2/30 px-3.5 py-3 text-[11px] leading-relaxed text-muted">
          <strong className="text-text">Cách xuất file:</strong> MT5 → History → Report → HTML. cTrader → History → Statement → Save CSV.
          Chỉ các vị thế đã đóng mới được nhập; lệnh trùng ID sẽ tự động bỏ qua.
        </div>
      </div>

      {/* Backup and Restore Actions */}
      <div className="bg-surface border border-line rounded-xl p-5 shadow-sm space-y-4">
        <div className="border-b border-line pb-3">
          <h3 className="text-sm font-bold text-text tracking-tight">Sao lưu & Khôi phục Dữ liệu</h3>
          <p className="text-xs text-muted mt-0.5">
            Đóng gói giao dịch, bài viết, Setup, dòng tiền, tài khoản, cài đặt và hình ảnh vào một file JSON để lưu trữ hoặc chuyển thiết bị
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {/* Export button */}
          <button
            type="button"
            disabled={busy}
            onClick={handleExport}
            className="flex items-center gap-2 bg-accent hover:bg-accent-hover text-bg font-bold py-2.5 px-5 rounded-lg text-xs shadow-sm transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Xuất file Đóng gói JSON</span>
          </button>

          {/* Import button */}
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 bg-surface-2 hover:bg-surface-3 border border-line text-text font-bold py-2.5 px-5 rounded-lg text-xs transition-all disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-accent" />
            <span>Nhập file Đóng gói JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {/* Seed demo data */}
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedDemo}
            className="flex items-center gap-2 bg-surface-2 hover:bg-surface-3 border border-line text-text font-semibold py-2.5 px-4 rounded-lg text-xs transition-all disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-accent" />
            <span>Nạp Dữ liệu Mẫu (Demo)</span>
          </button>
        </div>

        <div className="rounded-xl border border-line bg-bg-soft/50 p-3.5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-accent" />
              <div>
                <h4 className="text-xs font-bold text-text">Backup tự động trên máy</h4>
                <p className="text-[10px] text-muted">Giữ 7 backup hằng ngày và 3 điểm khôi phục; bản mới kèm file ảnh.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadDailyBackups()}
              disabled={backupListLoading || busy}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[10px] font-semibold text-muted hover:text-text disabled:opacity-50"
            >
              <RotateCcw className={`h-3 w-3 ${backupListLoading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
          </div>

          {backupListError && (
            <p className="rounded-lg border border-loss/20 bg-loss-soft px-3 py-2 text-[11px] text-loss">
              {backupListError}
            </p>
          )}
          {!backupListError && backupListLoading && (
            <p className="py-3 text-center text-[11px] text-muted">Đang tải danh sách backup...</p>
          )}
          {!backupListLoading && !backupListError && dailyBackups.length === 0 && (
            <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[11px] text-muted">
              Chưa có backup tự động. Bản đầu tiên được tạo khi dữ liệu được cập nhật.
            </p>
          )}
          {!backupListLoading && !backupListError && dailyBackups.length > 0 && (
            <div className="space-y-2">
              {dailyBackups.map((backup) => (
                <div
                  key={backup.name}
                  className="flex flex-col gap-2 rounded-lg border border-line/70 bg-surface px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <strong className="text-xs text-text">{backup.name.replace(/^snapshot-/, '').replace(/\.json$/, '')}</strong>
                      <span className="text-[10px] text-muted">{formatDateTime(backup.updatedAt)}</span>
                      <span className="text-[10px] text-muted-2">{(backup.size / 1024).toFixed(0)} KB JSON</span>
                    </div>
                    {backup.counts ? (
                      <p className="mt-1 text-[10px] text-muted">
                        {backup.counts.trades} lệnh · {backup.counts.blog} bài · {backup.counts.setups} setup · {backup.counts.cashflows} dòng tiền · {backup.counts.images} ảnh
                        <span className={backup.includesImageFiles ? 'text-profit' : 'text-amber'}>
                          {backup.includesImageFiles ? ' · Có file ảnh' : ' · Không có file ảnh'}
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-[10px] text-loss">File backup bị lỗi hoặc không đọc được.</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busy || !backup.valid}
                    onClick={() => void handleRestoreSnapshot(backup)}
                    className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-accent-border bg-accent-soft/20 px-3 py-2 text-[10px] font-bold text-accent hover:bg-accent-soft/40 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RotateCcw className={`h-3.5 w-3.5 ${restoringSnapshot === backup.name ? 'animate-spin' : ''}`} />
                    {restoringSnapshot === backup.name ? 'Đang khôi phục...' : 'Khôi phục'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-loss-soft border border-loss/20 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-loss/20 pb-3">
          <div>
            <h3 className="text-sm font-bold text-loss tracking-tight">Vùng Nguy hiểm (Danger Zone)</h3>
            <p className="text-xs text-muted mt-0.5">Xóa sạch toàn bộ dữ liệu và file ảnh trong thư mục <code className="font-mono text-loss">data/</code></p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleClearAll}
            className="flex items-center gap-1.5 bg-loss-soft hover:bg-loss text-loss hover:text-bg border border-loss/30 font-bold py-2 px-4 rounded-lg text-xs transition-all disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa Toàn bộ Dữ liệu</span>
          </button>
        </div>

        <p className="text-[11px] text-muted-2 leading-relaxed">
          Lưu ý: Thao tác này sẽ làm rỗng các file JSON và xóa toàn bộ file ảnh trong thư mục <code className="font-mono text-text">data/uploads/</code>. Hãy chắc chắn đã xuất file sao lưu trước khi thực hiện.
        </p>
      </div>

      <Modal
        isOpen={!!backupPreview}
        onClose={() => {
          if (!busy) {
            setBackupPreview(null);
            setBackupFile(null);
          }
        }}
        title="Xem trước bản sao lưu JSON"
        subtitle={backupFile?.name}
        maxWidth="2xl"
      >
        {backupPreview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['Giao dịch', backupPreview.tradesCount],
                ['Bài viết', backupPreview.blogCount],
                ['Setup', backupPreview.setupsCount],
                ['Nạp/rút', backupPreview.cashflowsCount],
                ['Tài khoản', backupPreview.accountsCount],
                ['Symbol tùy chỉnh', backupPreview.customPairsCount],
                ['Ảnh', backupPreview.imagesCount],
              ].map(([label, count]) => (
                <div key={label} className="rounded-lg border border-line bg-bg-soft p-3">
                  <span className="block text-[10px] uppercase font-bold text-muted">{label}</span>
                  <strong className="mt-1 block font-mono text-lg text-accent">{count}</strong>
                </div>
              ))}
            </div>
            <p className="rounded-lg border border-amber/25 bg-amber/10 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
              Khôi phục sẽ thay thế dữ liệu hiện tại bằng nội dung trong file. Hãy xác nhận đúng file trước khi tiếp tục.
            </p>
            <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setBackupPreview(null);
                  setBackupFile(null);
                }}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-muted hover:bg-surface-2 hover:text-text disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={busy || !backupFile}
                onClick={() => void handleConfirmImport()}
                className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs font-bold text-bg hover:bg-accent-hover disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                {busy ? 'Đang khôi phục...' : 'Khôi phục và ghi đè'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!brokerPreview}
        onClose={() => !busy && setBrokerPreview(null)}
        title={`Xem trước Import ${brokerPreview?.platform === 'mt5' ? 'MetaTrader 5' : 'cTrader'}`}
        subtitle={brokerPreview?.fileName}
        maxWidth="4xl"
      >
        {brokerPreview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-line bg-bg-soft p-3">
                <span className="block text-[10px] uppercase font-bold text-muted">Lệnh hợp lệ</span>
                <strong className="mt-1 block font-mono text-lg text-accent">{brokerPreview.trades.length}</strong>
              </div>
              <div className="rounded-lg border border-line bg-bg-soft p-3">
                <span className="block text-[10px] uppercase font-bold text-muted">Dòng bỏ qua</span>
                <strong className="mt-1 block font-mono text-lg text-text">{brokerPreview.skippedRows}</strong>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-lg border border-line bg-bg-soft p-3">
                <span className="block text-[10px] uppercase font-bold text-muted">P&L từ Broker</span>
                <strong className="mt-1 block font-mono text-lg text-text">
                  {formatMoney(brokerPreview.trades.reduce((sum, trade) => sum + trade.pnl, 0), true, activeAccount?.currency)}
                </strong>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-line">
              <div className="max-h-80 overflow-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="sticky top-0 bg-surface-2 text-[10px] uppercase text-muted">
                    <tr>
                      <th className="px-3 py-2.5">Thời gian</th>
                      <th className="px-3 py-2.5">Symbol</th>
                      <th className="px-3 py-2.5">Side</th>
                      <th className="px-3 py-2.5 text-right">Lot</th>
                      <th className="px-3 py-2.5 text-right">Entry</th>
                      <th className="px-3 py-2.5 text-right">Exit</th>
                      <th className="px-3 py-2.5 text-right">P&L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {brokerPreview.trades.map((trade, index) => (
                      <tr key={`${trade.externalId}-${index}`} className="bg-bg-soft/40">
                        <td className="px-3 py-2.5 font-mono text-[11px] text-muted">{formatDateTime(trade.openTime)}</td>
                        <td className="px-3 py-2.5 font-bold text-text">{trade.symbol}</td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex items-center gap-1 font-semibold ${trade.side === 'Long' ? 'text-profit' : 'text-loss'}`}>
                            {trade.side === 'Long' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {trade.side}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-text">{trade.lot}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-muted">{trade.entry}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-muted">{trade.exit}</td>
                        <td className={`px-3 py-2.5 text-right font-mono font-bold ${trade.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                          {formatMoney(trade.pnl, true, activeAccount?.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => setBrokerPreview(null)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-muted hover:bg-surface-2 hover:text-text disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmBrokerImport()}
                className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs font-bold text-bg hover:bg-accent-hover disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                {busy ? 'Đang import...' : `Import ${brokerPreview.trades.length} giao dịch`}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
