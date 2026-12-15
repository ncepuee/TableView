import type { Alignment } from './settings';
// Shared by Live Preview and the explicit editor command. Line numbers are zero-based.
export type ReadLine = (line: number) => string | undefined;
export type Caption = { label: string; title: string; start: number; kind: 'en' | 'zh'; align?: Alignment };
export type TableTarget = { header: string; line: number; end: number; caption?: Caption };

const english = /^table[ \t]+(?:[IVXLCDM]+|[0-9]+)(?:[.-][A-Z0-9]+)*$/i;
const chinese = /^表[ \t]*(?:[A-Z]?\d+|[一二三四五六七八九十百]+|[IVXLCDM]+|[Ⅰ-Ⅻ]+)(?:[.-]\d+)*$/i;
const empty = (s?: string) => !s?.trim();
const trimBold = (s: string) => s.trim().replace(/^(?:\*\*|__)(.+?)(?:\*\*|__)$/, '$1').trim();

export function labelKind(label: string): Caption['kind'] | undefined {
  if (label.length > 48) return;
  if (english.test(label)) return 'en';
  if (chinese.test(label)) return 'zh';
}

// Read the marker emitted by 1.1. Only explicit caption saves may remove it.
const legacyPosition = /[ \t]+%%tv-align:(left|center|right)%%[ \t]*$/;

// Only treat a standalone label or an explicit, bold one-line caption as a caption.
// A sentence such as "Table I shows the results." must never be replaced.
export function parseCaption(lines: string[], start: number): Caption | undefined {
  const clean = lines.slice();
  const last = clean.at(-1) ?? '';
  const directive = last.match(legacyPosition);
  if (directive) clean[clean.length - 1] = last.slice(0,directive.index);
  const result = parseLines(clean,start);
  if (result && directive) result.align = directive[1] as Alignment;
  return result;
}

function parseLines(lines: string[], start: number): Caption | undefined {
  const raw = lines[0]?.trim() ?? '';
  if (!raw || raw.length > 1024 || lines.length > 2) return;
  const text = trimBold(raw);
  const kind = labelKind(text);
  if (kind) {
    const rawTitle = lines[1]?.trim() ?? '';
    const title = kind === 'zh' ? trimBold(rawTitle) : rawTitle;
    if (lines.length === 2 && (!validTitle(title) || /^\s*(?:#{1,6} |>|[-*+] |\||~~~|\x60{3}|%%)/.test(title))) return;
    return { label: text, title, start, kind };
  }
  if (lines.length !== 1 || raw === text) return;
  const match = text.match(/^(表[ \t]*(?:[A-Z]?\d+|[一二三四五六七八九十百]+|[IVXLCDM]+|[Ⅰ-Ⅻ]+)(?:[.-]\d+)*)[\s:：]+(.+)$/i);
  if (match && validTitle(match[2]!)) return { label: match[1]!, title: match[2]!, start, kind: 'zh' };
}

export function validTitle(s: string): boolean {
  return s.trim().length > 0 && s.length <= 900 && !/[\r\n]/.test(s);
}

export function captionAbove(get: ReadLine, header: number): Caption | undefined {
  let last = header - 1;
  if (last >= 0 && empty(get(last))) last--;
  if (last < 0) return;
  const line = get(last) ?? '';
  const prev = last > 0 ? get(last - 1) : undefined;
  if (empty(prev)) return parseCaption([line], last);
  if (last === 1 || empty(get(last - 2))) return parseCaption([prev!, line], last - 1);
}

function columns(line: string): string[] {
  // Protect escaped pipes, including aliases in Obsidian wikilinks.
  const stripped = line.trim().replace(/\\./g, '_');
  if (!stripped.includes('|')) return [];
  return stripped.replace(/^\|/, '').replace(/\|$/, '').split('|');
}

export function isHeader(header: string | undefined, rule: string | undefined): boolean {
  if (!header || !rule || !rule.includes('-') || /^\s{4}/.test(header) || /^\s{4}/.test(rule)) return false;
  const parts = columns(rule);
  return !!parts.length && parts.every(cell => /^:?-+:?$/.test(cell.trim())) && columns(header).length === parts.length;
}

export function findTables(source: string): TableTarget[] {
  const lines = source.split(/\r?\n/);
  const tables: TableTarget[] = [];
  let block: RegExp | undefined;
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i]!;
    const trimmed = line.trim();
    if (block) {
      if (block.test(trimmed)) block = undefined;
      continue;
    }
    if (i === 0 && trimmed === '---') { block = /^(?:---|\.\.\.)$/; continue; }
    const fence = trimmed.match(/^(\x60{3,}|~{3,})/)?.[1];
    if (fence) {
      block = new RegExp('^' + fence[0] + '{' + fence.length + ',}$');
      continue;
    }
    if (trimmed === '$$' || trimmed === '%%') { block = trimmed === '$$' ? /^\$\$$/ : /^%%$/; continue; }
    if (trimmed.startsWith('<!--') && !trimmed.includes('-->')) { block = /-->/; continue; }
    if (!isHeader(line, lines[i+1])) continue;
    let end = i + 1;
    while (end + 1 < lines.length && lines[end + 1]!.includes('|') && !/^\s*(?:~{3,}|\x60{3,})/.test(lines[end + 1]!)) end++;
    tables.push({header: trimmed.replace(/^\||\|$/g,'').trim(), line: i, end, caption: captionAbove(n => lines[n], i)});
    i = end;
  }
  return tables;
}

export function roman(index: number): string {
  if (!Number.isInteger(index) || index < 1 || index > 3999) return String(index);
  let label = '';
  for (const [n, symbol] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']] as const) {
    while (index >= n) { label += symbol; index -= n; }
  }
  return label;
}

export function captionEdit(target: TableTarget, number: string, description: string, originalLines?: string[]) {
  const label = number.trim();
  const title = description.trim();
  const kind = labelKind(label);
  if (!kind) return;
  let text: string;
  if (originalLines && target.caption?.label === label && target.caption.title === title) {
    const lines = originalLines.slice(target.caption.start, target.line);
    if (target.caption.align) {
      const last = lines.length - (lines.at(-1)?.trim() ? 1 : 2);
      lines[last] = lines[last]!.replace(legacyPosition, '');
    }
    text = lines.join('\n') + '\n';
  } else {
    if (!validTitle(title) || legacyPosition.test(title)) return;
    // A Chinese two-line caption can use separate bold spans. Keep both lines,
    // including the author's Markdown hard break and inline math.
    const c = target.caption;
    const first = c && originalLines?.[c.start];
    const second = c && originalLines?.[c.start+1]?.replace(legacyPosition,'');
    if (kind==='zh' && c?.kind==='zh' && first && second && c.title &&
        trimBold(first)===c.label && trimBold(second)===c.title) {
      text = first.replace(c.label,()=>label)+'\n'+second.replace(c.title,()=>title)+'\n\n';
    } else text = (kind === 'en' ? '**' + label + '**  \n' + title : '**' + label + '　' + title + '**') + '\n\n';
  }
  return {
    from: {line: target.caption?.start ?? target.line, ch: 0},
    to: {line: target.line, ch: 0},
    text
  };
}

// Only a recognized caption and its separator can be removed. The table starts at "to".
export function removeCaption(target: TableTarget) {
  if (!target.caption || target.caption.start >= target.line) return;
  return {from:{line:target.caption.start,ch:0},to:{line:target.line,ch:0},text:''};
}

// Apply a user-confirmed range while preserving all bytes outside it (including CRLF).
export function replaceCaption(data: string, snapshot: string, edit: NonNullable<ReturnType<typeof captionEdit>>) {
  if (data.replace(/\r\n/g,'\n') !== snapshot.replace(/\r\n/g,'\n')) throw Error('Stale note');
  let at = 0;
  let start = 0;
  for (let i = 0; i < edit.to.line; i++) {
    if (i === edit.from.line) start = at;
    const end = data.indexOf('\n',at);
    if (end < 0) throw Error('Missing table');
    at = end + 1;
  }
  if (edit.from.line === edit.to.line) start = at;
  const insertion = data.includes('\r\n') ? edit.text.replaceAll('\n','\r\n') : edit.text;
  return data.slice(0,start) + insertion + data.slice(at);
}
