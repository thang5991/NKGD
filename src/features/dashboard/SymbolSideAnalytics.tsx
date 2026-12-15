import React, { useMemo } from 'react';
import { Trade } from '../../types/trade';
import { groupPerformanceBySide, groupPerformanceBySymbol } from '../../utils/dashboardAnalytics';
import { formatMoney, formatR } from '../../utils/formatters';
import { useAccounts } from '../../hooks/useAccounts';
import { ArrowUpDown, Coins } from 'lucide-react';

interface SymbolSideAnalyticsProps {
  trades: Trade[];
}

export const SymbolSideAnalytics: React.FC<SymbolSideAnalyticsProps> = ({ trades }) => {
  const { activeAccount } = useAccounts();
  const currency = activeAccount?.currency;

  const sideStats = useMemo(() => groupPerformanceBySide(trades), [trades]);
  const symbolStats = useMemo(() => groupPerformanceBySymbol(trades), [trades]);

  if (trades.length === 0) return null;

  const topProfit = symbolStats.filter((s) => s.pnl > 0).slice(0, 3);
  const topLoss = [...symbolStats].filter((s) => s.pnl < 0).sort((a, b) => a.pnl - b.pnl).slice(0, 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Long vs Short */}
      <div className="bg-surface border border-line rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 border-b border-line pb-2.5 mb-3">
          <ArrowUpDown className="w-4 h-4 text-accent" />
          <div>
            <h3 className="text-sm font-semibold text-text tracking-tight">So sánh Long vs. Short</h3>
            <p className="text-[11px] text-muted">Hiệu suất theo chiều vào lệnh Mua / Bán</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {['Long', 'Short'].map((side) => {
            const stat = sideStats.find((s) => s.key === side) || {
              key: side,
              trades: 0,
              wins: 0,
              losses: 0,
              be: 0,
              winRate: 0,
              pnl: 0,
              avgR: 0,
              profitFactor: 0,
            };
            const isLong = side === 'Long';
            return (
              <div key={side} className="bg-bg-soft border border-line/60 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                    isLong ? 'bg-profit-soft text-profit' : 'bg-loss-soft text-loss'
                  }`}>
                    {side}
                  </span>
                  <span className="text-[11px] text-muted">{stat.trades} lệnh</span>
                </div>
                <div className={`text-lg font-mono font-bold ${stat.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {formatMoney(stat.pnl, true, currency)}
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>WR: <strong className="text-text">{stat.winRate}%</strong></span>
                  <span>Avg: <strong className="text-text">{formatR(stat.avgR)}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Symbols */}
      <div className="bg-surface border border-line rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 border-b border-line pb-2.5 mb-3">
          <Coins className="w-4 h-4 text-accent" />
          <div>
            <h3 className="text-sm font-semibold text-text tracking-tight">Top Cặp Giao dịch</h3>
            <p className="text-[11px] text-muted">Các cặp sinh lời tốt nhất và thua lỗ nhiều nhất</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase text-profit mb-1.5">Lãi nhiều nhất</div>
            {topProfit.length === 0 ? (
              <p className="text-[11px] text-muted">Chưa có cặp có lãi</p>
            ) : (
              <div className="space-y-1.5">
                {topProfit.map((item) => (
                  <div key={item.key} className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-bg-soft border border-line/50 text-xs">
                    <div>
                      <span className="font-bold text-text">{item.key}</span>
                      <span className="text-[10px] text-muted ml-1.5">({item.trades})</span>
                    </div>
                    <span className="font-mono font-semibold text-profit">{formatMoney(item.pnl, true, currency)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase text-loss mb-1.5">Lỗ nhiều nhất</div>
            {topLoss.length === 0 ? (
              <p className="text-[11px] text-muted">Không có cặp thua lỗ</p>
            ) : (
              <div className="space-y-1.5">
                {topLoss.map((item) => (
                  <div key={item.key} className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-bg-soft border border-line/50 text-xs">
                    <div>
                      <span className="font-bold text-text">{item.key}</span>
                      <span className="text-[10px] text-muted ml-1.5">({item.trades})</span>
                    </div>
                    <span className="font-mono font-semibold text-loss">{formatMoney(item.pnl, true, currency)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
