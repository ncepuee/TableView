import type { TableTarget } from './captions';

export type Grid = { headers: string[]; align: string[]; rows: string[][] };
export type Sort = { col: number; direction: 1 | -1 };

export function splitRow(line: string): string[] {
  const cells: string[] = [];
  let part = '';
  const text = line.trim();
  for (let i=0; i<text.length; i++) {
    const char = text[i]!;
    if (char === '\\' && i+1 < text.length) part += char + text[++i]!;
    else if (char === '|') {
      if (i !== 0) cells.push(part.trim());
      part = '';
    } else part += char;
  }
  if (part) cells.push(part.trim());
  return cells;
}

export function gridAt(lines: string[], target: TableTarget): Grid | undefined {
  const headers = splitRow(lines[target.line]!);
  if (headers.length === 0 || headers.length > 100 || (target.end - target.line) * headers.length > 20000) return;
  const align = splitRow(lines[target.line+1]!);
  const rows: string[][] = [];
  for (let i = target.line+2; i<=target.end; i++) {
    const cells = splitRow(lines[i]!);
    if (cells.length > headers.length) return;
    while (cells.length < headers.length) cells.push('');
    rows.push(cells);
  }
  return {headers, align, rows};
}

export function numeric(text: string): number | undefined {
  const clean = text.trim().replace(/^−/,'-');
  if (!/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(clean)) return;
  const n = Number(clean.replaceAll(',',''));
  return Number.isFinite(n) ? n : undefined;
}

export function stats(rows: string[][], col: number) {
  const numbers = rows.map(row => numeric(row[col] ?? '')).filter((n): n is number => n !== undefined);
  if (!numbers.length) return;
  return {count:numbers.length, min:Math.min(...numbers), max:Math.max(...numbers),
    mean:numbers.reduce((sum,n)=>sum+n/numbers.length,0)};
}

export function visibleRows(rows: string[][], query: string, sort?: Sort): string[][] {
  const term = query.toLowerCase().trim();
  const result = rows.filter(row => !term || row.some(cell => cell.toLowerCase().includes(term)));
  if (sort) {
    const {col,direction} = sort;
    const collator = new Intl.Collator(undefined,{numeric:true, sensitivity:'base'});
    result.sort((a,b) => {
      const left = a[col] ?? '';
      const right = b[col] ?? '';
      const x = numeric(left);
      const y = numeric(right);
      if (x !== undefined && y !== undefined) return (x-y)*direction;
      if (x !== undefined || y !== undefined) return x === undefined ? 1 : -1;
      if (!left || !right) return Number(!left) - Number(!right);
      return collator.compare(left,right)*direction;
    });
  }
  return result;
}

export function markdown(grid: Grid): string {
  return [grid.headers,grid.align,...grid.rows].map(row => '| ' + row.join(' | ') + ' |').join('\n');
}

export function excelText(grid: Grid): string {
  // Treat formula-like text as text when pasted into spreadsheet software.
  const safe = (s: string) => {
    const value = s.replace(/\\\|/g,'|').replace(/[\t\r\n]/g,' ');
    return /^[\s\uFEFF]*[=+@-]/.test(value) && numeric(value) === undefined ? "'" + value : value;
  };
  return [grid.headers,...grid.rows].map(row => row.map(safe).join('\t')).join('\n');
}

// Decode quoted Excel TSV (embedded delimiters and doubled quotes) without reading the clipboard.
export function fromTSV(input: string): Grid | undefined {
  if (!input.trim() || input.length > 200000) return;
  const text = input.replace(/\r\n?/g,'\n').replace(/\n$/,'');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] ?? '\n';
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (text[i+1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (ch === '"' && !field) quoted = true;
    else if (ch === '\n' || ch === '\t') {
      // Keep pasted data inert in Markdown, including HTML and links.
      row.push(field.replace(/[\\|<>[\]\x60*_!~$]/g, '\\$&').replace(/\n/g,'<br>').replace(/\t/g,'&#9;'));
      field = '';
      if (row.length>40) return;
      if (ch === '\n') { rows.push(row); row=[]; if (rows.length > 501) return; }
    } else field += ch;
  }
  const headers = rows.shift();
  if (quoted || !headers || headers.length < 2 || rows.some(r=>r.length!==headers.length)) return;
  const align = headers.map((_,i)=>rows.length && rows.every(r=>!r[i] || numeric(r[i])!==undefined) ? '---:' : ':---');
  return {headers, align, rows};
}

export function blankGrid(cols: number, rows: number, zh: boolean): Grid {
  const headers = Array.from({length:cols},(_,i)=>(zh ? '列 ' : 'Column ')+(i+1));
  return {headers,align:headers.map(()=>':---'),rows:Array.from({length:rows},()=>headers.map(()=>''))};
}
