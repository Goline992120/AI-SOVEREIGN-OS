/**
 * Utility helpers for cleaning raw Markdown syntax in UI snippets / speech
 * and copying text safely across modern browsers & sandboxed iframes.
 */

export function stripRawMarkdown(input: string): string {
  if (!input) return '';
  return input
    .replace(/\r\n/g, '\n')
    // Replace fenced code markers while preserving the inner snippet
    .replace(/```[\w-]*\n?/g, '')
    .replace(/```/g, '')
    // Markdown links [label](url) -> label (url) or label
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1 ($2)')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    // Headings ### Title -> Title
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    // Blockquotes > quote -> quote
    .replace(/^\s{0,3}>\s?/gm, '')
    // Unordered bullets * item or - item -> • item
    .replace(/^\s*[-*+]\s+/gm, '• ')
    // Bold / italic wrappers (**text**, __text__, *text*)
    .replace(/\*\*\*(.*?)\*\*\*/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    // Inline code backticks
    .replace(/`([^`\n]+)`/g, '$1')
    // Remove stray unmatched markdown emphasis markers
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/~~/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for sandboxed iframes without clipboard permission
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
