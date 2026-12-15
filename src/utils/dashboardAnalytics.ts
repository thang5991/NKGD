import { Trade } from '../types/trade';
import { TradeStats } from '../hooks/useTrades';
import { classifyTradeResult } from './calculator';
import { getMarketSessions } from './marketSessions';

export type DashboardPeriod = '7d' | '30d' | 'month' | 'quarter' | 'all';

export interface GroupedPerformance {
  key: string;
  trades: number;
  wins: number;
  losses: number;
  be: number;
  winRate: number;
  pnl: number;
  avgR: number;
  profitFactor: number;
}

export interface DrawdownPoint {
  index: number;
  date: string;
  equity: number;
  drawdown: number;
  drawdownPercent: number;
}

export interface DrawdownAndStreakStats {
  points: DrawdownPoint[];
  maxDrawdown: number;
  maxDrawdownPercent: number;
  currentDrawdown: number;
  currentDrawdownPercent: number;
  maxWinStreak: number;
  maxLossStreak: number;
  currentStreak: { type: 'win' | 'loss' | 'none'; count: number };
  expectancy: number;
  expectancyR: number;
}

function getPeriodBounds(period: DashboardPeriod, now = new Date()): { start: Date; prevStart: Date; prevEnd: Date } | null {
  if (period === 'all') return null;

  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (period === '7d' || period === '30d') {
    const days = period === '7d' ? 7 : 30;
    const start = new Date(now);
    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    const prevEnd = new Date(start.getTime() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - (days - 1));
    prevStart.setHours(0, 0, 0, 0);
    return { start, prevStart, prevEnd };
  }

  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const prevEnd = new Date(start.getTime() - 1);
    return { start, prevStart, prevEnd };
  }

  // quarter
  const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
  const start = new Date(now.getFullYear(), quarterStartMonth, 1, 0, 0, 0, 0);
  const prevStart = new Date(now.getFullYear(), quarterStartMonth - 3, 1, 0, 0, 0, 0);
  const prevEnd = new Date(start.getTime() - 1);
  return { start, prevStart, prevEnd };
}

export function filterTradesByPeriod(trades: Trade[], period: DashboardPeriod, now = new Date()): Trade[] {
  const bounds = getPeriodBounds(period, now);
  if (!bounds) return trades;
  const startMs = bounds.start.getTime();
  return trades.filter((t) => {
    const ts = new Date(t.date).getTime();
    return Number.isFinite(ts) && ts >= startMs;
  });
}

export function getPreviousPeriodTrades(trades: Trade[], period: DashboardPeriod, now = new Date()): Trade[] {
  const bounds = getPeriodBounds(period, now);
  if (!bounds) return [];
  const prevStartMs = bounds.prevStart.getTime();
  const prevEndMs = bounds.prevEnd.getTime();
  return trades.filter((t) => {
    const ts = new Date(t.date).getTime();
    return Number.isFinite(ts) && ts >= prevStartMs && ts <= prevEndMs;
  });
}

export function computeTradeStats(trades: Trade[]): TradeStats {
  const totalTrades = trades.length;
  if (totalTrades === 0) {
    return {
      totalPnl: 0,
      totalTrades: 0,
      wins: 0,
      losses: 0,
      be: 0,
      winRate: 0,
      profitFactor: 0,
      avgR: 0,
      avgPnl: 0,
      bestTrade: 0,
      worstTrade: 0,
      grossProfit: 0,
      grossLoss: 0,
    };
  }

  const pnls = trades.map((t) => t.pnl);
  const resultOf = (trade: Trade) => classifyTradeResult(trade.pnl, trade.riskAmount, trade.rMultiple);
  const winTrades = trades.filter((trade) => resultOf(trade) === 'win');
  const lossTrades = trades.filter((trade) => resultOf(trade) === 'loss');
  const beTrades = trades.filter((trade) => resultOf(trade) === 'be');
  const profitableTrades = trades.filter((trade) => trade.pnl > 0);
  const losingTrades = trades.filter((trade) => trade.pnl < 0);

  const grossProfit = profitableTrades.reduce((sum, trade) => sum + trade.pnl, 0);
  const grossLoss = Math.abs(losingTrades.reduce((sum, trade) => sum + trade.pnl, 0));
  const totalPnl = trades.reduce((sum, t) => sum + t.pnl, 0);

  const validRs = trades.map((t) => t.rMultiple).filter((r) => !isNaN(r) && isFinite(r));
  const avgR = validRs.length > 0 ? validRs.reduce((sum, r) => sum + r, 0) / validRs.length : 0;

  const winRate = (winTrades.length / totalTrades) * 100;
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;
  const avgPnl = totalPnl / totalTrades;

  return {
    totalPnl: Number(totalPnl.toFixed(2)),
    totalTrades,
    wins: winTrades.length,
    losses: lossTrades.length,
    be: beTrades.length,
    winRate: Number(winRate.toFixed(1)),
    profitFactor: Number(profitFactor.toFixed(2)),
    avgR: Number(avgR.toFixed(2)),
    avgPnl: Number(avgPnl.toFixed(2)),
    bestTrade: Number(Math.max(...pnls).toFixed(2)),
    worstTrade: Number(Math.min(...pnls).toFixed(2)),
    grossProfit: Number(grossProfit.toFixed(2)),
    grossLoss: Number(grossLoss.toFixed(2)),
  };
}

export function computeDrawdownAndStreaks(trades: Trade[], startingBalance = 10000): DrawdownAndStreakStats {
  if (trades.length === 0) {
    return {
      points: [],
      maxDrawdown: 0,
      maxDrawdownPercent: 0,
      currentDrawdown: 0,
      currentDrawdownPercent: 0,
      maxWinStreak: 0,
      maxLossStreak: 0,
      currentStreak: { type: 'none', count: 0 },
      expectancy: 0,
      expectancyR: 0,
    };
  }

  const baseBalance = startingBalance > 0 ? startingBalance : 10000;
  const sorted = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let runningEquity = 0;
  let peakEquity = 0;
  let maxDrawdown = 0;
  let maxDrawdownPercent = 0;

  let maxWinStreak = 0;
  let maxLossStreak = 0;
  let curWin = 0;
  let curLoss = 0;
  let lastStreak: { type: 'win' | 'loss' | 'none'; count: number } = { type: 'none', count: 0 };

  const points: DrawdownPoint[] = [
    { index: 0, date: 'Khởi đầu', equity: 0, drawdown: 0, drawdownPercent: 0 },
  ];

  sorted.forEach((trade, i) => {
    runningEquity += trade.pnl;
    if (runningEquity > peakEquity) peakEquity = runningEquity;

    const dd = Math.max(0, peakEquity - runningEquity);
    const peakCapital = baseBalance + peakEquity;
    const ddPercent = peakCapital > 0 ? (dd / peakCapital) * 100 : 0;

    if (dd > maxDrawdown) maxDrawdown = dd;
    if (ddPercent > maxDrawdownPercent) maxDrawdownPercent = ddPercent;

    points.push({
      index: i + 1,
      date: trade.date.slice(0, 10),
      equity: Number(runningEquity.toFixed(2)),
      drawdown: Number((-dd).toFixed(2)),
      drawdownPercent: Number((-ddPercent).toFixed(2)),
    });

    const result = classifyTradeResult(trade.pnl, trade.riskAmount, trade.rMultiple);
    if (result === 'win') {
      curWin++;
      curLoss = 0;
      if (curWin > maxWinStreak) maxWinStreak = curWin;
      lastStreak = { type: 'win', count: curWin };
    } else if (result === 'loss') {
      curLoss++;
      curWin = 0;
      if (curLoss > maxLossStreak) maxLossStreak = curLoss;
      lastStreak = { type: 'loss', count: curLoss };
    }
  });

  const lastPoint = points[points.length - 1];
  const currentDrawdown = Math.abs(lastPoint?.drawdown || 0);
  const currentDrawdownPercent = Math.abs(lastPoint?.drawdownPercent || 0);

  const totalPnl = sorted.reduce((sum, t) => sum + t.pnl, 0);
  const expectancy = totalPnl / sorted.length;
  const validRs = sorted.map((t) => t.rMultiple).filter((r) => Number.isFinite(r));
  const expectancyR = validRs.length > 0 ? validRs.reduce((sum, r) => sum + r, 0) / validRs.length : 0;

  return {
    points,
    maxDrawdown: Number(maxDrawdown.toFixed(2)),
    maxDrawdownPercent: Number(maxDrawdownPercent.toFixed(2)),
    currentDrawdown: Number(currentDrawdown.toFixed(2)),
    currentDrawdownPercent: Number(currentDrawdownPercent.toFixed(2)),
    maxWinStreak,
    maxLossStreak,
    currentStreak: lastStreak,
    expectancy: Number(expectancy.toFixed(2)),
    expectancyR: Number(expectancyR.toFixed(2)),
  };
}

function summarizeGroup(key: string, groupTrades: Trade[]): GroupedPerformance {
  const stats = computeTradeStats(groupTrades);
  return {
    key,
    trades: stats.totalTrades,
    wins: stats.wins,
    losses: stats.losses,
    be: stats.be,
    winRate: stats.winRate,
    pnl: stats.totalPnl,
    avgR: stats.avgR,
    profitFactor: stats.profitFactor,
  };
}

function groupByKey(trades: Trade[], keyFn: (trade: Trade) => string): GroupedPerformance[] {
  const buckets = new Map<string, Trade[]>();
  for (const trade of trades) {
    const key = keyFn(trade);
    const list = buckets.get(key);
    if (list) list.push(trade);
    else buckets.set(key, [trade]);
  }
  return Array.from(buckets.entries())
    .map(([key, items]) => summarizeGroup(key, items))
    .sort((a, b) => b.pnl - a.pnl);
}

export function groupPerformanceBySetup(trades: Trade[]): GroupedPerformance[] {
  return groupByKey(trades, (t) => t.setup?.trim() || 'Chưa gắn Setup');
}

export function groupPerformanceByEmotion(trades: Trade[]): GroupedPerformance[] {
  return groupByKey(trades, (t) => t.emotion || 'Không rõ');
}

export function groupPerformanceBySymbol(trades: Trade[]): GroupedPerformance[] {
  return groupByKey(trades, (t) => t.symbol || 'Khác');
}

export function groupPerformanceBySide(trades: Trade[]): GroupedPerformance[] {
  return groupByKey(trades, (t) => t.side);
}

export function groupPerformanceBySession(trades: Trade[]): GroupedPerformance[] {
  const order = ['Phiên Á', 'Phiên Âu', 'Phiên Mỹ', 'Ngoài giờ'];
  const buckets = new Map<string, Trade[]>(order.map((k) => [k, []]));

  for (const trade of trades) {
    const parsed = new Date(trade.date);
    if (Number.isNaN(parsed.getTime())) continue;
    const openSessions = getMarketSessions(parsed).filter((s) => s.isOpen);
    if (openSessions.length === 0) {
      buckets.get('Ngoài giờ')!.push(trade);
    } else {
      for (const session of openSessions) {
        buckets.get(session.name)!.push(trade);
      }
    }
  }

  return order
    .map((key) => summarizeGroup(key, buckets.get(key) || []))
    .filter((item) => item.trades > 0);
}

export function groupPerformanceByWeekday(trades: Trade[]): GroupedPerformance[] {
  const labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const displayOrder = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const buckets = new Map<string, Trade[]>(displayOrder.map((k) => [k, []]));

  for (const trade of trades) {
    const parsed = new Date(trade.date);
    if (Number.isNaN(parsed.getTime())) continue;
    const label = labels[parsed.getDay()];
    buckets.get(label)!.push(trade);
  }

  return displayOrder.map((key) => summarizeGroup(key, buckets.get(key) || []));
}
