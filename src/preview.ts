import { Decoration, WidgetType, type EditorView } from '@codemirror/view';
import { editorLivePreviewField, setIcon, type MarkdownPostProcessorContext } from 'obsidian';
import { labelPencil } from './locale';
import { labelKind, parseCaption, type Caption } from './captions';

import { tableKey, type TableStyle } from './settings';

export type Anchor = { label: string; start?: number; key: string };
export type Lookup = (key: string) => TableStyle | undefined;
export type Edit = (node: HTMLElement, anchor: Anchor) => void;

function pencil(doc: Document, anchor: Anchor, edit: Edit) {
  const btn = createEl('button',{cls:'tv-caption-edit'});
  btn.type = 'button';
  // A pop-out can render a widget before it is attached to the new window.
  if (btn.ownerDocument !== doc) doc.adoptNode(btn);
  btn.dataset.tvLabel=anchor.label;
  btn.dataset.tvKey=anchor.key;
  labelPencil(btn);
  setIcon(btn,'pencil');
  btn.onmousedown=event=>{ event.preventDefault(); event.stopPropagation(); };
  btn.onclick=event=>{ event.preventDefault(); event.stopPropagation(); edit(btn,anchor); };
  return btn;
}

function markParagraph(p: HTMLElement, edit: Edit, path: string, ctx?:MarkdownPostProcessorContext) {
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
  const caption = parseCaption(lines, 0);
  p.classList.toggle('tv-caption-split', !!caption && !!separate);
  p.classList.toggle('tv-caption-en', caption?.kind === 'en');
  p.classList.toggle('tv-caption-zh', caption?.kind === 'zh');
  if (!caption) return;
  const section=ctx?.getSectionInfo(p) ?? (ctx && p.parentElement?ctx.getSectionInfo(p.parentElement):undefined);
  const line=section?.lineStart;
  const anchor={label:caption.label,start:line,key:tableKey(path,caption.label)};
  p.appendChild(pencil(p.ownerDocument,anchor,edit));
}

// The surface links only actual table captions to the corresponding rendered table.
export function markReading(el: HTMLElement, edit: Edit, path: string, ctx?:MarkdownPostProcessorContext) {
  if (el.matches('p')) markParagraph(el,edit,path,ctx);
  else for (const p of el.querySelectorAll<HTMLElement>(':scope > p, .el-p > p')) markParagraph(p,edit,path,ctx);
}

class PencilWidget extends WidgetType {
  constructor(readonly anchor: Anchor, readonly edit: Edit) { super(); }
  eq(other: PencilWidget) { return this.anchor.key===other.anchor.key && this.anchor.start===other.anchor.start &&
    this.anchor.label===other.anchor.label; }
  toDOM(view: EditorView) { return pencil(view.dom.ownerDocument,this.anchor,this.edit); }
}

export function visibleCaptions(view: EditorView, edit: Edit, lookup: (line: number) =>
    {caption: Caption; key: string; native: boolean} | undefined) {
  const {state} = view;
  if (!state.field(editorLivePreviewField,false)) return Decoration.none;
  const doc = state.doc;
  const marks = [];
  let scanned = -1;
  for (const range of view.visibleRanges) {
    // A replacement widget can start just below the visible caption lines.
    const last = Math.min(doc.lines - 2, doc.lineAt(range.to).number + 2);
    for (let i = Math.max(scanned + 1, doc.lineAt(range.from).number - 1); i <= last; i++) {
      if (!doc.line(i+1).text.includes('|')) continue;
      const grid = lookup(i);
      if (!grid) continue;
      const {caption,key,native} = grid;
      const cls = caption.kind==='en' ? 'tv-caption-en' : 'tv-caption-zh';
      const title = doc.line(i).text.trim() ? i-1 : i-2;
      // Let CodeMirror own the line attributes so edits and scrolling cannot strip them.
      for (let j=caption.start; j<=title; j++) {
        const attributes = native ? undefined : {'data-tv-caption':j===title?'title':'label'};
        marks.push(Decoration.line({class:cls,attributes}).range(doc.line(j+1).from));
      }
      if (!native && title<i-1) {
        marks.push(Decoration.line({attributes:{'data-tv-caption':'gap'}}).range(doc.line(i).from));
      }
      const anchor = {label:caption.label,start:caption.start,key};
      marks.push(Decoration.widget({widget:new PencilWidget(anchor,edit),side:1}).range(doc.line(title+1).to));
    }
    scanned = last;
  }
  return Decoration.set(marks,true);
}
