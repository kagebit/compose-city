// The share card: 1200×630, drawn on a canvas in the browser. Nothing is uploaded; the PNG is
// handed to the visitor as a download.
import type { Report } from './types';
import type { Lang } from './rules';

export const CARD_W = 1200;
export const CARD_H = 630;

const T = {
  en: { line: (g: string) => `My server scores ${g}`, sub: 'Checked in the browser with Compose City', critical: 'critical', high: 'high', other: 'other findings' },
  es: { line: (g: string) => `Mi servidor saca una ${g}`, sub: 'Revisado en el navegador con Compose City', critical: 'críticos', high: 'altos', other: 'otros avisos' },
};

export function drawCard(ctx: CanvasRenderingContext2D, report: Report, lang: Lang, kage: HTMLImageElement): void {
  const t = T[lang];
  const night = ['D', 'E', 'F'].includes(report.grade);
  // kagebit brand palette (--kb-*): noche / piedra, piedra / tinta, niebla / grafito; red only for the danger grade
  const bg = night ? '#141B3D' : '#E2E3E0';
  const fg = night ? '#E2E3E0' : '#0B0B10';
  const muted = night ? '#B4BBE0' : '#45454F';
  const accent = night ? '#FF3B5C' : '#166534';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.fillStyle = accent;
  ctx.font = "700 300px 'Space Grotesk', system-ui, sans-serif";
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(report.grade, 88, 360);

  ctx.fillStyle = fg;
  ctx.font = "600 56px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText(t.line(report.grade), 88, 452);
  ctx.fillStyle = muted;
  ctx.font = "400 30px 'Hanken Grotesk', system-ui, sans-serif";
  ctx.fillText(`${report.score}/100 · ${t.sub}`, 88, 504);

  const count = (sev: string) => report.findings.filter((f) => f.severity === sev && !f.allowed).length;
  const others = report.findings.filter((f) => !f.allowed).length - count('critical') - count('high');
  ctx.font = "500 26px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = fg;
  ctx.fillText(`${count('critical')} ${t.critical}  ·  ${count('high')} ${t.high}  ·  ${others} ${t.other}`, 88, 566);

  // Kage, the canonical sprite, at the right.
  ctx.drawImage(kage, 760, 110, 360, 360);
  ctx.fillStyle = muted;
  ctx.font = "600 28px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText('kagebit', 1000, 580);
}
