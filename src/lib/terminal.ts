// Reads kage's recorded terminal output (src/terminal/*.txt, written by scripts/gen-terminal.sh)
// into parts the hero can lay out. Nothing here adds text: every string comes from kage.
export interface TermFinding {
  sev: string; // CRIT, HIGH, MED, LOW as kage prints them
  rule: string;
  title: string;
  targets: string;
  why: string;
  fix: string;
}
export interface Term {
  header: string; // "kage · homelab · 5 services"
  gradeLabel: string; // "Grade" / "Nota"
  grade: string;
  score: string; // "0/100"
  findings: TermFinding[];
}

const ROW = /^ (CRIT|HIGH|MED|LOW)\s+(R\d+)\s+(.+)$/;

export function parseTerm(text: string): Term {
  const lines = text.replace(/\r/g, '').split('\n');
  const header = lines[0]?.trim() ?? '';
  const g = lines[1]?.trim().match(/^(\S+)\s+([A-F])\s+(\d+\/100)$/);
  if (!header.startsWith('kage') || !g) throw new Error('terminal fixture: unexpected header');
  const findings: TermFinding[] = [];
  for (let i = 2; i < lines.length; i++) {
    const m = lines[i].match(ROW);
    if (!m) continue;
    const block: string[] = [];
    for (let k = i + 1; k < lines.length && lines[k].trim() !== ''; k++) block.push(lines[k].trim());
    if (block.length !== 3) throw new Error(`terminal fixture: ${m[2]} has ${block.length} lines, expected targets, why and fix`);
    const [targets, why, fix] = block;
    findings.push({ sev: m[1], rule: m[2], title: m[3].trim(), targets, why, fix });
    i += block.length;
  }
  if (!findings.length) throw new Error('terminal fixture: no findings');
  return { header, gradeLabel: g[1], grade: g[2], score: g[3], findings };
}
