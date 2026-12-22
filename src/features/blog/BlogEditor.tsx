import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { BlogPost, BlogPostFormData, BlogType } from '../../types/blog';
import { ImageRecord } from '../../types/trade';
import {
  MDXEditor,
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  CodeToggle,
  CreateLink,
  InsertCodeBlock,
  InsertImage,
  InsertTable,
  InsertThematicBreak,
  ListsToggle,
  MDXEditorMethods,
  StrikeThroughSupSubToggles,
  UndoRedo,
  codeBlockPlugin,
  headingsPlugin,
  imagePlugin,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  markdownShortcutPlugin,
  quotePlugin,
  tablePlugin,
  thematicBreakPlugin,
  toolbarPlugin,
} from '@mdxeditor/editor';
import { MarkdownRenderer } from '../../components/common/MarkdownRenderer';
import { useToast } from '../../hooks/useToast';
import { formatDateTime } from '../../utils/formatters';
import { compressImageFile } from '../../utils/imageCompressor';
import { blobToDataUrl, saveImage, deleteImage } from '../../db/imageRepository';
import {
  Save,
  Trash2,
  Plus,
  X,
  Image as ImageIcon,
  Check,
  Clock,
  ArrowLeft,
  Loader2,
  Eye,
  Edit3,
  Columns,
  Sparkles,
} from 'lucide-react';

interface BlogEditorProps {
  post: BlogPost | null;
  onSave: (data: BlogPostFormData) => Promise<void>;
  onCancel: () => void;
  onDelete: (id: string) => Promise<void>;
  loadImages: (refs: string[]) => Promise<ImageRecord[]>;
}

type EditorTab = 'edit' | 'preview' | 'split';

export const BlogEditor: React.FC<BlogEditorProps> = ({
  post,
  onSave,
  onCancel,
  onDelete,
  loadImages,
}) => {
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [type, setType] = useState<BlogType>('journal');
  const [tagsInput, setTagsInput] = useState('');
  const [content, setContent] = useState('');
  const [activeTab, setActiveTab] = useState<EditorTab>('edit');

  const [existingImages, setExistingImages] = useState<ImageRecord[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [isSaved, setIsSaved] = useState(true);
  const [saving, setSaving] = useState(false);

  const editorRef = useRef<MDXEditorMethods>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingImageUploadsRef = useRef(0);
  const postIdRef = useRef(post?.id || 'blog-temp');
  postIdRef.current = post?.id || 'blog-temp';

  const postKey = post ? post.id : 'new';

  const uploadImage = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      throw new Error(`Tệp ${file.name} không phải là hình ảnh`);
    }

    pendingImageUploadsRef.current += 1;
    setIsUploadingImage(true);

    try {
      const { blob, mimeType } = await compressImageFile(file, 1920, 0.85);
      const dataUrl = await blobToDataUrl(blob);
      const imageId = `img-blog-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const imageRecord: ImageRecord = {
        id: imageId,
        ownerType: 'blog',
        ownerId: postIdRef.current,
        name: file.name,
        mimeType,
        blob,
        dataUrl,
        createdAt: new Date().toISOString(),
      };

      await saveImage(imageRecord);
      setExistingImages((prev) => [...prev, imageRecord]);
      setIsSaved(false);
      return imageRecord;
    } finally {
      pendingImageUploadsRef.current -= 1;
      setIsUploadingImage(pendingImageUploadsRef.current > 0);
    }
  }, []);

  const handleEditorImageUpload = useCallback(async (file: File) => {
    const image = await uploadImage(file);
    return `/api/images/${image.id}`;
  }, [uploadImage]);

  const editorPlugins = useMemo(() => [
    headingsPlugin(),
    listsPlugin(),
    quotePlugin(),
    thematicBreakPlugin(),
    markdownShortcutPlugin(),
    linkPlugin(),
    linkDialogPlugin(),
    imagePlugin({
      imageUploadHandler: handleEditorImageUpload,
      disableImageResize: true,
      allowSetImageDimensions: false,
    }),
    tablePlugin(),
    codeBlockPlugin(),
    toolbarPlugin({
      toolbarClassName: 'blog-mdx-toolbar',
      toolbarContents: () => (
        <>
          <UndoRedo />
          <BlockTypeSelect />
          <BoldItalicUnderlineToggles options={['Bold', 'Italic']} />
          <StrikeThroughSupSubToggles options={['Strikethrough']} />
          <CodeToggle />
          <ListsToggle />
          <CreateLink />
          <InsertImage />
          <InsertTable />
          <InsertCodeBlock />
          <InsertThematicBreak />
        </>
      ),
    }),
  ], [handleEditorImageUpload]);

  // Sync editor state ONLY when switching to a different post ID
  useEffect(() => {
    if (post) {
      setTitle(post.title || '');
      setType(post.type || 'journal');
      setTagsInput((post.tags || []).join(', '));
      setContent(post.content || '');
      setIsSaved(true);

      // Load post images
      if (post.imageRefs && post.imageRefs.length > 0) {
        loadImages(post.imageRefs).then((imgs) => setExistingImages(imgs));
      } else {
        setExistingImages([]);
      }
    } else {
      // New post template
      setTitle('');
      setType('journal');
      setTagsInput('');
      setContent('');
      setIsSaved(false);
      setExistingImages([]);
    }
  }, [postKey, loadImages]);

  // Track modification
  const handleModify = () => {
    if (isSaved) setIsSaved(false);
  };

  // Word count & Char count
  const wordCount = React.useMemo(() => {
    const text = content.trim();
    return text ? text.split(/\s+/).filter(Boolean).length : 0;
  }, [content]);

  const charCount = content.length;

  const insertTextAtCursor = (textToInsert: string) => {
    editorRef.current?.focus();
    editorRef.current?.insertMarkdown(textToInsert);
    handleModify();
  };

  const handleInsertTemplate = () => {
    const tpl = `## 1. Bối cảnh & Cấu trúc Thị trường
- Khung thời gian: H4 / H1 / M15
- Xu hướng chính: Bullish / Bearish
- Vùng cản / FVG quan trọng:

## 2. Kế hoạch & Setup Giao dịch
- [ ] Quét thanh khoản (Liquidity Sweep)
- [ ] Xác nhận tín hiệu vào lệnh (CHoCH / Engulfing)
- [ ] Điểm Stop Loss & Take Profit an toàn

## 3. Quản trị Cảm xúc & Bài học
- Tâm lý trước khi bấm lệnh:
- Điều cần cải thiện cho lệnh kế tiếp:`;

    insertTextAtCursor(`\n\n${tpl}\n\n`);
  };

  // Save images locally and insert Markdown references at the editor selection.
  const processAndInsertImages = async (files: File[]) => {
    if (!files || files.length === 0) return;

    const tagsToInsert: string[] = [];

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        showToast(`Tệp ${file.name} không phải là hình ảnh`, 'warn');
        continue;
      }

      try {
        const image = await uploadImage(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').trim() || 'Biểu đồ phân tích';
        tagsToInsert.push(`![${cleanName}](/api/images/${image.id})`);
      } catch (err) {
        console.error(`Lỗi khi lưu ảnh ${file.name}:`, err);
        showToast(`Không thể lưu ảnh ${file.name} vào ổ cứng`, 'error');
      }
    }

    if (tagsToInsert.length > 0) {
      insertTextAtCursor(`\n\n${tagsToInsert.join('\n\n')}\n\n`);
      showToast(`Đã tải lên và chèn ${tagsToInsert.length} ảnh vào nội dung!`, 'success');
    }
  };

  // File input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    processAndInsertImages(Array.from(e.target.files));
    e.target.value = '';
  };

  const removeExistingImage = async (id: string) => {
    try {
      await deleteImage(id);
      setExistingImages((prev) => prev.filter((img) => img.id !== id));
      handleModify();
      showToast('Đã xóa ảnh khỏi ổ cứng', 'info');
    } catch (err) {
      console.error('Lỗi xóa ảnh:', err);
    }
  };

  // Re-insert image tag at cursor when clicking an existing thumbnail
  const reinsertImageAtCursor = (img: ImageRecord) => {
    const cleanName = img.name.replace(/\.[^/.]+$/, '').trim() || 'Biểu đồ';
    const tag = `\n\n![${cleanName}](/api/images/${img.id})\n\n`;
    insertTextAtCursor(tag);
    showToast(`Đã chèn thẻ ảnh vào vị trí con trỏ!`, 'info');
  };

  // Save handler
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (saving || isUploadingImage) return;

    if (!title.trim()) {
      showToast('Vui lòng nhập tiêu đề bài viết', 'error');
      return;
    }

    try {
      setSaving(true);
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      await onSave({
        id: post?.id,
        title: title.trim(),
        type,
        tags,
        content,
        existingImages,
        newImages: [],
      });

      setIsSaved(true);
      showToast('Đã lưu bài viết thành công!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Không thể lưu bài viết', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Keyboard shortcut Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <>
      <div
        className="flex flex-col h-full bg-surface border border-line rounded-xl p-5 shadow-sm space-y-4 overflow-y-auto"
      >
        {/* Editor Topbar: Title input + Save/Cancel/Delete buttons */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-muted hover:text-text transition-colors"
              title="Quay lại chế độ xem bài viết"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                handleModify();
              }}
              placeholder="Tiêu đề bài viết, phân tích hoặc nhật ký..."
              className="w-full text-lg sm:text-xl font-bold text-text bg-transparent border-0 border-b border-transparent focus:border-accent outline-none px-1 py-1 tracking-tight placeholder:text-muted-2"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            {/* Uploading / Save Status Badge */}
            <div className="flex items-center gap-1 text-[11px] font-semibold text-muted mr-1">
              {isUploadingImage ? (
                <span className="text-accent flex items-center gap-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang lưu ảnh...
                </span>
              ) : isSaved ? (
                <span className="text-profit flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Đã lưu
                </span>
              ) : (
                <span className="text-amber flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Chưa lưu
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 text-xs font-semibold text-muted hover:text-text rounded-lg hover:bg-surface-2 transition-colors border border-line"
            >
              Hủy / Xem bài
            </button>

            {post && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Xóa bài viết "${post.title}"? Tất cả ảnh liên quan cũng sẽ bị xóa khỏi ổ cứng.`)) {
                    onDelete(post.id);
                  }
                }}
                className="p-2 text-muted hover:text-loss rounded-lg hover:bg-surface-2 border border-line transition-colors"
                title="Xóa bài viết"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              disabled={saving || isUploadingImage}
              onClick={() => handleSave()}
              className="flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-bg font-bold py-1.5 px-4 rounded-lg text-xs shadow-sm transition-all disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Đang lưu...' : 'Lưu bài (Ctrl+S)'}</span>
            </button>
          </div>
        </div>

        {/* Metadata Controls: Type + Tags */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-muted uppercase tracking-wider mb-1">
              Loại bài viết
            </label>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as BlogType);
                handleModify();
              }}
              className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-1.5 text-xs text-text outline-none font-medium"
            >
              <option value="journal">Nhật ký (Journal)</option>
              <option value="analysis">Phân tích (Analysis)</option>
              <option value="strategy">Chiến lược (Strategy)</option>
              <option value="lesson">Bài học (Lesson)</option>
              <option value="blog">Blog / Bài viết tự do</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-muted uppercase tracking-wider mb-1">
              Tags phân loại (phân tách bằng dấu phẩy)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => {
                setTagsInput(e.target.value);
                handleModify();
              }}
              placeholder="EURUSD, SMC, TâmLý, FVG, TinTức..."
              className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-1.5 text-xs text-text outline-none"
            />
          </div>
        </div>

        {/* View Mode Switcher: Soạn thảo / Xem trước / Song song */}
        <div className="flex items-center justify-between border-b border-line pb-2">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-bg-soft border border-line">
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                activeTab === 'edit'
                  ? 'bg-surface-2 text-accent shadow-sm'
                  : 'text-muted hover:text-text'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Soạn thảo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                activeTab === 'preview'
                  ? 'bg-surface-2 text-accent shadow-sm'
                  : 'text-muted hover:text-text'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem trước</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('split')}
              className={`hidden md:flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                activeTab === 'split'
                  ? 'bg-surface-2 text-accent shadow-sm'
                  : 'text-muted hover:text-text'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Song song</span>
            </button>
          </div>

          <div className="text-[11px] text-muted">
            Nhấn <kbd className="px-1.5 py-0.5 bg-surface-2 rounded border border-line text-accent font-mono">Ctrl+V</kbd> để dán ảnh trực tiếp vào bài
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {activeTab !== 'preview' && (
            <button
              type="button"
              onClick={handleInsertTemplate}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent-soft/70 hover:bg-accent-soft border border-accent-border/60 text-accent transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Chèn mẫu phân tích
            </button>
          )}
          <p className="text-[11px] text-muted">
            Dán hoặc kéo ảnh vào vùng soạn thảo để tải lên và chèn tự động.
          </p>
        </div>

        <div className={`min-h-[380px] ${activeTab === 'split' ? 'grid grid-cols-1 md:grid-cols-2 gap-3' : 'flex flex-col'}`}>
          <div className={`${activeTab === 'preview' ? 'hidden' : 'flex-1'} min-h-[380px]`}>
            <MDXEditor
              key={postKey}
              ref={editorRef}
              markdown={post?.content || ''}
              plugins={editorPlugins}
              onChange={(markdown, initialMarkdownNormalize) => {
                setContent(markdown);
                if (!initialMarkdownNormalize) handleModify();
              }}
              onError={({ error, source }) => {
                console.error('Lỗi phân tích Markdown trong Blog Editor:', { error, source });
                showToast('Không thể phân tích một phần nội dung Markdown', 'error');
              }}
              spellCheck
              className="mdxeditor-full-height blog-mdx-editor h-full min-h-[380px] overflow-hidden rounded-xl border border-line/60 bg-bg-soft"
              contentEditableClassName="blog-mdx-content"
            />
          </div>

          {activeTab !== 'edit' && (
            <div className={`min-h-[380px] overflow-y-auto rounded-xl border border-line/60 bg-bg-soft p-5 sm:p-7 ${activeTab === 'preview' ? 'flex-1' : ''}`}>
              <MarkdownRenderer content={content} />
            </div>
          )}
        </div>

        {/* Attached Images & Quick Re-insert Strip */}
        <div className="border-t border-line pt-3 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-text block">
                Hình ảnh đã lưu ({existingImages.length}) — Bấm vào ảnh để chèn tại vị trí con trỏ
              </span>
              <span className="text-[10px] text-muted">
                Dán ảnh (Ctrl+V), kéo ảnh vào vùng soạn thảo hoặc bấm "Thêm ảnh".
              </span>
            </div>

            <button
              type="button"
              disabled={isUploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-2 hover:bg-surface-3 border border-line text-text transition-colors disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm ảnh
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {existingImages.map((img) => (
              <div
                key={img.id}
                onClick={() => reinsertImageAtCursor(img)}
                className="relative group rounded-lg overflow-hidden border border-line bg-bg aspect-video cursor-pointer hover:border-accent transition-all shadow-sm"
                title="Bấm để chèn lại thẻ ảnh này vào vị trí con trỏ chuột trong bài viết"
              >
                <img
                  src={img.dataUrl || `/api/images/${img.id}`}
                  alt={img.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback to direct API if dataUrl failed
                    e.currentTarget.src = `/api/images/${img.id}`;
                  }}
                />
                <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[9px] text-accent p-0.5 text-center font-bold truncate">
                  + Chèn vào bài
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeExistingImage(img.id);
                  }}
                  className="absolute top-1 right-1 p-1 rounded bg-surface/90 text-loss backdrop-blur-sm hover:text-text transition-colors"
                  title="Xóa ảnh này"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {existingImages.length === 0 && (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="col-span-full border border-dashed border-line rounded-lg p-3 text-center cursor-pointer hover:border-line-strong transition-colors flex items-center justify-center gap-2 text-xs text-muted"
              >
                <ImageIcon className="w-4 h-4 text-accent" />
                <span>Bấm để chọn ảnh hoặc dán ảnh trực tiếp vào vùng soạn thảo</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer info: Word count & Updated date */}
        <div className="flex items-center justify-between text-[11px] text-muted-2 border-t border-line pt-2.5">
          <div className="flex items-center gap-3">
            <span>
              <strong className="text-text font-mono">{wordCount}</strong> từ
            </span>
            <span>·</span>
            <span>
              <strong className="text-text font-mono">{charCount}</strong> ký tự
            </span>
          </div>

          {post?.updatedAt && (
            <div>
              Cập nhật lần cuối: {formatDateTime(post.updatedAt)}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
