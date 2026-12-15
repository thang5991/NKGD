import React, { useEffect, useMemo, useState } from 'react';
import { Search, LayoutDashboard, CalendarDays, CalendarClock, BookOpen, FileText, Calculator, Database, PlusCircle, ArrowRight } from 'lucide-react';
import { ActiveView } from '../layout/Sidebar';
import { useTrades } from '../../hooks/useTrades';
import { useBlog } from '../../hooks/useBlog';
import { Trade } from '../../types/trade';
import { formatMoney } from '../../utils/formatters';
import { useAccounts } from '../../hooks/useAccounts';

interface CommandPaletteProps {
  onNavigate: (view: ActiveView) => void;
  onOpenAddTrade: () => void;
  onSelectTrade: (trade: Trade) => void;
}

const NAV_ITEMS: { id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar P&L', icon: CalendarDays },
  { id: 'economic', label: 'Lịch kinh tế', icon: CalendarClock },
  { id: 'trades', label: 'Nhật ký giao dịch', icon: BookOpen },
  { id: 'blog', label: 'Blog / Notes', icon: FileText },
  { id: 'calculator', label: 'Lot Calculator', icon: Calculator },
  { id: 'settings', label: 'Dữ liệu & Cài đặt', icon: Database },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  onNavigate,
  onOpenAddTrade,
  onSelectTrade,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { trades } = useTrades();
  const { posts } = useBlog();
  const { activeAccount } = useAccounts();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
        setQuery('');
      } else if (event.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const q = query.toLowerCase().trim();

  const matchedNav = useMemo(
    () => NAV_ITEMS.filter((item) => !q || item.label.toLowerCase().includes(q)),
    [q]
  );

  const matchedTrades = useMemo(() => {
    if (!q) return trades.slice(0, 4);
    return trades
      .filter((t) =>
        t.symbol.toLowerCase().includes(q)
        || (t.setup && t.setup.toLowerCase().includes(q))
        || (t.notes && t.notes.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [trades, q]);

  const matchedPosts = useMemo(() => {
    if (!q) return posts.slice(0, 3);
    return posts
      .filter((p) =>
        p.title.toLowerCase().includes(q)
        || p.tags.some((tag) => tag.toLowerCase().includes(q))
      )
      .slice(0, 4);
  }, [posts, q]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm pt-20 px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-line-strong bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search className="w-4 h-4 text-muted shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh trang, mã giao dịch, setup hoặc bài viết... (Esc để đóng)"
            className="w-full bg-transparent text-xs text-text outline-none placeholder:text-muted-2"
          />
          <kbd className="rounded border border-line bg-bg-soft px-1.5 py-0.5 text-[10px] font-mono text-muted">Ctrl+K</kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {/* Quick Action */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenAddTrade();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-accent hover:bg-accent-soft/20 transition-colors"
          >
            <span className="flex items-center gap-2">
              <PlusCircle className="w-4 h-4" />
              Thêm giao dịch mới
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {/* Navigation */}
          {matchedNav.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-muted">Điều hướng</div>
              <div className="space-y-0.5">
                {matchedNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-text hover:bg-surface-2 transition-colors"
                    >
                      <Icon className="w-4 h-4 text-muted" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Trades */}
          {matchedTrades.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-muted">Giao dịch</div>
              <div className="space-y-0.5">
                {matchedTrades.map((trade) => (
                  <button
                    key={trade.id}
                    type="button"
                    onClick={() => {
                      onSelectTrade(trade);
                      setOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs hover:bg-surface-2 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-text">{trade.symbol}</span>
                      <span className="text-[10px] text-muted">{trade.side} · {trade.date.slice(0, 10)}</span>
                      {trade.setup && <span className="text-[10px] text-accent truncate">{trade.setup}</span>}
                    </div>
                    <span className={`font-mono font-semibold ${trade.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {formatMoney(trade.pnl, true, activeAccount?.currency)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Blog Posts */}
          {matchedPosts.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-muted">Blog / Notes</div>
              <div className="space-y-0.5">
                {matchedPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      onNavigate('blog');
                      setOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-text hover:bg-surface-2 transition-colors"
                  >
                    <span className="truncate">{post.title}</span>
                    <span className="text-[10px] text-muted shrink-0 ml-2">{post.type}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
