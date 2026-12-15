# Desktop verification

[English guide](../wiki/Home.md) · [中文指南](../wiki/Home-ZH.md) · [CI](https://github.com/ncepuee/TableView/actions/workflows/ci.yml)

## Reproduce the checks

From a clean checkout on Node.js 24, run the [build commands](../README.md#development). Use an installed copy of Obsidian in a graphical desktop session. Pass the executable as the first argument. The optional second argument is an official versioned application bundle compatible with that installer.

```sh
npm run test:desktop -- "<Obsidian executable>" "<versioned application bundle>"
```

Omit the second argument for the minimum-version installer. The harness checks the reported application version. The runner creates its own temporary profile, fictional vault, plugin files from the ZIP, and test-only probe. It closes only its own instance. The probe and test data are excluded from the distributed plugin.

## What a successful run establishes

- Both example languages display two tables in Reading view. The mixed example exercises captions, alignment and rule geometry in both views.
- Native and academic choices survive scrolling and restart. Caption edits, deletion, insertion, stale-edit rejection and keyboard save are exercised in long notes.
- The inspector filters a copy, sorts a numeric column, preserves precision and selects spreadsheet text. The template dialog supports insertion and editor undo.
- The test checks the original example's SHA-256 before and after each phase. Other synthetic notes exercise intentional writes.

Windows validation targets 1.12.7 and 1.15.1. The CI matrix runs 1.15.1 on Windows, Linux, Intel macOS and Apple silicon. On macOS the probe exercises the registered file-menu action using an Obsidian Menu. The operating system draws the native popup outside the renderer, so this does not test a physical click on the macOS popup.

## Distribution checks

CI compares the SHA-256 file list across four builds. The tag build repeats the comparison and generates provenance for three files in a job that runs no project code. See the [release checklist](../RELEASE-CHECKLIST.md). Screenshots use only [fictional Markdown fixtures](../examples).
