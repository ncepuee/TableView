import type { TableTarget } from './captions';

export type Alignment = 'left' | 'center' | 'right';

export type CellAlignment = Alignment | 'markdown';

export type TableStyle = {align?: Alignment; cells?: CellAlignment};
export type TableStyles = Record<string,TableStyle>;

// Store a compact lookup key, without copying filenames or caption text to data.json.
export function tableKey(path: string, label: string): string {
  const value = path + '\0' + label.replace(/[ \t]/g,'').toUpperCase();
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995);
  }
  return [a,b].map(n => (n >>> 0).toString(16).padStart(8,'0')).join('');
}

function tableStyles(raw: unknown): TableStyles {
  const styles: TableStyles = {};
  if (!raw || typeof raw !== 'object') return styles;
  for (const [key,value] of Object.entries(raw)) {
    if (!/^[a-f0-9]{16}$/.test(key) || !value || typeof value !== 'object') continue;
    const {align,cells} = value as TableStyle;
    const style: TableStyle = {};
    if (align === 'left' || align === 'center' || align === 'right') style.align = align;
    if (cells === 'left' || cells === 'center' || cells === 'right' || cells === 'markdown') style.cells = cells;
    if (style.align || style.cells) styles[key] = style;
  }
  return styles;
}

export function updateTableStyle(styles: TableStyles, path: string, previous: string | undefined, label: string, style: TableStyle): TableStyles {
  const next = {...styles};
  if (previous) delete next[tableKey(path,previous)];
  const key = tableKey(path,label);
  if (style.align || style.cells) next[key] = style;
  else delete next[key];
  return next;
}

export type DisplayMode = 'native' | 'paper';
export type Displays = Record<string,DisplayMode>;
export type DisplayChoice = DisplayMode | '';

export function noteKey(path: string) { return tableKey(path,'@note'); }

// Keep display settings independent of captions, column padding and source line numbers.
export function displayKeys(path: string, targets: TableTarget[]) {
  const counts = new Map<string,number>();
  return targets.map(target => {
    const header = target.header.split('|').map(cell=>cell.trim().replace(/[ \t]+/g,'\u001f')).join('|').toUpperCase();
    const count = (counts.get(header) ?? 0) + 1;
    counts.set(header,count);
    return tableKey(path,'@grid:'+count+':'+header);
  });
}

function displayPreferences(raw: unknown): Displays {
  const displays: Displays = {};
  if (raw && typeof raw === 'object') {
    for (const [key,mode] of Object.entries(raw as Record<string,unknown>)) {
      if (/^[a-f0-9]{16}$/.test(key) && (mode === 'paper' || mode === 'native')) displays[key] = mode;
    }
  }
  return displays;
}

export type RulePreset = 'ieee' | 'classic';
export type NoteStyle = { uniform?: boolean; preset?: RulePreset };
export type NoteStyles = Record<string,NoteStyle>;

function notePreferences(raw: unknown): NoteStyles {
  const styles: NoteStyles = {};
  if (raw && typeof raw === 'object') {
    for (const [key,obj] of Object.entries(raw as Record<string,unknown>)) {
      if (!/^[a-f0-9]{16}$/.test(key) || !obj || typeof obj!=='object') continue;
      const {uniform,preset} = obj as NoteStyle;
      const style: NoteStyle = {};
      if (uniform===true) style.uniform=true;
      if (preset==='classic' || preset==='ieee') style.preset=preset;
      if (style.uniform || style.preset) styles[key]=style;
    }
  }
  return styles;
}

export function resolveDisplay(displays: Displays, note: string, table: string, style?: NoteStyle): DisplayChoice {
  if (style?.uniform) return displays[note] ?? '';
  return displays[table] ?? displays[note] ?? '';
}

export type DisplaySelection = NoteStyle & {mode:DisplayChoice};

function tablePresets(raw: unknown): Record<string,RulePreset> {
  const result: Record<string,RulePreset> = {};
  if (raw && typeof raw === 'object') {
    for (const [key,value] of Object.entries(raw as Record<string,unknown>)) {
      if (/^[a-f0-9]{16}$/.test(key) && (value==='ieee' || value==='classic')) result[key]=value;
    }
  }
  return result;
}

export function resolveRules(note: DisplaySelection, table: DisplaySelection) {
  if (!note.uniform && table.mode==='paper' && table.preset) return table.preset;
  return note.mode==='paper' ? note.preset : undefined;
}

// Keep unsaved changes together when switching tables or opening the caption editor.
export class DisplayDraft {
  private readonly edits = new Map<string,DisplaySelection>();
  private readonly initial: Preferences;
  private readonly note: string;

  constructor(initial: Preferences, note: string) {
    this.initial=initial;
    this.note=note;
  }

  get size() { return this.edits.size; }

  private original(key:string): DisplaySelection {
    const mode = this.initial.displays[key] ?? '';
    if (key===this.note) return {mode,...this.initial.noteStyles[key]};
    return {mode,preset:this.initial.tablePresets[key]};
  }

  get(key:string) { return this.edits.get(key) ?? this.original(key); }

  set(key:string, value:DisplaySelection) {
    const old = this.original(key);
    if (old.mode===value.mode && old.preset===value.preset && !!old.uniform===!!value.uniform) this.edits.delete(key);
    else this.edits.set(key,value);
  }

  apply(current:Preferences) {
    const displays = {...current.displays};
    const noteStyles = {...current.noteStyles};
    const presets = {...current.tablePresets};
    for (const [key,{mode,preset,uniform}] of this.edits) {
      if (mode) displays[key]=mode;
      else delete displays[key];
      if (key===this.note) noteStyles[key]={preset,uniform};
      else if (mode && preset) presets[key]=preset;
      else delete presets[key];
    }
    return preferences({...current,displays,noteStyles,tablePresets:presets});
  }
}

export interface Preferences {
  displays: Displays;
  noteStyles: NoteStyles;
  tablePresets: Record<string,RulePreset>;
  tables: TableStyles;
  locale: 'auto' | 'zh' | 'en';
  preset: RulePreset;
  scope: 'all' | 'marked' | 'off';
  type: 'readable' | 'compact' | 'theme';
  captions: boolean;
  fullWidth: boolean;
  align: Alignment;
  cells: CellAlignment;
  pencil: boolean;
}

export function preferences(raw: unknown): Preferences {
  const data = raw && typeof raw === 'object' ? raw as Record<string,unknown> : {};
  return {
    tables: tableStyles(data.tables),
    displays: displayPreferences(data.displays),
    noteStyles: notePreferences(data.noteStyles),
    tablePresets: tablePresets(data.tablePresets),
    locale: data.locale === 'zh' || data.locale === 'en' ? data.locale : 'auto',
    preset: data.preset === 'classic' ? 'classic' : 'ieee',
    scope: data.scope === 'off' || data.scope === 'marked' ? data.scope : 'all',
    type: data.type === 'compact' || data.type === 'theme' ? data.type : 'readable',
    captions: data.captions !== false,
    fullWidth: data.fullWidth === true,
    align: data.align === 'left' || data.align === 'right' ? data.align : 'center',
    cells: data.cells === 'left' || data.cells === 'center' || data.cells === 'right' ? data.cells : 'markdown',
    pencil: data.pencil !== false
  };
}

export function bodyClasses(p: Preferences): string[] {
  return [
    'tv-' + p.preset, 'tv-' + p.type,
    ...(p.scope !== 'off' ? ['tv-' + p.scope] : []),
    ...(p.captions ? ['tv-captions'] : []),
    'tv-align-' + p.align, 'tv-cells-' + p.cells,
    ...(p.pencil ? ['tv-pencils'] : []),
    ...(p.fullWidth ? ['tv-wide'] : [])
  ];
}
