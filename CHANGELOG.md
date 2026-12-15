# Table View

## 1.5.4 · 2026-12-15

Create the caption pencil directly with Obsidian’s element helper and keep it in the editor’s own window. Add coverage for both views in pop-out windows and check the built bundle for raw element and fragment creation. Existing preferences and Markdown are unchanged.

## 1.5.3 · 2026-12-15

Address community review warnings in the caption picker, element creation and styles. Track table and cell alignment independently of the pencil. Keep captions attached to their source lines in long notes and hide editing controls in print. No settings migration is required.

## 1.5.2 · 2026-12-15

Use **Double-rule table** and **Single-rule table** in the settings, note menu, table dialog and switching notification. Both languages use the same names throughout. Existing choices and Markdown stay unchanged.

## 1.5.1 · 2026-12-15

First public desktop release. Standardize the display name as Table View. Existing installations keep the same `table-view` identifier and settings. Add cross-platform desktop checks, release verification, bilingual guides and fictional bakery examples.

## 1.5.0 · 2026-12-15

Choose double or single outer rules directly in the display dialog. Preview the line styles on the buttons, save choices for multiple tables and set a note default. Apply a uniform style to the note without losing individual preferences.

## 1.4.1 · 2026-12-15

Fix a jump to the old cursor position when editing, adding or removing a caption in Live Preview. The editor now updates the text and caret together. Added long-note tests for both views, including the Save button and Enter key.

## 1.4.0 · 2026-12-15

- Choose a note's default and rule style in the note menu or command palette. Temporarily apply it to every table while preserving individual choices.
- Add, edit and remove a caption in the display dialog. Hover over an uncaptioned table for a direct plus button. Review the exact text before confirming removal.
- Recognize Chinese labels with Roman numerals, including two bold lines with inline math. Keep the original line structure when editing. Restore both lines to the theme in native mode.

## 1.3.0 · 2026-12-15

Select native or academic styling for an entire note or individual tables, including tables without captions. Use the hover action, command palette or inspector. Save several changes together. Switching preserves Markdown and the previous paper alignment settings. Off-screen tables follow the new note default when scrolled back into view.

## 1.2.0 · 2026-12-15

- Set cell alignment and whole-table placement separately from the caption pencil. Global settings now show their current values in the dialog.
- Keep per-table choices in plugin preferences. Saving a legacy caption removes its old position comment. New choices leave the Markdown untouched.
- Switch between Simplified Chinese, English and the app language. Commands, dialogs and pencil labels update on selection.

## 1.1.0 · 2026-12-15

Edit a caption directly from its pencil in both views. Center tables by default and choose independent table, data and per-caption alignment. Preserve native column alignment and the compact caption gap. Confirmed Reading view saves now use a guarded Vault.process write to the current note.

## 1.0.0 · 2026-12-15

First local desktop build. Adds academic table presets, editable Markdown captions, native table templates, TSV import, and a read-only inspector for sorting, filtering, summaries and copying.
