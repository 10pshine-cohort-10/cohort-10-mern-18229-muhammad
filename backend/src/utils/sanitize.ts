import sanitizeHtml from 'sanitize-html';

/**
 * Rich text arrives from the editor as HTML. Strip anything that could run
 * script (tags, event handlers, javascript: URLs) but keep normal formatting.
 */
export const sanitizeNoteHtml = (html: string): string =>
  sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'mark', 'code', 'pre',
      'blockquote', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'a', 'hr', 'span',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      span: ['style'],
      p: ['style'],
    },
    allowedStyles: {
      '*': { 'text-align': [/^(left|right|center|justify)$/] },
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }),
    },
  });
