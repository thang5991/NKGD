import React, { useMemo, useState } from 'react';
import { useTrades } from '../../hooks/useTrades';
import { StatCard } from '../../components/common/StatCard';
import { EquityCurve } from './EquityCurve';
import { QuickStats } from './QuickStats';
import { RecentTrades } from './RecentTrades';
import { DisciplineAnalytics } from './DisciplineAnalytics';
import { TimeframeAnalytics } from './TimeframeAnalytics';
import { TodayFocusBar } from './TodayFocusBar';
import { PropChallengeTracker } from './PropChallengeTracker';
import { DrawdownAndStreaks } from './DrawdownAndStreaks';
import { SetupEmotionAnalytics } from './SetupEmotionAnalytics';
import { SessionWeekdayAnalytics } from './SessionWeekdayAnalytics';
import { SymbolSideAnalytics } from './SymbolSideAnalytics';
import { formatMoney, formatPercent, formatR } from '../../utils/formatters';
import {
  computeTradeStats,
  DashboardPeriod,
  filterTradesByPeriod,
  getPreviousPeriodTrades,
} from '../../utils/dashboardAnalytics';
import { DollarSign, Percent, TrendingUp, Target, PlusCircle, Sparkles, CalendarRange } from 'lucide-react';
import { Trade } from '../../types/trade';
import { useAccounts } from '../../hooks/useAccounts';

interface DashboardPageProps {
  onNavigateToTrades: () => void;
  onOpenAddModal: () => void;
  onSelectTrade: (trade: Trade) => void;
  onSeedDemo: () => void;
}

const PERIOD_OPTIONS: { id: DashboardPeriod; label: string }[] = [
  { id: '7d', label: '7 ngày' },
  { id: '30d', label: '30 ngày' },
  { id: 'month', label: 'Tháng này' },
  { id: 'quarter', label: 'Quý này' },
  { id: 'all', label: 'Tất cả' },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigateToTrades,
  onOpenAddModal,
  onSelectTrade,
  onSeedDemo,
}) => {
  const { trades, loading } = useTrades();
  const { activeAccount } = useAccounts();
  const [period, setPeriod] = useState<DashboardPeriod>('all');

  const filteredTrades = useMemo(() => filterTradesByPeriod(trades, period), [trades, period]);
  const prevTrades = useMemo(() => getPreviousPeriodTrades(trades, period), [trades, period]);

  const stats = useMemo(() => computeTradeStats(filteredTrades), [filteredTrades]);
  const prevStats = useMemo(() => computeTradeStats(prevTrades), [prevTrades]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted text-xs">
        Đang tải dữ liệu giao dịch...
      </div>
    );
  }

  const pnlDelta = period !== 'all' && prevStats.totalTrades > 0
    ? stats.totalPnl - prevStats.totalPnl
    : null;
  const winRateDelta = period !== 'all' && prevStats.totalTrades > 0
    ? Number((stats.winRate - prevStats.winRate).toFixed(1))
    : null;

  return (
    <div className="space-y-5">
      {/* Today Focus & High-Impact News */}
      <TodayFocusBar trades={trades} />

      {/* Prop Firm Challenge Tracker (only for Prop accounts) */}
      <PropChallengeTracker trades={trades} />

      {/* Period Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 bg-surface border border-line rounded-xl px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-text">
          <CalendarRange className="w-4 h-4 text-accent" />
          <span>Phạm vi thống kê:</span>
          <span className="text-muted font-normal">
            {filteredTrades.length} / {trades.length} lệnh
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                period === opt.id
                  ? 'bg-accent text-bg'
                  : 'bg-bg-soft text-muted hover:text-text border border-line/60'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Tổng P&L"
          value={formatMoney(stats.totalPnl, true, activeAccount?.currency)}
          subValue={
            pnlDelta !== null
              ? `${stats.totalTrades} lệnh · ${pnlDelta >= 0 ? '+' : ''}${formatMoney(pnlDelta, true, activeAccount?.currency)} vs kỳ trước`
              : `${stats.totalTrades} giao dịch đã đóng`
          }
          trend={stats.totalPnl > 0 ? 'profit' : stats.totalPnl < 0 ? 'loss' : 'neutral'}
          icon={<DollarSign className="w-4 h-4 text-accent" />}
        />

        <StatCard
          label="Win Rate"
          value={formatPercent(stats.winRate)}
          subValue={
            winRateDelta !== null
              ? `${stats.wins}W/${stats.losses}L/${stats.be}BE · ${winRateDelta >= 0 ? '+' : ''}${winRateDelta}% vs kỳ trước`
              : `${stats.wins} Thắng / ${stats.losses} Thua / ${stats.be} Hòa`
          }
          trend={stats.winRate >= 50 ? 'profit' : stats.winRate > 0 ? 'loss' : 'neutral'}
          icon={<Percent className="w-4 h-4 text-accent" />}
        />

        <StatCard
          label="Profit Factor"
          value={stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2)}
          subValue="Gross Profit / Gross Loss"
          trend={stats.profitFactor >= 1.5 ? 'profit' : stats.profitFactor < 1 ? 'loss' : 'neutral'}
          icon={<TrendingUp className="w-4 h-4 text-accent" />}
        />

        <StatCard
          label="Trung bình R Thực tế"
          value={formatR(stats.avgR)}
          subValue="Lợi nhuận theo bội số rủi ro ban đầu"
          trend={stats.avgR > 0 ? 'profit' : stats.avgR < 0 ? 'loss' : 'neutral'}
          icon={<Target className="w-4 h-4 text-accent" />}
        />
      </div>

      {/* Main Grid: Equity Curve (2/3) + Quick Stats (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-line rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3 border-b border-line pb-2.5">
            <div>
              <h3 className="text-sm font-semibold text-text tracking-tight">Equity Curve</h3>
              <p className="text-[11px] text-muted">Lợi nhuận tích lũy theo dòng thời gian</p>
            </div>
          </div>
          <EquityCurve trades={filteredTrades} />
        </div>

        <div className="lg:col-span-1">
          <QuickStats stats={stats} />
        </div>
      </div>

      {/* Drawdown, Streaks & Expectancy */}
      <DrawdownAndStreaks trades={filteredTrades} />

      {/* Setup & Emotion Analytics */}
      <SetupEmotionAnalytics trades={filteredTrades} />

      {/* Session & Day-of-Week Analytics */}
      <SessionWeekdayAnalytics trades={filteredTrades} />

      {/* Symbol & Long/Short Analytics */}
      <SymbolSideAnalytics trades={filteredTrades} />

      {/* Timeframe & Discipline Analytics */}
      <TimeframeAnalytics trades={filteredTrades} />
      <DisciplineAnalytics trades={filteredTrades} />

      {/* Recent Trades Section */}
      <div>
        <RecentTrades
          trades={filteredTrades}
          onViewAll={onNavigateToTrades}
          onSelectTrade={onSelectTrade}
        />
      </div>

      {/* Empty State Banner if no trades */}
      {trades.length === 0 && (
        <div className="bg-gradient-to-r from-surface to-surface-2 border border-line-strong rounded-xl p-6 text-center shadow-lg">
          <div className="w-12 h-12 rounded-full bg-accent-soft text-accent mx-auto flex items-center justify-center mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-text mb-1">Bắt đầu ghi nhận Nhật ký Giao dịch</h3>
          <p className="text-xs text-muted max-w-md mx-auto mb-4 leading-relaxed">
            Hệ thống hỗ trợ tính Lot chuẩn theo Pip Value, ghi lại biểu đồ chart trước/sau lệnh và phân tích hiệu suất chuyên sâu.
          </p>
          <div className="flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center sm:gap-3">
            <button
              onClick={onOpenAddModal}
              className="flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-bg font-bold py-2.5 px-5 rounded-lg text-xs shadow transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Thêm giao dịch đầu tiên</span>
            </button>
            <button
              onClick={onSeedDemo}
              className="flex items-center justify-center gap-2 bg-surface-3 hover:bg-surface-2 border border-line text-text font-medium py-2.5 px-4 rounded-lg text-xs transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>Tạo dữ liệu mẫu</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
