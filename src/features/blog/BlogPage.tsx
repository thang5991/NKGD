import React, { useState, useMemo } from 'react';
import { useBlog } from '../../hooks/useBlog';
import { BlogList } from './BlogList';
import { BlogEditor } from './BlogEditor';
import { BlogView } from './BlogView';
import { BlogPostFormData } from '../../types/blog';
import { PlusCircle, BookOpen, ArrowLeft, CalendarCheck } from 'lucide-react';
import { useTrades } from '../../hooks/useTrades';
import { useAccounts } from '../../hooks/useAccounts';
import { computeTradeStats } from '../../utils/dashboardAnalytics';
import { formatMoney, formatR } from '../../utils/formatters';
import { useToast } from '../../hooks/useToast';
import { COMPLIANCE_RULES } from '../../utils/compliance';

export const BlogPage: React.FC = () => {
  const { posts, loading, savePostWithImages, removePost, loadPostImages } = useBlog();
  const { trades } = useTrades();
  const { activeAccount } = useAccounts();
  const { showToast } = useToast();

  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [showMobilePane, setShowMobilePane] = useState(false);

  // Active selected post
  const activePost = useMemo(() => {
    if (isCreatingNew) return null;
    if (!selectedPostId && posts.length > 0) {
      return posts[0];
    }
    return posts.find((p) => p.id === selectedPostId) || null;
  }, [posts, selectedPostId, isCreatingNew]);

  const handleSelectPost = (id: string) => {
    setIsCreatingNew(false);
    setIsEditing(false); // Default to clean view mode
    setSelectedPostId(id);
    setShowMobilePane(true);
  };

  const handleNewPost = () => {
    setIsCreatingNew(true);
    setIsEditing(true); // Edit mode for new post
    setSelectedPostId(null);
    setShowMobilePane(true);
  };

  const handleGenerateWeeklyReview = async () => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const weekTrades = trades.filter((trade) => {
      const timestamp = new Date(trade.date).getTime();
      return Number.isFinite(timestamp) && timestamp >= start.getTime() && timestamp <= now.getTime();
    });
    const stats = computeTradeStats(weekTrades);
    const currency = activeAccount?.currency || 'USD';
    const sorted = [...weekTrades].sort((a, b) => b.pnl - a.pnl);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    const unreviewed = weekTrades.filter((trade) => !trade.complianceReviewed);
    const repeatedMistakes = COMPLIANCE_RULES.map((rule) => ({
      label: rule.violationLabel,
      count: weekTrades.filter((trade) => trade.complianceReviewed && (trade.violatedRules || []).includes(rule.id)).length,
    })).filter((mistake) => mistake.count > 1).sort((a, b) => b.count - a.count);
    const tradeLessons = weekTrades
      .filter((trade) => trade.notes?.trim() && (trade.result === 'loss' || (trade.violatedRules || []).length > 0))
      .slice(0, 5)
      .map((trade) => `- **${trade.symbol} · ${trade.side}:** ${trade.notes?.trim().replace(/\s+/g, ' ').slice(0, 220)}`);
    const lessonPosts = posts
      .filter((post) => {
        if (post.type !== 'lesson') return false;
        const timestamp = new Date(post.updatedAt || post.createdAt).getTime();
        return Number.isFinite(timestamp) && timestamp >= start.getTime() && timestamp <= now.getTime();
      })
      .slice(0, 5)
      .map((post) => `- **${post.title}:** ${(post.content || '').replace(/[#*_`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 220)}`);
    const formatDay = (date: Date) => (
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    );
    const todayLabel = formatDay(now);

    const markdown = [
      `## Tổng kết 7 ngày (${formatDay(start)} → ${todayLabel})`,
      '',
      `- **Tài khoản:** ${activeAccount?.name || 'Mặc định'} (${currency})`,
      `- **Tổng số lệnh:** ${stats.totalTrades} (${stats.wins} Thắng / ${stats.losses} Thua / ${stats.be} Hòa)`,
      `- **Win Rate:** ${stats.winRate}% · **Profit Factor:** ${stats.profitFactor === Infinity ? '∞' : stats.profitFactor}`,
      `- **Tổng P&L:** ${formatMoney(stats.totalPnl, true, currency)} · **Avg R:** ${formatR(stats.avgR)}`,
      '',
      '### Lệnh nổi bật',
      best ? `- **Tốt nhất:** ${best.symbol} (${best.side}) → ${formatMoney(best.pnl, true, currency)} (${formatR(best.rMultiple)})` : '- Chưa có dữ liệu',
      worst && worst.pnl < 0 ? `- **Cần rút kinh nghiệm:** ${worst.symbol} (${worst.side}) → ${formatMoney(worst.pnl, true, currency)} (${formatR(worst.rMultiple)})` : '',
      '',
      `### Lệnh chưa review (${unreviewed.length})`,
      ...(unreviewed.length > 0
        ? unreviewed.slice(0, 10).map((trade) => `- ${trade.date?.slice(0, 10) || 'Không rõ ngày'} · ${trade.symbol} ${trade.side} · ${formatMoney(trade.pnl, true, currency)}`)
        : [weekTrades.length > 0 ? '- Đã review tất cả lệnh trong kỳ.' : '- Không có lệnh trong kỳ.']),
      ...(unreviewed.length > 10 ? [`- Còn ${unreviewed.length - 10} lệnh chưa liệt kê.`] : []),
      '',
      '### Lỗi lặp lại',
      ...(repeatedMistakes.length > 0
        ? repeatedMistakes.slice(0, 5).map((mistake) => `- **${mistake.label}:** ${mistake.count} lần`)
        : ['- Không ghi nhận lỗi nào lặp lại trong kỳ.']),
      '',
      '### Bài học đã ghi nhận',
      ...(tradeLessons.length > 0 || lessonPosts.length > 0
        ? [...tradeLessons, ...lessonPosts].slice(0, 8)
        : ['- Chưa có ghi chú bài học từ lệnh lỗ/vi phạm hoặc bài viết Lesson trong kỳ.']),
      '',
      '### Bài học & Kế hoạch tuần tới',
      '1. Điều làm tốt nhất tuần này:',
      '2. Lỗi cần loại bỏ ngay:',
      '3. Mục tiêu trọng tâm tuần tới:',
    ].filter(Boolean).join('\n');

    const saved = await savePostWithImages({
      title: `Weekly Review — ${todayLabel}`,
      type: 'journal',
      tags: ['weekly-review', activeAccount?.name || 'trading'],
      content: markdown,
    });
    setIsCreatingNew(false);
    setIsEditing(true);
    setSelectedPostId(saved.id);
    setShowMobilePane(true);
    showToast('Đã tạo nháp Weekly Review từ dữ liệu giao dịch tuần qua!', 'success');
  };

  const handleStartEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (isCreatingNew) {
      setIsCreatingNew(false);
      setIsEditing(false);
      if (posts.length > 0) {
        setSelectedPostId(posts[0].id);
      }
    } else {
      setIsEditing(false);
    }
  };

  const handleSave = async (data: BlogPostFormData) => {
    const saved = await savePostWithImages(data);
    setIsCreatingNew(false);
    setIsEditing(false); // Switch to clean reading view after saving
    setSelectedPostId(saved.id);
  };

  const handleDelete = async (id: string) => {
    await removePost(id);
    setSelectedPostId(null);
    setIsCreatingNew(false);
    setIsEditing(false);
    setShowMobilePane(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted text-xs">
        Đang tải danh sách bài viết...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-140px)] min-h-[620px]">
      {/* Left List Column (4 cols on lg) */}
      <div
        className={`lg:col-span-4 h-full ${
          showMobilePane ? 'hidden lg:block' : 'block'
        }`}
      >
        <BlogList
          posts={posts}
          selectedPostId={activePost?.id || (isCreatingNew ? 'new' : null)}
          onSelectPost={handleSelectPost}
          onNewPost={handleNewPost}
        />
        <button
          type="button"
          onClick={() => void handleGenerateWeeklyReview()}
          className="mt-2.5 w-full flex items-center justify-center gap-2 rounded-xl border border-accent-border bg-accent-soft/15 px-3 py-2 text-xs font-semibold text-accent hover:bg-accent-soft/25 transition-colors"
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Tạo Weekly Review tự động</span>
        </button>
      </div>

      {/* Right Content Column (8 cols on lg): View vs Edit */}
      <div
        className={`lg:col-span-8 h-full flex flex-col ${
          !showMobilePane && posts.length > 0 ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {/* Mobile Back Button */}
        <div className="lg:hidden mb-2">
          <button
            onClick={() => setShowMobilePane(false)}
            className="flex items-center gap-1.5 text-xs text-muted hover:text-text px-2 py-1 rounded bg-surface border border-line"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại danh sách</span>
          </button>
        </div>

        {isEditing ? (
          /* EDIT MODE: Only shown when creating new or clicking "Chỉnh sửa" */
          <div className="flex-1 overflow-y-auto">
            <BlogEditor
              post={isCreatingNew ? null : activePost}
              onSave={handleSave}
              onCancel={handleCancelEdit}
              onDelete={handleDelete}
              loadImages={loadPostImages}
            />
          </div>
        ) : activePost ? (
          /* VIEW MODE: Clean, elegant reading mode without editor clutter */
          <div className="flex-1 overflow-y-auto">
            <BlogView
              post={activePost}
              onEdit={handleStartEdit}
              onDelete={handleDelete}
              onNewPost={handleNewPost}
              loadImages={loadPostImages}
            />
          </div>
        ) : (
          /* Empty State */
          <div className="flex-1 bg-surface border border-line rounded-xl p-8 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="w-14 h-14 rounded-full bg-accent-soft text-accent flex items-center justify-center mb-4">
              <BookOpen className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-text mb-1">Chưa có bài viết nào</h3>
            <p className="text-xs text-muted max-w-sm mb-5 leading-relaxed">
              Tạo bài viết mới để lưu trữ phân tích kỹ thuật, chiến lược, nhật ký tâm lý và đính kèm hình ảnh biểu đồ trực tiếp vào nội dung.
            </p>
            <button
              onClick={handleNewPost}
              className="flex items-center gap-2 bg-accent hover:bg-accent-hover text-bg font-bold py-2.5 px-5 rounded-lg text-xs shadow-sm transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Tạo bài viết mới</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
