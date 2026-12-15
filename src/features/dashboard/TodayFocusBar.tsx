import React, { useMemo } from 'react';
import { Trade } from '../../types/trade';
import { formatMoney } from '../../utils/formatters';
import { useAccounts } from '../../hooks/useAccounts';
import { useEconomicCalendar } from '../../hooks/useEconomicCalendar';
import { CalendarClock, Flame, AlertTriangle, Activity } from 'lucide-react';

interface TodayFocusBarProps {
  trades: Trade[];
}

function getLocalTodayKey(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export const TodayFocusBar: React.FC<TodayFocusBarProps> = ({ trades }) => {
  const { activeAccount } = useAccounts();
  const currency = activeAccount?.currency || 'USD';
  const balance = activeAccount?.balance || 10000;
  const todayKey = useMemo(() => getLocalTodayKey(), []);
  const { events, loading: newsLoading } = useEconomicCalendar(todayKey, todayKey);

  const todayStats = useMemo(() => {
    const todayTrades = trades.filter((t) => (t.exitDate || t.date).slice(0, 10) === todayKey || t.date.slice(0, 10) === todayKey);
    const pnl = todayTrades.reduce((sum, t) => sum + t.pnl, 0);
    const pct = balance > 0 ? (pnl / balance) * 100 : 0;
    return {
      count: todayTrades.length,
      pnl: Number(pnl.toFixed(2)),
      pct: Number(pct.toFixed(2)),
    };
  }, [trades, todayKey, balance]);

  const highImpactEvents = useMemo(
    () => events.filter((e) => e.importance === 3).slice(0, 4),
    [events]
  );

  const overtradeWarning = todayStats.count >= 4;
  const dailyLossWarning = todayStats.pct <= -2;

  return (
    <div className="bg-surface border border-line rounded-xl p-3.5 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Left: Today's Trading Status */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-accent-soft text-accent">
              <Activity className="w-4 h-4" />
            </span>
            <div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-muted">Hôm nay ({todayKey})</div>
              <div className="text-xs font-bold text-text">
                {todayStats.count} lệnh đã giao dịch
              </div>
            </div>
          </div>

          <div className="h-6 w-px bg-line hidden sm:block" />

          <div>
            <div className="text-[10px] text-muted">P&L Hôm nay</div>
            <div className={`text-sm font-mono font-bold ${
              todayStats.pnl > 0 ? 'text-profit' : todayStats.pnl < 0 ? 'text-loss' : 'text-text'
            }`}>
              {formatMoney(todayStats.pnl, true, currency)}
              <span className="text-[11px] font-normal text-muted ml-1.5">
                ({todayStats.pct >= 0 ? '+' : ''}{todayStats.pct}%)
              </span>
            </div>
          </div>

          {(overtradeWarning || dailyLossWarning) && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-loss-soft border border-loss/30 text-loss text-[11px] font-medium">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {dailyLossWarning
                  ? 'Chạm ngưỡng lỗ ngày (-2%) — cân nhắc dừng giao dịch'
                  : 'Đã vào ≥ 4 lệnh hôm nay — cẩn trọng Overtrade'}
              </span>
            </div>
          )}
        </div>

        {/* Right: High-Impact News Today */}
        <div className="flex flex-wrap items-center gap-2 border-t lg:border-t-0 pt-2.5 lg:pt-0 border-line">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted mr-1">
            <CalendarClock className="w-3.5 h-3.5 text-amber" />
            <span>Tin mạnh hôm nay:</span>
          </div>

          {newsLoading ? (
            <span className="text-[11px] text-muted">Đang tải...</span>
          ) : highImpactEvents.length === 0 ? (
            <span className="text-[11px] text-muted">Không có tin đỏ (High Impact)</span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {highImpactEvents.map((ev) => {
                const time = new Date(ev.date).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                return (
                  <span
                    key={ev.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-bg-soft border border-line text-[11px] text-text"
                    title={`${ev.currency} · ${ev.title}`}
                  >
                    <Flame className="w-3 h-3 text-loss shrink-0" />
                    <span className="font-mono font-semibold text-accent">{time}</span>
                    <span className="font-bold">{ev.currency}</span>
                    <span className="text-muted truncate max-w-[140px]">{ev.title}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
