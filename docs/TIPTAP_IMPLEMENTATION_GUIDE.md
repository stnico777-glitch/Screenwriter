# Tiptap Implementation Guide: Automatic Page Breaks for Screenwriter

**Purpose:** Replace the non-functional manual/estimation-based pagination with a proper, automatic page-break system using Tiptap and community extensions.

**Last Updated:** March 2, 2025

**Implementation Status:** ✅ Fixed (March 2, 2025) — PaginationPlus reintroduced with CSS fix: `.ProseMirror.rm-with-pagination { min-height: auto !important; padding: 0 !important; }` prevents inflated scrollHeight that caused excessive pages.

---

## Executive Summary

The current pagination approach (estimation-based `calculatePageBreaks`, manual break insertion) does not behave like real editor software. **tiptap-pagination-plus** is a free, TipTap v3–compatible extension that provides:

- **Automatic page breaks** based on real DOM measurement (not estimation)
- **Google Docs–style** continuous editing with visual page boundaries
- **Letter size** (8.5×11) with configurable margins
- **Screenplay-style footers** (e.g., "— 1 —", "— 2 —")
- **27K+ weekly downloads**, MIT license, actively maintained

This guide explains how Tiptap works, why the current approach fails, and how to implement tiptap-pagination-plus correctly.

---

## Part 1: How Tiptap Actually Works

### 1.1 Architecture

Tiptap is a wrapper around **ProseMirror**, a document model and editor framework. Key concepts:

| Concept | Description |
|---------|--------------|
| **Schema** | Defines allowed nodes (blocks) and marks (inline formatting). Content that doesn't fit is discarded. |
| **Document** | A tree of nodes. Your `doc` has `content: 'screenplayBlock+'` — only screenplay blocks are allowed. |
| **Extensions** | Add nodes, marks, or behavior. Each extension can add ProseMirror plugins. |
| **Transactions** | Immutable state updates. Typing, pasting, and commands create transactions. |

### 1.2 Your Current Schema

```
doc (topNode)
  └── screenplayBlock+  (one or more blocks)
        └── text*       (inline text, optional marks like bold)
```

- **ScreenplayDocument:** Custom `doc` that disallows `paragraph`, `heading`, etc.
- **ScreenplayBlock:** Custom block with `data-block-type` (SCENE_HEADING, ACTION, CHARACTER, etc.)
- **StarterKit:** Provides bold, italic, strike, underline, hardBreak, dropcursor, undoRedo, text — with document/paragraph disabled

### 1.3 Why the Current Pagination Fails

The current approach:

1. **Estimates** lines per element (`estimateLines` in `pagination.ts`) — no real layout measurement
2. **Computes** break points from that estimate
3. **Renders** a single page card with hardcoded "— 1 —"
4. **Does not** split content into multiple visual pages
5. **Does not** persist page structure

Real editor software (Google Docs, Word, Pages):

- **Measures** actual rendered height of content
- **Inserts** visual page boundaries where content overflows
- **Reflows** when content changes (typing, deleting)
- **Preserves** manual breaks and respects widow/orphan rules

The gap: **estimation ≠ measurement**. Your `estimateLines` can be off by 10–20% due to font metrics, wrapping, and element-specific margins. The user sees one page; the "page count" is a number, not a visual reality.

---

## Part 2: Pagination Options Compared

| Solution | Cost | TipTap v3 | Automatic Breaks | Custom Nodes | Best For |
|----------|------|-----------|------------------|--------------|----------|
| **tiptap-pagination-plus** | Free (MIT) | ✅ Yes | ✅ Yes (DOM measurement) | ✅ Content-agnostic | **Your use case** |
| **Tiptap Pages (Pro)** | $49–999+/mo | ✅ Yes | ⚠️ CSS floats, not true reflow | ✅ Yes | Print layouts, simple docs |
| **hugs7/tiptap-extension-pagination** | Free | ❌ v2 only | ❌ Page nodes, manual split | ❌ Paragraph-based | Would need v3 port |
| **tiptap-pagination-breaks** | Free | ❌ v2 only | ❌ Basic | ❌ | Not suitable for v3 |

### Tiptap Pages (Pro) — Important Limitation

From the [official docs](https://tiptap.dev/docs/pages/core-concepts/limitations):

> **Non-splittable content blocks:** The pagination system uses CSS floats to position elements around page gaps. Content blocks that create a Block Formatting Context (BFC) cannot be split across pages. If such a block grows too large to fit on a single page, it will break the pagination layout.

Tiptap Pages does **not** do automatic content-based pagination. It provides visual page framing and print context, not Google Docs–style reflow.

### tiptap-pagination-plus — Why It Fits

From [Romik Makavana's Medium article](https://romik-mk.medium.com/tiptap-pages-vs-tiptap-pagination-plus-38e0c7cd046d):

- **DOM measurement** — Real height of content, not estimation
- **Automatic page breaks** based on content height
- **Google Docs–style UX** — Continuous editing, visual pages
- **Dynamic content** — Handles images, tables, nested content
- **Undo/redo safety** — Cursor preserved
- **Content-agnostic** — Works with any block nodes (including `screenplayBlock`)

---

## Part 3: Implementation Plan

### 3.1 Install tiptap-pagination-plus

```bash
cd frontend
npm install tiptap-pagination-plus
```

**Peer dependencies:** `@tiptap/core` and `@tiptap/pm` — you already have these (v3).

### 3.2 Screenplay Page Format (US Letter)

Industry standard:

- **Page:** 8.5" × 11" (US Letter)
- **Margins:** 1.5" left, 1" right, 1" top, 1" bottom
- **Font:** Courier 12pt, ~54–56 lines per page

At 96 DPI: 1 inch = 96px. So:

- **Page width:** 8.5 × 96 = 816px
- **Page height:** 11 × 96 = 1056px
- **Margins:** left 144px, right 96px, top 96px, bottom 96px

`PAGE_SIZES.LETTER` in tiptap-pagination-plus is 818×1060px — close to standard. You can override with custom values for exact screenplay spec.

### 3.3 Integrate PaginationPlus into screenplayExtensions

**File:** `frontend/src/editor/screenplayExtensions.ts`

```ts
import { Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { PaginationPlus } from 'tiptap-pagination-plus';
import { ScreenplayBlock } from './ScreenplayBlock';
import { ScreenplayEnterKey } from './ScreenplayEnterKey';
import type { ElementType } from '../services/elementService';

const ScreenplayDocument = Node.create({
  name: 'doc',
  topNode: true,
  content: 'screenplayBlock+',
});

export function getScreenplayExtensions(getNextType: () => ElementType) {
  return [
    ScreenplayDocument,
    ScreenplayBlock,
    ScreenplayEnterKey.configure({ getNextType }),
    StarterKit.configure({ /* ... existing config ... */ }),
    PaginationPlus.configure({
      pageHeight: 1056,   // 11in at 96dpi (US Letter)
      pageWidth: 816,     // 8.5in at 96dpi
      // Or use: editor.chain().focus().updatePageSize(PAGE_SIZES.LETTER).run() after init
      pageGap: 40,
      marginTop: 96,      // 1in
      marginBottom: 96,   // 1in
      marginLeft: 144,    // 1.5in
      marginRight: 96,    // 1in
      footerRight: '— {page} —',  // Screenplay style
      footerLeft: '',
      headerLeft: '',
      headerRight: '',
      pageBreakBackground: '#f5f5f5',  // Match your editor bg
    }),
  ];
}
```

### 3.4 Schema Compatibility

**Critical:** PaginationPlus does **not** require `paragraph` or any specific node type. It:

1. Wraps the editor content in a pagination container
2. Measures the height of block nodes in the DOM
3. Inserts visual page boundaries (decorations or wrappers) where content overflows
4. Renders headers/footers per page

Your `screenplayBlock` nodes are standard block-level divs. They will be measured and paginated correctly as long as:

- They render as block elements (they do — `div` with `display: block`)
- They don't create a BFC that prevents splitting (they don't — no `overflow`, `flex`, `grid` on the block itself)

**Note:** If a single `screenplayBlock` (e.g., a very long ACTION paragraph) exceeds one page height, PaginationPlus may not split it mid-block — same limitation as Tiptap Pages. For screenplays, blocks are typically short (dialogue lines, action paragraphs). If you need mid-block splitting, that would require a custom solution.

### 3.5 ScreenplayEditor Changes

**File:** `frontend/src/components/ScreenplayEditor.tsx`

1. **Remove** the manual page card wrapper (the div with `minHeight: '9.25in'`, `— 1 —`, etc.). PaginationPlus provides its own page structure.

2. **Ensure** the editor container doesn't constrain height in a way that breaks pagination. PaginationPlus needs to measure and render multiple pages in a scrollable area.

3. **Stats bar:** Use `editor.commands.getTotalPages()` if PaginationPlus exposes it, or keep `calculateTotalPages(elements)` as a fallback. Check the extension's API for `getTotalPages`, `getCurrentPage`, `jumpToPage`.

4. **Theme:** Pass `pageBreakBackground` based on `theme` (e.g., `#f5f5f5` for light, `#1a1a1a` for dark).

### 3.6 CSS Adjustments

PaginationPlus injects its own DOM structure. Your `screenplay.css` targets `.screenplay-editor` and `[data-screenplay-block]`. Ensure:

- The pagination wrapper doesn't break your selector chain. You may need to scope: `.pagination-container .screenplay-editor [data-screenplay-block]` or similar.
- Page gaps and backgrounds match your theme.
- Print styles: PaginationPlus has `printDocument()` — ensure `@media print` rules work with its structure.

---

## Part 4: Step-by-Step Implementation Checklist

- [ ] **1.** Install `tiptap-pagination-plus`
- [ ] **2.** Add `PaginationPlus` to `getScreenplayExtensions()` with screenplay config
- [ ] **3.** Remove or simplify the manual page card wrapper in `ScreenplayEditor.tsx`
- [ ] **4.** Test: Add ~60 lines of content, verify multiple pages appear
- [ ] **5.** Test: Type at bottom of page 1, verify content flows to page 2
- [ ] **6.** Test: Delete content, verify pages merge
- [ ] **7.** Wire stats bar to PaginationPlus commands if available
- [ ] **8.** Adjust margins to match exact screenplay spec (1.5", 1", 1", 1")
- [ ] **9.** Test print: `editor.commands.printDocument()` or browser print
- [ ] **10.** Test dark mode: `pageBreakBackground` and body background

---

## Part 5: Potential Gotchas

### 5.1 Extension Order

PaginationPlus should typically be added **after** your content extensions (ScreenplayBlock, StarterKit). Order can affect how the pagination wrapper is applied.

### 5.2 useEditor vs new Editor

You use `useEditor` from `@tiptap/react`. PaginationPlus works with both. Ensure `extensions` are passed correctly and the editor is not recreated unnecessarily (which would reset pagination state).

### 5.3 Scene-Based Loading

Your editor loads content per scene (`sceneId`). When switching scenes, `setContent` is called. PaginationPlus will re-paginate when content changes. No special handling needed.

### 5.4 Performance

For very long scripts (120+ pages), PaginationPlus may have initial measurement cost. The docs mention "Initial pagination cost on large documents" and "Requires careful performance handling for large documents." Consider:

- Virtualization (if the extension supports it)
- Debouncing pagination recalculation
- Testing with a 100-page script

### 5.5 BFC and screenplayBlock

Your `[data-screenplay-block]` divs use margins but not `overflow`, `display: flex`, or `position: absolute`. They should not create BFC issues. If you add wrappers (e.g., for character suggestions) that use `overflow: hidden`, ensure they don't wrap the entire block.

---

## Part 6: Tiptap Best Practices (Reference)

### 6.1 Extensions

- **One source of truth:** Schema is merged from all extensions. Avoid conflicting node names.
- **Options:** Use `.configure({ ... })` for config; use `addOptions()` in custom extensions.
- **Priority:** Higher priority extensions load first; can affect schema order.

### 6.2 Content Flow

- **onUpdate:** Fires on every transaction. Use for syncing to your `elements` state.
- **getJSON():** Use for persistence. Your `tiptapJSONToElements` already converts to `Element[]`.
- **setContent():** Use when loading scene. Pass your `elementsToTiptapJSON(elements)`.

### 6.3 Commands

- **Chain:** `editor.chain().focus().insertContent(...).run()`
- **Custom commands:** Declare in `declare module '@tiptap/core'` and implement in `addCommands()`.

---

## Part 7: Fallback if PaginationPlus Has Issues

If tiptap-pagination-plus doesn't work with your custom schema (e.g., conflicts with `screenplayBlock`):

1. **Report an issue** on [GitHub](https://github.com/RomikMakavana/tiptap-pagination-plus) with a minimal repro.
2. **Try Tiptap Pages Pro** (30-day trial) — may work for simpler layouts.
3. **Custom plugin:** Implement the clemente-xyz approach from [Discussion #5719](https://github.com/ueberdosis/tiptap/discussions/5719) — PageNode + appendTransaction + `estimateNodeHeight` for `screenplayBlock`. Use your `estimateLines` logic to compute height per block type.

---

## Part 8: Summary

| Current State | Target State |
|---------------|--------------|
| Estimation-based page count | DOM-measured, automatic page breaks |
| Single visual page | Multiple stacked pages with boundaries |
| Manual break insertion only | Automatic + manual (if supported) |
| No persistence of breaks | Breaks derived from content (consistent on reload) |

**Recommended path:** Integrate **tiptap-pagination-plus** with the configuration above. It is free, v3-compatible, and designed for exactly this use case. If integration reveals schema or layout issues, the fallback is a custom PageNode + plugin using your existing `estimateLines` logic.

---

## PaginationPlus Fix (March 2, 2025)

**Issue:** Pages were "spewing" (many pages appearing rapidly) instead of one page that grows as you write.

**Root cause:** PaginationPlus uses `editorDom.scrollHeight` to calculate page count when there's no pagination yet. Our `.ProseMirror` had `min-height: 11in`, which inflated scrollHeight to ~1056px. With ~864px content area per page, that produced 2+ pages for empty content—and the pagination DOM added more height, creating a feedback loop.

**Fix:** Add `.ProseMirror.rm-with-pagination { min-height: auto !important; padding: 0 !important; }` so the editor sizes to actual content. With one empty block (~50–100px), we now get 1 page. New pages appear only when content exceeds one page.

---

## References

- [tiptap-pagination-plus npm](https://www.npmjs.com/package/tiptap-pagination-plus)
- [tiptap-pagination-plus GitHub](https://github.com/RomikMakavana/tiptap-pagination-plus)
- [Tiptap Pages vs tiptap-pagination-plus (Medium)](https://romik-mk.medium.com/tiptap-pagination-plus-38e0c7cd046d)
- [Tiptap Pages (Pro) Limitations](https://tiptap.dev/docs/pages/core-concepts/limitations)
- [TipTap Discussion #5719 — Pagination](https://github.com/ueberdosis/tiptap/discussions/5719)
- [PAGE_BREAK_STRATEGY_RESEARCH_REPORT.md](./PAGE_BREAK_STRATEGY_RESEARCH_REPORT.md) — Full research on Google Docs, Word, Pages, and tools
