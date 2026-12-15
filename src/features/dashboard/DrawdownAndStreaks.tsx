import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Trade } from '../../types/trade';
import { computeDrawdownAndStreaks } from '../../utils/dashboardAnalytics';
import { formatMoney, formatR } from '../../utils/formatters';
import { useAccounts } from '../../hooks/useAccounts';
import { ShieldAlert, Flame, TrendingDown, Calculator } from 'lucide-react';

interface DrawdownAndStreaksProps {
  trades: Trade[];
}

export const DrawdownAndStreaks: React.FC<DrawdownAndStreaksProps> = ({ trades }) => {
  const { activeAccount } = useAccounts();
  const currency = activeAccount?.currency;
  const startingBalance = activeAccount?.balance || 10000;

  const dd = useMemo(
    () => computeDrawdownAndStreaks(trades, startingBalance),
    [trades, startingBalance]
  );

  if (trades.length === 0) return null;

  const streakLabel =
    dd.currentStreak.type === 'win'
      ? `${dd.currentStreak.count} Thắng liên tiếp`
      : dd.currentStreak.type === 'loss'
        ? `${dd.currentStreak.count} Thua liên tiếp`
        : 'Chưa có chuỗi';

  return (
    <div className="bg-surface border border-line rounded-xl p-4 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-line pb-2.5">
        <div>
          <h3 className="text-sm font-semibold text-text tracking-tight">Drawdown, Chuỗi lệnh & Kỳ vọng (Expectancy)</h3>
          <p className="text-[11px] text-muted">
            Đo lường mức sụt giảm vốn tối đa từ đỉnh và sức khỏe tâm lý theo chuỗi lệnh
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
          dd.currentStreak.type === 'win'
            ? 'bg-profit-soft border-profit/30 text-profit'
            : dd.currentStreak.type === 'loss'
              ? 'bg-loss-soft border-loss/30 text-loss'
              : 'bg-bg-soft border-line text-muted'
        }`}>
          <Flame className="w-3.5 h-3.5" />
          Chuỗi hiện tại: {streakLabel}
        </span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-bg-soft border border-line/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <TrendingDown className="w-3.5 h-3.5 text-loss" />
            <span>Max Drawdown</span>
          </div>
          <div className="text-base font-mono font-bold text-loss mt-1">
            -{formatMoney(dd.maxDrawdown, false, currency)}
          </div>
          <div className="text-[10px] text-muted mt-0.5">
            -{dd.maxDrawdownPercent}% từ đỉnh vốn
          </div>
        </div>

        <div className="bg-bg-soft border border-line/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <ShieldAlert className="w-3.5 h-3.5 text-amber" />
            <span>Drawdown Hiện tại</span>
          </div>
          <div className={`text-base font-mono font-bold mt-1 ${dd.currentDrawdown > 0 ? 'text-amber' : 'text-profit'}`}>
            {dd.currentDrawdown > 0 ? `-${formatMoney(dd.currentDrawdown, false, currency)}` : formatMoney(0, false, currency)}
          </div>
          <div className="text-[10px] text-muted mt-0.5">
            {dd.currentDrawdown > 0 ? `-${dd.currentDrawdownPercent}% so với đỉnh` : 'Đang ở đỉnh Equity'}
          </div>
        </div>

        <div className="bg-bg-soft border border-line/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <Calculator className="w-3.5 h-3.5 text-accent" />
            <span>Expectancy / Lệnh</span>
          </div>
          <div className={`text-base font-mono font-bold mt-1 ${dd.expectancy >= 0 ? 'text-profit' : 'text-loss'}`}>
            {formatMoney(dd.expectancy, true, currency)}
          </div>
          <div className="text-[10px] text-muted mt-0.5">
            Trung bình {formatR(dd.expectancyR)} mỗi lệnh
          </div>
        </div>

        <div className="bg-bg-soft border border-line/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <Flame className="w-3.5 h-3.5 text-accent" />
            <span>Chuỗi Thắng / Thua Dài nhất</span>
          </div>
          <div className="text-base font-mono font-bold mt-1 flex items-center gap-2">
            <span className="text-profit">{dd.maxWinStreak}W</span>
            <span className="text-muted text-xs">/</span>
            <span className="text-loss">{dd.maxLossStreak}L</span>
          </div>
          <div className="text-[10px] text-muted mt-0.5">
            Kỷ lục chuỗi liên tiếp
          </div>
        </div>
      </div>

      {/* Drawdown Chart */}
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dd.points} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="drawdownGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="rgb(var(--loss))" stopOpacity={0.05} />
                <stop offset="95%" stopColor="rgb(var(--loss))" stopOpacity={0.35} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
            <XAxis
              dataKey="date"
              stroke="rgb(var(--muted-2))"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: 'rgb(var(--line))' }}
            />
            <YAxis
              stroke="rgb(var(--muted-2))"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: 'rgb(var(--line))' }}
              tickFormatter={(val) => `${val}%`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-surface border border-line-strong p-2.5 rounded-lg shadow-xl text-xs">
                      <div className="text-muted-2 text-[10px]">{data.date}</div>
                      <div className="flex items-center justify-between gap-4 mt-1">
                        <span className="text-muted">Drawdown:</span>
                        <strong className="font-mono text-loss">
                          {data.drawdownPercent}% ({formatMoney(data.drawdown, true, currency)})
                        </strong>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="drawdownPercent"
              stroke="rgb(var(--loss))"
              strokeWidth={1.8}
              fill="url(#drawdownGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
