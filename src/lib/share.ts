// Share links keep the compose file in the URL fragment (#c=…). Browsers never send the fragment
// to a server, so a shared link still keeps the file on the reader's machine.
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { MAX_COMPOSE_BYTES } from './compose';
import type { Report } from './types';

/** Longer links break in chat apps and some browsers; past this the demo warns instead. */
export const MAX_SHARE_CHARS = 8000;

export function encodeShare(text: string): { hash: string; ok: boolean } {
  const hash = '#c=' + compressToEncodedURIComponent(text);
  return { hash, ok: hash.length <= MAX_SHARE_CHARS };
}

export function decodeShare(hash: string): string | null {
  // Only links this page could have made: short, and expanding to no more than a compose file may be.
  if (hash.length > MAX_SHARE_CHARS) return null;
  const m = /^#c=([A-Za-z0-9+\-$]+)$/.exec(hash);
  if (!m) return null;
  const text = decompressFromEncodedURIComponent(m[1]);
  return text && text.length <= MAX_COMPOSE_BYTES ? text : null;
}

// Anything that looks like a credential in the raw text, whatever the YAML says: a key named
// like a password with a literal value, or a URL with a user and password.
const RAW_SECRET = /(pass(word)?|pwd|secret|token|api[_-]?key|private[_-]?key)\w*["']?\s*[:=]\s*["']?(?!\$\{|\$[A-Za-z_])[^\s"'#]{3,}|[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:[^\s@/]+@/i;

/**
 * A link is plain compression, not encryption: never put a secret into one. Besides kage's own
 * R6 finding, a file that does not parse, or raw text that looks like a credential, is refused.
 */
export function hasPlainSecrets(report: Report & { error?: string }, text = ''): boolean {
  if (report.error) return true;
  if (report.findings.some((f) => f.ruleID === 'R6' && !f.allowed)) return true;
  return RAW_SECRET.test(text);
}
