// Share links keep the compose file in the URL fragment (#c=…). Browsers never send the fragment
// to a server, so a shared link still keeps the file on the reader's machine.
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

/** Longer links break in chat apps and some browsers; past this the demo warns instead. */
export const MAX_SHARE_CHARS = 8000;

export function encodeShare(text: string): { hash: string; ok: boolean } {
  const hash = '#c=' + compressToEncodedURIComponent(text);
  return { hash, ok: hash.length <= MAX_SHARE_CHARS };
}

export function decodeShare(hash: string): string | null {
  const m = /^#c=([A-Za-z0-9+\-$]+)$/.exec(hash);
  if (!m) return null;
  const text = decompressFromEncodedURIComponent(m[1]);
  return text ? text : null;
}
