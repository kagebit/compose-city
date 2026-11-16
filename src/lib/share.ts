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

/** A link is plain compression, not encryption: never put a flagged secret into one. */
export function hasPlainSecrets(report: Report): boolean {
  return report.findings.some((f) => f.ruleID === 'R6' && !f.allowed);
}
