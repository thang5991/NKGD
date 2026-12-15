import React, { useMemo } from 'react';
import { Trade } from '../../types/trade';
import { useAccounts } from '../../hooks/useAccounts';
import { computeDrawdownAndStreaks } from '../../utils/dashboardAnalytics';
import { formatMoney } from '../../utils/formatters';
import { Award, ShieldAlert, TrendingUp } from 'lucide-react';

interface PropChallengeTrackerProps {
  trades: Trade[];
}

export const PropChallengeTracker: React.FC<PropChallengeTrackerProps> = ({ trades }) => {
  const { activeAccount } = useAccounts();

  const metrics = useMemo(() => {
    if (!activeAccount || activeAccount.type !== 'prop') return null;

    const rules = activeAccount.propRules || {
      profitTargetPercent: 8,
      maxDailyLossPercent: 5,
      maxTotalDrawdownPercent: 10,
    };
    const balance = activeAccount.balance > 0 ? activeAccount.balance : 10000;
    const totalPnl = trades.reduce((sum, t) => sum + t.pnl, 0);
    const totalReturnPercent = (totalPnl / balance) * 100;

    const todayKey = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const todayPnl = trades
      .filter((t) => (t.exitDate || t.date).slice(0, 10) === todayKey)
      .reduce((sum, t) => sum + t.pnl, 0);
    const todayLossPercent = todayPnl < 0 ? (Math.abs(todayPnl) / balance) * 100 : 0;

    const dd = computeDrawdownAndStreaks(trades, balance);

    return {
      rules,
      balance,
      totalPnl,
      totalReturnPercent: Number(totalReturnPercent.toFixed(2)),
      todayPnl,
      todayLossPercent: Number(todayLossPercent.toFixed(2)),
      maxDrawdownPercent: dd.maxDrawdownPercent,
      targetProgress: Math.max(0, Math.min(100, (totalReturnPercent / rules.profitTargetPercent) * 100)),
      dailyLossProgress: Math.max(0, Math.min(100, (todayLossPercent / rules.maxDailyLossPercent) * 100)),
      totalDdProgress: Math.max(0, Math.min(100, (dd.maxDrawdownPercent / rules.maxTotalDrawdownPercent) * 100)),
    };
  }, [activeAccount, trades]);

  if (!metrics || !activeAccount) return null;

  const currency = activeAccount.currency;

  return (
    <div className="bg-surface border border-accent-border rounded-xl p-4 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-accent-soft text-accent">
            <Award className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-text tracking-tight">
              Prop Firm Challenge Tracker — {activeAccount.name}
            </h3>
            <p className="text-[11px] text-muted">
              Theo dõi mục tiêu lợi nhuận và giới hạn sụt giảm vốn theo quy tắc quỹ
            </p>
          </div>
        </div>
        <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
          metrics.totalReturnPercent >= metrics.rules.profitTargetPercent
            ? 'bg-profit-soft border-profit/30 text-profit'
            : 'bg-bg-soft border-line text-text'
        }`}>
          {metrics.totalReturnPercent >= metrics.rules.profitTargetPercent ? 'Đạt mục tiêu Pass!' : `Tiến độ: ${metrics.totalReturnPercent}% / ${metrics.rules.profitTargetPercent}%`}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Profit Target */}
        <div className="bg-bg-soft border border-line/60 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-muted font-medium">
              <TrendingUp className="w-3.5 h-3.5 text-profit" />
              Mục tiêu Lợi nhuận ({metrics.rules.profitTargetPercent}%)
            </span>
            <span className={`font-mono font-bold ${metrics.totalPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
              {formatMoney(metrics.totalPnl, true, currency)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
            <div className="h-full bg-profit transition-all" style={{ width: `${metrics.targetProgress}%` }} />
          </div>
          <div className="text-[10px] text-muted">
            Cần đạt: {formatMoney((metrics.balance * metrics.rules.profitTargetPercent) / 100, false, currency)}
          </div>
        </div>

        {/* Max Daily Loss */}
        <div className="bg-bg-soft border border-line/60 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-muted font-medium">
              <ShieldAlert className="w-3.5 h-3.5 text-amber" />
              Giới hạn Lỗ ngày ({metrics.rules.maxDailyLossPercent}%)
            </span>
            <span className="font-mono font-bold text-text">
              -{metrics.todayLossPercent}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
            <div
              className={`h-full transition-all ${metrics.dailyLossProgress >= 80 ? 'bg-loss' : 'bg-amber'}`}
              style={{ width: `${metrics.dailyLossProgress}%` }}
            />
          </div>
          <div className="text-[10px] text-muted">
            Tối đa: -{formatMoney((metrics.balance * metrics.rules.maxDailyLossPercent) / 100, false, currency)}/ngày
          </div>
        </div>

        {/* Max Total Drawdown */}
        <div className="bg-bg-soft border border-line/60 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-muted font-medium">
              <ShieldAlert className="w-3.5 h-3.5 text-loss" />
              Max Drawdown Quỹ ({metrics.rules.maxTotalDrawdownPercent}%)
            </span>
            <span className="font-mono font-bold text-loss">
              -{metrics.maxDrawdownPercent}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
            <div className="h-full bg-loss transition-all" style={{ width: `${metrics.totalDdProgress}%` }} />
          </div>
          <div className="text-[10px] text-muted">
            Tối đa: -{formatMoney((metrics.balance * metrics.rules.maxTotalDrawdownPercent) / 100, false, currency)}
          </div>
        </div>
      </div>
    </div>
  );
};
