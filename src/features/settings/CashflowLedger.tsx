import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus, Trash2 } from 'lucide-react';
import { CashflowRecord, CashflowType } from '../../types/cashflow';
import { deleteCashflow, getAllCashflows, saveCashflow } from '../../db/cashflowRepository';
import { useAccounts } from '../../hooks/useAccounts';
import { useTrades } from '../../hooks/useTrades';
import { useToast } from '../../hooks/useToast';
import { formatMoney } from '../../utils/formatters';

export const CashflowLedger: React.FC = () => {
  const { activeAccount } = useAccounts();
  const { stats } = useTrades();
  const { showToast } = useToast();

  const [records, setRecords] = useState<CashflowRecord[]>([]);
  const [type, setType] = useState<CashflowType>('deposit');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const list = await getAllCashflows();
    setRecords(list);
  }, []);

  useEffect(() => {
    void load();
    const handleDataRestored = () => void load();
    window.addEventListener('nkgd:data-restored', handleDataRestored);
    return () => window.removeEventListener('nkgd:data-restored', handleDataRestored);
  }, [load]);

  const accountRecords = useMemo(
    () => records.filter((r) => r.accountId === activeAccount?.id),
    [records, activeAccount?.id]
  );

  const summary = useMemo(() => {
    const deposited = accountRecords.filter((r) => r.type === 'deposit').reduce((s, r) => s + r.amount, 0);
    const withdrawn = accountRecords.filter((r) => r.type === 'withdrawal').reduce((s, r) => s + r.amount, 0);
    const netCashflow = deposited - withdrawn;
    const baseBalance = activeAccount?.balance || 0;
    const currentEquity = baseBalance + netCashflow + stats.totalPnl;
    return { deposited, withdrawn, netCashflow, currentEquity };
  }, [accountRecords, activeAccount?.balance, stats.totalPnl]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAccount) return;
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      showToast('Số tiền nạp/rút phải lớn hơn 0', 'warn');
      return;
    }
    try {
      setSaving(true);
      await saveCashflow({
        id: `cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        accountId: activeAccount.id,
        type,
        amount: numAmount,
        date,
        note: note.trim(),
        createdAt: new Date().toISOString(),
      });
      setAmount('');
      setNote('');
      await load();
      showToast(type === 'deposit' ? 'Đã ghi nhận khoản Nạp tiền' : 'Đã ghi nhận khoản Rút tiền', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteCashflow(id);
    await load();
    showToast('Đã xóa giao dịch nạp/rút', 'info');
  };

  const currency = activeAccount?.currency || 'USD';

  return (
    <div className="bg-surface border border-line rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-accent-soft text-accent">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text">Sổ Nạp / Rút Vốn ({activeAccount?.name || 'Tài khoản'})</h3>
            <p className="text-xs text-muted mt-0.5">
              Tách biệt dòng tiền nạp/rút khỏi P&L giao dịch để theo dõi vốn thực tế chính xác.
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-bg-soft border border-line/60 rounded-lg p-3">
          <div className="text-[10px] text-muted uppercase font-semibold">Tổng Nạp</div>
          <div className="text-sm font-mono font-bold text-profit mt-1">{formatMoney(summary.deposited, false, currency)}</div>
        </div>
        <div className="bg-bg-soft border border-line/60 rounded-lg p-3">
          <div className="text-[10px] text-muted uppercase font-semibold">Tổng Rút</div>
          <div className="text-sm font-mono font-bold text-loss mt-1">{formatMoney(summary.withdrawn, false, currency)}</div>
        </div>
        <div className="bg-bg-soft border border-line/60 rounded-lg p-3">
          <div className="text-[10px] text-muted uppercase font-semibold">P&L Giao dịch</div>
          <div className={`text-sm font-mono font-bold mt-1 ${stats.totalPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
            {formatMoney(stats.totalPnl, true, currency)}
          </div>
        </div>
        <div className="bg-accent-soft/20 border border-accent/30 rounded-lg p-3">
          <div className="text-[10px] text-accent uppercase font-semibold">Vốn Thực tế Ước tính</div>
          <div className="text-sm font-mono font-bold text-text mt-1">{formatMoney(summary.currentEquity, false, currency)}</div>
        </div>
      </div>

      {/* Add Form */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end bg-bg-soft p-3 rounded-xl border border-line/60">
        <div>
          <label className="block text-[10px] font-semibold text-muted mb-1">Loại</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CashflowType)}
            className="w-full bg-surface border border-line rounded-lg px-2.5 py-2 text-xs text-text outline-none"
          >
            <option value="deposit">Nạp tiền (+)</option>
            <option value="withdrawal">Rút tiền (-)</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-muted mb-1">Số tiền ({currency})</label>
          <input
            type="number"
            step="any"
            min="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="1000"
            className="w-full bg-surface border border-line rounded-lg px-2.5 py-2 text-xs text-text font-mono outline-none"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-muted mb-1">Ngày</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-surface border border-line rounded-lg px-2.5 py-2 text-xs text-text outline-none"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-muted mb-1">Ghi chú</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Rút lãi tháng 12"
            className="w-full bg-surface border border-line rounded-lg px-2.5 py-2 text-xs text-text outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center justify-center gap-1.5 bg-accent hover:bg-accent-hover text-bg font-bold py-2 px-3 rounded-lg text-xs disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ghi nhận</span>
        </button>
      </form>

      {/* History List */}
      {accountRecords.length > 0 && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {accountRecords.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-bg-soft border border-line/50 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                {item.type === 'deposit' ? (
                  <ArrowDownLeft className="w-4 h-4 text-profit shrink-0" />
                ) : (
                  <ArrowUpRight className="w-4 h-4 text-loss shrink-0" />
                )}
                <div className="min-w-0">
                  <span className="font-semibold text-text">{item.type === 'deposit' ? 'Nạp vốn' : 'Rút vốn'}</span>
                  <span className="text-muted ml-2 font-mono text-[11px]">{item.date}</span>
                  {item.note && <span className="text-muted ml-2 truncate">· {item.note}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`font-mono font-bold ${item.type === 'deposit' ? 'text-profit' : 'text-loss'}`}>
                  {item.type === 'deposit' ? '+' : '-'}{formatMoney(item.amount, false, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  className="p-1 text-muted hover:text-loss rounded"
                  title="Xóa"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
