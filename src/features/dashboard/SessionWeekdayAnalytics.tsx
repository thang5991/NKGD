import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Trade } from '../../types/trade';
import { groupPerformanceBySession, groupPerformanceByWeekday } from '../../utils/dashboardAnalytics';
import { formatMoney, formatR } from '../../utils/formatters';
import { useAccounts } from '../../hooks/useAccounts';
import { Clock, CalendarDays } from 'lucide-react';

interface SessionWeekdayAnalyticsProps {
  trades: Trade[];
}

export const SessionWeekdayAnalytics: React.FC<SessionWeekdayAnalyticsProps> = ({ trades }) => {
  const { activeAccount } = useAccounts();
  const currency = activeAccount?.currency;

  const sessionStats = useMemo(() => groupPerformanceBySession(trades), [trades]);
  const weekdayStats = useMemo(() => groupPerformanceByWeekday(trades), [trades]);

  if (trades.length === 0) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Trading Sessions */}
      <div className="bg-surface border border-line rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 border-b border-line pb-2.5 mb-3">
          <Clock className="w-4 h-4 text-accent" />
          <div>
            <h3 className="text-sm font-semibold text-text tracking-tight">Hiệu suất theo Phiên Giao dịch</h3>
            <p className="text-[11px] text-muted">Phiên Á (Tokyo), Phiên Âu (London), Phiên Mỹ (New York)</p>
          </div>
        </div>

        <div className="space-y-2">
          {sessionStats.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-bg-soft border border-line/50 text-xs"
            >
              <div>
                <div className="font-semibold text-text">{item.key}</div>
                <div className="text-[10px] text-muted mt-0.5">
                  {item.trades} lệnh · WR {item.winRate}% · Avg {formatR(item.avgR)}
                </div>
              </div>
              <div className={`font-mono font-bold ${item.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                {formatMoney(item.pnl, true, currency)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Day of Week Bar Chart */}
      <div className="bg-surface border border-line rounded-xl p-4 shadow-sm flex flex-col justify-between">
        <div className="flex items-center gap-2 border-b border-line pb-2.5 mb-3">
          <CalendarDays className="w-4 h-4 text-accent" />
          <div>
            <h3 className="text-sm font-semibold text-text tracking-tight">Hiệu suất theo Thứ trong Tuần</h3>
            <p className="text-[11px] text-muted">Tổng P&L phân bổ từ Thứ 2 đến Chủ Nhật</p>
          </div>
        </div>

        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekdayStats} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
              <XAxis
                dataKey="key"
                stroke="rgb(var(--muted-2))"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: 'rgb(var(--line))' }}
              />
              <YAxis
                stroke="rgb(var(--muted-2))"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: 'rgb(var(--line))' }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const row = payload[0].payload;
                    return (
                      <div className="bg-surface border border-line-strong p-2.5 rounded-lg shadow-xl text-xs">
                        <div className="font-bold text-text">{row.key}</div>
                        <div className="text-[11px] text-muted mt-0.5">
                          {row.trades} lệnh · WR {row.winRate}%
                        </div>
                        <div className={`font-mono font-bold mt-1 ${row.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                          {formatMoney(row.pnl, true, currency)}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                {weekdayStats.map((entry) => (
                  <Cell
                    key={entry.key}
                    fill={entry.pnl >= 0 ? 'rgb(var(--profit))' : 'rgb(var(--loss))'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
