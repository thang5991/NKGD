import React, { useMemo } from 'react';
import { Trade } from '../../types/trade';
import { groupPerformanceBySetup, groupPerformanceByEmotion, GroupedPerformance } from '../../utils/dashboardAnalytics';
import { formatMoney, formatR } from '../../utils/formatters';
import { useAccounts } from '../../hooks/useAccounts';
import { Compass, HeartPulse } from 'lucide-react';

interface SetupEmotionAnalyticsProps {
  trades: Trade[];
}

function PerformanceTable({
  rows,
  currency,
  emptyLabel,
}: {
  rows: GroupedPerformance[];
  currency?: string;
  emptyLabel: string;
}) {
  if (rows.length === 0) {
    return <p className="text-xs text-muted py-4 text-center">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div
          key={row.key}
          className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-bg-soft border border-line/50 text-xs"
        >
          <div className="min-w-0">
            <div className="font-semibold text-text truncate">{row.key}</div>
            <div className="text-[10px] text-muted mt-0.5">
              {row.trades} lệnh · WR {row.winRate}% · Avg {formatR(row.avgR)}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className={`font-mono font-bold ${row.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
              {formatMoney(row.pnl, true, currency)}
            </div>
            <div className="text-[10px] text-muted">
              {row.wins}W / {row.losses}L / {row.be}BE
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export const SetupEmotionAnalytics: React.FC<SetupEmotionAnalyticsProps> = ({ trades }) => {
  const { activeAccount } = useAccounts();
  const currency = activeAccount?.currency;

  const setupStats = useMemo(() => groupPerformanceBySetup(trades), [trades]);
  const emotionStats = useMemo(() => groupPerformanceByEmotion(trades), [trades]);

  if (trades.length === 0) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Setup Performance */}
      <div className="bg-surface border border-line rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 border-b border-line pb-2.5 mb-3">
          <Compass className="w-4 h-4 text-accent" />
          <div>
            <h3 className="text-sm font-semibold text-text tracking-tight">Hiệu suất theo Setup / Chiến lược</h3>
            <p className="text-[11px] text-muted">Xếp hạng mô hình giao dịch theo P&L và Win Rate</p>
          </div>
        </div>
        <PerformanceTable
          rows={setupStats}
          currency={currency}
          emptyLabel="Chưa có dữ liệu Setup."
        />
      </div>

      {/* Emotion Impact */}
      <div className="bg-surface border border-line rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 border-b border-line pb-2.5 mb-3">
          <HeartPulse className="w-4 h-4 text-accent" />
          <div>
            <h3 className="text-sm font-semibold text-text tracking-tight">Tác động của Tâm lý (Emotion)</h3>
            <p className="text-[11px] text-muted">So sánh kết quả giao dịch theo trạng thái cảm xúc</p>
          </div>
        </div>
        <PerformanceTable
          rows={emotionStats}
          currency={currency}
          emptyLabel="Chưa có dữ liệu cảm xúc."
        />
      </div>
    </div>
  );
};
