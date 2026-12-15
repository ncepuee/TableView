import { Decoration, ViewPlugin, WidgetType, type EditorView, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { editorInfoField, editorLivePreviewField, setIcon, type MarkdownPostProcessorContext } from 'obsidian';
import { labelPencil } from './locale';
import { captionAbove, isHeader, labelKind, parseCaption, type Caption, type TableTarget } from './captions';

import { tableKey, type TableStyle } from './settings';

export type Anchor = { label: string; start?: number; key: string; legacy?: Caption['align'] };
export type Lookup = (key: string) => TableStyle | undefined;
type Edit = (node: HTMLElement, anchor: Anchor) => void;

// The button stays in the DOM even when hidden. Updating it refreshes table CSS
// immediately, without writing to the note or touching CodeMirror's own elements.
export function refreshStyle(btn: HTMLButtonElement, lookup: Lookup) {
  const style = lookup(btn.getAttribute('data-tv-key') ?? '');
  const align = style?.align ?? btn.getAttribute('data-tv-legacy');
  if (align) btn.setAttribute('data-tv-position',align);
  else btn.removeAttribute('data-tv-position');
  if (style?.cells) btn.setAttribute('data-tv-cells',style.cells);
  else btn.removeAttribute('data-tv-cells');
}

function pencil(doc: Document, anchor: Anchor, edit: Edit, lookup: Lookup) {
  const btn=doc.createElement('button');
  btn.type='button';
  btn.className='tv-caption-edit';
  btn.setAttribute('data-tv-label',anchor.label);
  btn.setAttribute('data-tv-key',anchor.key);
  if (anchor.legacy) btn.setAttribute('data-tv-legacy',anchor.legacy);
  refreshStyle(btn,lookup);
  labelPencil(btn);
  setIcon(btn,'pencil');
  btn.onmousedown=event=>{ event.preventDefault(); event.stopPropagation(); };
  btn.onclick=event=>{ event.preventDefault(); event.stopPropagation(); edit(btn,anchor); };
  return btn;
}

function markParagraph(p: HTMLElement, edit: Edit, lookup: Lookup, path: string, ctx?:MarkdownPostProcessorContext, existing?:TableTarget[]) {
  p.querySelector(':scope > button.tv-caption-edit')?.remove();
  const lines = (p.textContent ?? '').trim().split(/\r?\n/);
  if (lines.length === 1 && p.children.length === 1 && p.firstElementChild?.tagName === 'STRONG') {
    lines[0] = '**' + lines[0] + '**';
  }
  const first = p.firstElementChild;
  const separate = first?.tagName==='STRONG' && labelKind(first.textContent.trim())==='zh' &&
    p.lastElementChild!==first && p.lastElementChild?.tagName==='STRONG';
  if (separate && lines.length===1 && p.children.length<=3) {
    const title = lines[0]!.slice(first.textContent.length).trim();
    if (title) lines.splice(0,1,first.textContent.trim(),title);
  }
  let caption = parseCaption(lines, 0);
  p.classList.toggle('tv-caption-split', !!caption && !!separate);
  p.classList.toggle('tv-caption-en', caption?.kind === 'en');
  p.classList.toggle('tv-caption-zh', caption?.kind === 'zh');
  if (!caption) return;
  const section=ctx?.getSectionInfo(p) ?? (ctx && p.parentElement?ctx.getSectionInfo(p.parentElement):undefined);
  const line=section?.lineStart;
  if (section) {
    const parsed=section.text.includes('%%tv-') ?
      parseCaption(section.text.split(/\r?\n/).slice(section.lineStart,section.lineEnd+1),section.lineStart) : undefined;
    if (parsed?.label===caption.label) caption=parsed;
  } else if (existing) {
    const options=existing.filter(t=>t.caption?.label===caption?.label);
    if (options.length===1 && options[0]?.caption) caption=options[0].caption;
  }
  const anchor={label:caption.label,start:line,key:tableKey(path,caption.label),legacy:caption.align};
  p.appendChild(pencil(p.ownerDocument,anchor,edit,lookup));
}

// CSS also checks adjacency. Captions outside a top-level Markdown table stay plain.
export function markReading(el: HTMLElement, edit: Edit, lookup: Lookup, path: string, ctx?:MarkdownPostProcessorContext, existing?:TableTarget[]) {
  if (el.matches('p')) markParagraph(el,edit,lookup,path,ctx,existing);
  else for (const p of el.querySelectorAll<HTMLElement>(':scope > p, .el-p > p')) markParagraph(p,edit,lookup,path,ctx,existing);
}

class PencilWidget extends WidgetType {
  constructor(readonly anchor: Anchor, readonly edit: Edit, readonly lookup: Lookup) { super(); }
  eq(other: PencilWidget) { return this.anchor.key===other.anchor.key && this.anchor.start===other.anchor.start &&
    this.anchor.legacy===other.anchor.legacy && this.anchor.label===other.anchor.label; }
  toDOM(view: EditorView) { return pencil(view.dom.ownerDocument,this.anchor,this.edit,this.lookup); }
}

function lineMark(caption:Caption) {
  const cls=caption.kind==='en'?'tv-caption-en':'tv-caption-zh';
  return Decoration.line({class:cls});
}

function visibleCaptions(view: EditorView, edit: Edit, lookup: Lookup) {
  const {state} = view;
  if (!state.field(editorLivePreviewField, false)) return Decoration.none;
  const path = state.field(editorInfoField,false)?.file?.path ?? '';
  const doc = state.doc;
  const get = (line: number) => line >= 0 && line < doc.lines ? doc.line(line + 1).text : undefined;
  const marks = [];
  let scanned = -1;
  for (const range of view.visibleRanges) {
    const last = Math.min(doc.lines - 2, doc.lineAt(range.to).number + 2);
    for (let i = Math.max(scanned + 1, doc.lineAt(range.from).number - 1); i <= last; i++) {
      const line = get(i);
      if (!line?.includes('|') || !isHeader(line, get(i + 1))) continue;
      const caption = captionAbove(get, i);
      if (!caption) continue;
      const decoration = lineMark(caption);
      let at = 0;
      for (let j=caption.start; j<i; j++) {
        if (get(j)?.trim()) {
          marks.push(decoration.range(doc.line(j + 1).from));
          at = doc.line(j + 1).to;
        }
      }
      const anchor={label:caption.label,start:caption.start,key:tableKey(path,caption.label),legacy:caption.align};
      marks.push(Decoration.widget({widget:new PencilWidget(anchor,edit,lookup),side:1}).range(at));
    }
    scanned = last;
  }
  return Decoration.set(marks, true);
}

export function captionExtension(edit: Edit, lookup: Lookup) {
  return ViewPlugin.fromClass(class {
    decorations: DecorationSet;
    constructor(view: EditorView) { this.decorations = visibleCaptions(view,edit,lookup); }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged ||
          update.startState.field(editorLivePreviewField, false) !== update.state.field(editorLivePreviewField, false)) {
        this.decorations = visibleCaptions(update.view,edit,lookup);
      }
    }
  }, {decorations: value => value.decorations});
}
