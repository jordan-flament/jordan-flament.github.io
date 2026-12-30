/**
 * Lightweight, safe Markdown-to-HTML renderer (zero dependencies).
 * Escapes raw HTML to prevent injection, then formats headings, lists,
 * blockquotes, images, links, bold, italic, and inline code.
 */

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveUrl(url, assetResolver) {
  const cleaned = String(url || '').trim();
  if (/^(https?:|mailto:|tel:|#)/i.test(cleaned)) return cleaned;
  return assetResolver ? assetResolver(cleaned) : cleaned;
}

function renderInline(raw, assetResolver) {
  let out = escapeHtml(raw);

  // Images: ![alt](src)
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, src) => {
    const safeSrc = escapeHtml(resolveUrl(src, assetResolver));
    return `<img src="${safeSrc}" alt="${alt}" loading="lazy" data-lightbox="${safeSrc}" data-caption="${alt}">`;
  });

  // Links: [text](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
    const safeHref = escapeHtml(resolveUrl(href, assetResolver));
    const isExternal = /^https?:/i.test(href);
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${safeHref}"${attrs}>${label}</a>`;
  });

  // Inline code
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold + italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');

  return out;
}

export function renderMarkdown(markdown, assetResolver) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      closeLists();
      continue;
    }

    // Standalone image line
    const imgOnly = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgOnly) {
      closeLists();
      const src = escapeHtml(resolveUrl(imgOnly[2], assetResolver));
      const alt = escapeHtml(imgOnly[1]);
      html.push(`<img src="${src}" alt="${alt}" loading="lazy" data-lightbox="${src}" data-caption="${alt}">`);
      continue;
    }

    // Headings
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      closeLists();
      const level = Math.min(4, Math.max(2, heading[1].length));
      html.push(`<h${level}>${renderInline(heading[2], assetResolver)}</h${level}>`);
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      closeLists();
      html.push(`<blockquote>${renderInline(line.slice(2), assetResolver)}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul>');
        inUl = true;
      }
      html.push(`<li>${renderInline(line.replace(/^[-*]\s+/, ''), assetResolver)}</li>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol>');
        inOl = true;
      }
      html.push(`<li>${renderInline(line.replace(/^\d+\.\s+/, ''), assetResolver)}</li>`);
      continue;
    }

    // Paragraph
    closeLists();
    html.push(`<p>${renderInline(line, assetResolver)}</p>`);
  }

  closeLists();
  return html.join('\n');
}
