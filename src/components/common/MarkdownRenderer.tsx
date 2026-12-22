import React, { useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Lightbox } from './Lightbox';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);

  if (!content || !content.trim()) {
    return <p className="text-sm italic text-muted">Chưa có nội dung...</p>;
  }

  const components: Components = {
    h1: ({ children }) => (
      <h1 className="mb-4 mt-8 border-b border-line/50 pb-2.5 text-2xl font-bold tracking-tight text-text first:mt-0">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2 className="mb-2.5 mt-7 text-lg font-semibold tracking-tight text-text">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mb-2 mt-5 text-base font-semibold text-text">{children}</h3>
    ),
    p: ({ children }) => (
      <p className="mb-4 text-sm leading-7 text-text/95">{children}</p>
    ),
    a: ({ href, children }) => {
      const opensNewTab = href?.startsWith('http://') || href?.startsWith('https://') || href?.startsWith('//');
      return (
        <a
          href={href}
          target={opensNewTab ? '_blank' : undefined}
          rel={opensNewTab ? 'noopener noreferrer' : undefined}
          className="font-medium text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
        >
          {children}
        </a>
      );
    },
    ul: ({ children }) => <ul className="mb-5 ml-5 list-disc space-y-1.5 text-sm leading-7 text-text marker:text-accent">{children}</ul>,
    ol: ({ children }) => <ol className="mb-5 ml-5 list-decimal space-y-1.5 text-sm leading-7 text-text marker:font-semibold marker:text-accent">{children}</ol>,
    li: ({ children }) => <li className="pl-1">{children}</li>,
    blockquote: ({ children }) => (
      <blockquote className="my-5 rounded-r-lg border-l-2 border-line-strong bg-surface-2/45 px-4 py-3 text-sm leading-7 text-muted-2 [&>p:last-child]:mb-0">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-8 border-line/70" />,
    img: ({ src, alt }) => {
      if (!src) return null;
      const title = alt || 'Hình ảnh';
      return (
        <button
          type="button"
          onClick={() => setLightboxImage({ url: src, title })}
          aria-label={`Mở ảnh: ${title}`}
          className="my-3 inline-flex max-w-full cursor-zoom-in flex-col overflow-hidden rounded-xl border border-line/60 bg-surface/70 text-left shadow-sm transition hover:border-accent/60"
        >
          <img src={src} alt={alt || ''} loading="lazy" className="max-h-[560px] max-w-full object-contain" />
          {alt && <span className="px-3 py-2 text-xs text-muted">{alt}</span>}
        </button>
      );
    },
    pre: ({ children }) => (
      <pre className="my-5 overflow-x-auto rounded-lg border border-line/60 bg-bg/70 p-4 text-[13px] leading-6 text-text shadow-sm">
        {children}
      </pre>
    ),
    code: ({ className: codeClassName, children }) => (
      <code className={codeClassName ? 'font-mono text-[0.9em]' : 'rounded-md border border-line/50 bg-surface-2 px-1.5 py-0.5 font-mono text-[0.9em] text-accent'}>
        {children}
      </code>
    ),
    table: ({ children }) => (
      <div className="my-5 overflow-x-auto rounded-lg border border-line/60">
        <table className="w-full border-collapse text-left text-[13px]">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className="bg-surface-2/80 text-text">{children}</thead>,
    th: ({ children }) => <th className="border-b border-line/70 px-3 py-2.5 font-semibold">{children}</th>,
    td: ({ children }) => <td className="border-b border-line/50 px-3 py-2.5 text-muted-2">{children}</td>,
    input: ({ checked, type }) => type === 'checkbox'
      ? <input type="checkbox" checked={Boolean(checked)} readOnly className="mr-2 accent-[rgb(var(--accent))]" />
      : null,
  };

  return (
    <article className={`markdown-article mx-auto w-full max-w-3xl ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
      <Lightbox
        isOpen={!!lightboxImage}
        onClose={() => setLightboxImage(null)}
        imageUrl={lightboxImage?.url || ''}
        title={lightboxImage?.title || 'Hình ảnh'}
      />
    </article>
  );
};
