import React from 'react';
import { LogOut, Menu, Moon, Plus, RefreshCw, Sun, WalletCards } from 'lucide-react';
import { ActiveView } from './Sidebar';
import { useAccounts } from '../../hooks/useAccounts';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

interface HeaderProps {
  activeView: ActiveView;
  onOpenMobileNav: () => void;
  onOpenAddModal: () => void;
  onRefresh?: () => Promise<void>;
  isRefreshing?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onOpenMobileNav,
  onOpenAddModal,
  onRefresh,
  isRefreshing = false,
}) => {
  const { accounts, activeAccount, activeAccountId, setActiveAccountId } = useAccounts();
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const viewTitles: Record<ActiveView, { title: string; subtitle: string }> = {
    dashboard: {
      title: 'Dashboard Tổng quan',
      subtitle: 'Hiệu suất giao dịch và đường cong tăng trưởng vốn',
    },
    calendar: {
      title: 'Calendar P&L',
      subtitle: 'Xem lợi nhuận/thua lỗ theo ngày, tuần và tháng',
    },
    economic: {
      title: 'Economic Calendar',
      subtitle: 'Theo dõi phiên giao dịch và các sự kiện kinh tế quan trọng',
    },
    trades: {
      title: 'Nhật ký giao dịch',
      subtitle: 'Lịch sử vào lệnh, tỷ lệ R:R và bài học từng lệnh',
    },
    'add-trade': {
      title: 'Thêm giao dịch mới',
      subtitle: 'Ghi lại chi tiết lệnh giao dịch cùng biểu đồ phân tích',
    },
    blog: {
      title: 'Blog / Notes',
      subtitle: 'Hệ thống tri thức giao dịch, phân tích chiến lược và bài học',
    },
    calculator: {
      title: 'Lot & Position Size Calculator',
      subtitle: 'Tính khối lượng vào lệnh theo Pip Value chuẩn Forex & Crypto',
    },
    settings: {
      title: 'Tài khoản & Dữ liệu',
      subtitle: 'Quản lý tài khoản giao dịch, backup và bộ nhớ local',
    },
  };

  const current = viewTitles[activeView] || {
    title: 'Trading Journal',
    subtitle: 'Nhật ký giao dịch cá nhân',
  };

  return (
    <header className="glass-header mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 border-b border-line/60 py-3 sm:mb-6 sm:flex sm:justify-between sm:gap-3 sm:py-4">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          onClick={onOpenMobileNav}
          className="p-2 md:hidden text-muted hover:text-text rounded-lg hover:bg-surface border border-line"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="truncate text-base font-bold tracking-tight text-text sm:text-xl md:text-2xl">{current.title}</h1>
          </div>
          <p className="hidden sm:block text-xs text-muted mt-1">{current.subtitle}</p>
        </div>
      </div>

      <div className="order-2 flex shrink-0 items-center gap-1 sm:order-3 sm:gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-surface hover:text-text"
          title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button type="button" onClick={() => void logout()} className="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-surface hover:text-loss" title="Khóa và đăng xuất" aria-label="Khóa và đăng xuất">
          <LogOut className="h-4 w-4" />
        </button>

        <button
          onClick={onOpenAddModal}
          className="flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-2 text-xs font-bold text-bg shadow-sm transition-all hover:bg-accent-hover sm:px-3.5"
          title="Giao dịch mới"
          aria-label="Giao dịch mới"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Giao dịch mới</span>
          <span className="sm:hidden">Thêm</span>
        </button>
      </div>

      <div className="col-span-2 order-3 flex items-center gap-1.5 sm:order-2 sm:ml-auto sm:col-auto">
        <label className="relative flex min-w-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 text-xs">
          <WalletCards className="h-4 w-4 shrink-0 text-accent" />
          <span className="sr-only">Tài khoản giao dịch</span>
          <select
            value={activeAccountId}
            onChange={(event) => setActiveAccountId(event.target.value)}
            className="w-[110px] bg-transparent font-semibold text-text outline-none sm:w-auto sm:max-w-[180px]"
            title={activeAccount ? `${activeAccount.name} · ${activeAccount.currency}` : 'Chọn tài khoản'}
          >
            {accounts.filter((account) => !account.archived).map((account) => (
              <option key={account.id} value={account.id} className="bg-surface text-text">
                {account.name} · {account.currency}
              </option>
            ))}
          </select>
        </label>

        {onRefresh && (
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={isRefreshing}
            className="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-surface hover:text-text disabled:cursor-wait disabled:opacity-60"
            title={isRefreshing ? 'Đang làm mới dữ liệu' : 'Làm mới dữ liệu'}
            aria-label={isRefreshing ? 'Đang làm mới dữ liệu' : 'Làm mới dữ liệu'}
            aria-busy={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>
    </header>
  );
};
