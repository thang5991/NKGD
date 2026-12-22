import React, { useState, useMemo } from 'react';
import { BlogPost, BlogType } from '../../types/blog';
import { formatDate } from '../../utils/formatters';
import { Search, Plus, Image as ImageIcon } from 'lucide-react';

interface BlogListProps {
  posts: BlogPost[];
  selectedPostId: string | null;
  onSelectPost: (id: string) => void;
  onNewPost: () => void;
}

export const typeLabelMap: Record<BlogType, string> = {
  journal: 'Nhật ký',
  analysis: 'Phân tích',
  strategy: 'Chiến lược',
  lesson: 'Bài học',
  blog: 'Blog',
};

export const BlogList: React.FC<BlogListProps> = ({
  posts,
  selectedPostId,
  onSelectPost,
  onNewPost,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');

  const types: { id: string; label: string }[] = [
    { id: 'all', label: 'Tất cả' },
    { id: 'journal', label: 'Nhật ký' },
    { id: 'analysis', label: 'Phân tích' },
    { id: 'strategy', label: 'Chiến lược' },
    { id: 'lesson', label: 'Bài học' },
    { id: 'blog', label: 'Blog' },
  ];

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q));

      const matchType = selectedType === 'all' || p.type === selectedType;

      return matchSearch && matchType;
    });
  }, [posts, searchTerm, selectedType]);

  return (
    <div className="flex flex-col h-full bg-surface border border-line rounded-xl overflow-hidden shadow-sm">
      {/* Header with Title & + New Button */}
      <div className="p-4 border-b border-line/60 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-text tracking-tight">Blog & Ghi chú</h3>
          <p className="text-[10px] text-muted">{posts.length} bài viết đã lưu</p>
        </div>

        <button
          onClick={onNewPost}
          className="flex items-center gap-1 bg-accent hover:bg-accent-hover text-bg font-bold py-1.5 px-3 rounded-lg text-xs shadow-sm transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Bài mới</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-line/50 space-y-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tiêu đề, tag, nội dung..."
            className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg pl-8 pr-3 py-1.5 text-xs text-text outline-none"
          />
        </div>

        {/* Type Filter Pills */}
        <div role="group" aria-label="Lọc bài viết theo loại" className="flex flex-wrap gap-x-4 border-b border-line/50">
          {types.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedType(t.id)}
              aria-pressed={selectedType === t.id}
              className={`shrink-0 whitespace-nowrap border-b-2 px-0.5 py-1.5 text-[10px] font-medium transition-colors ${
                selectedType === t.id
                  ? 'border-accent text-text'
                  : 'border-transparent text-muted hover:text-text'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Post Items Scroll */}
      <div className="flex-1 overflow-y-auto px-1.5">
        {filteredPosts.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted">
            {posts.length === 0
              ? 'Chưa có bài viết nào. Hãy tạo bài viết đầu tiên!'
              : 'Không tìm thấy bài viết phù hợp.'}
          </div>
        ) : (
          filteredPosts.map((post) => {
            const isSelected = post.id === selectedPostId;
            const snippet = post.content
              .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
              .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
              .replace(/[#*`>]/g, '')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 100);

            return (
              <button
                type="button"
                key={post.id}
                onClick={() => onSelectPost(post.id)}
                aria-pressed={isSelected}
                className={`group flex w-full items-start gap-3 border-b border-line/50 border-l-2 px-3 py-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-l-accent bg-accent-soft/15'
                    : 'border-l-transparent hover:bg-surface-2/45'
                }`}
              >
                {post.imageRefs?.[0] && (
                  <img
                    src={`/api/images/${post.imageRefs[0]}`}
                    alt=""
                    loading="lazy"
                    onError={(event) => event.currentTarget.classList.add('hidden')}
                    className="mt-1 h-14 w-[4.5rem] shrink-0 rounded-md object-cover"
                  />
                )}

                <span className="min-w-0 flex-1">
                  <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-accent/90">
                    {typeLabelMap[post.type] || 'Nhật ký'}
                  </span>
                  <span className="block line-clamp-2 text-[13px] font-semibold leading-snug text-text">
                    {post.title || 'Không tiêu đề'}
                  </span>
                  <span className="mt-1 block line-clamp-2 text-[11px] leading-relaxed text-muted">
                    {snippet || 'Nội dung trống...'}
                  </span>

                  {post.tags && post.tags.length > 0 && (
                    <span className="mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5">
                      {post.tags.slice(0, 2).map((tag, idx) => (
                        <span key={idx} className="text-[9px] text-muted-2">#{tag}</span>
                      ))}
                      {post.tags.length > 2 && (
                        <span className="text-[9px] text-muted-2">+{post.tags.length - 2}</span>
                      )}
                    </span>
                  )}

                  <span className="mt-2 flex items-center gap-2 text-[10px] text-muted-2">
                    {post.imageRefs && post.imageRefs.length > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <ImageIcon className="h-3 w-3 text-accent" />
                        {post.imageRefs.length}
                      </span>
                    )}
                    <span>{formatDate(post.updatedAt || post.createdAt)}</span>
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
