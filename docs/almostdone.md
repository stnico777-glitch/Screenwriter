# Screenwriter App — Plan of Action (Almost Done)

A prioritized, developer-friendly list of updates and fixes. Use this as the single source of truth for what’s left to ship.

---

## Client voice note (summary)

From client demo + voice message — keep in mind when implementing:

- **Flow he likes:** Scene heading → Action → Tab to Character → Dialogue; character suggestions (J, Security Guard, Ben Vegas) in dialogue/parenthetical; learning new names; Cmd+1–5 for format shortcuts. He’s happy with this.
- **New ask — character suggestions in ACTION:** When typing in an **action** block, suggest character names (same list as in dialogue) so he can autocomplete names in action lines (e.g. “J walks over” → suggest “J”). “That’ll be a huge helper.”
- **Stats / accountability:** He wants streak-style accountability: total pages, **days in a row** (we have), **weeks in a row**, **months in a row**; “how long for Act 1 / entire script”; ability to **compare/compete** (e.g. “write this project faster than the other one”).
- **Alerts:** Reminder to phone or when streak is at risk (e.g. “four hours to whatever time”). We already have in-app `StreakReminderBanner`; push/phone reminders are future scope.
- **Format shortcuts:** Uses Cmd+1 (scene heading), Cmd+2 (Cut to) and Cmd+3 (Fade in) most; others rarely. Keep all for other users.
- **Auto-save:** Noted Mac auto-save; no change requested.

### Suggested order & effort

| Order | Item | Effort | Notes |
|-------|------|--------|--------|
| 1st | Format 1–8 remain selected (§1) | Quick | Small, contained change; good first win. |
| 2nd | Night mode text color lag (§4) | Quick | Bug fix; no product design needed. |
| 3rd | Stats page UI (§6) | Medium | Polish; can be done in parallel with others. |
| 4th | Saving design (§2) | Medium | Do before or alongside page break so save format can include page structure. |
| 5th | Page break / pagination (§5) | Large | Depends on or should align with save format (page nodes). |

§3 (Character lines) is reference only — no code change.

---

## 1. Format options (1–8) — keep selected when in use

**Goal:** When the user clicks a format option (1–8) in the Format Panel, that option stays selected/active until they change block type or move the cursor.

**Current behavior:** Clicking a format sets `currentElementType`, but the Format Panel can snap back to a different type because the selection-change logic overwrites it.

**Root cause:** In `ScreenplayEditor.tsx`, a `selectionchange` listener (around lines 1225–1226) calls `onElementTypeChange(elements[elementIndex].type)` on every selection change. After a format click, the block is converted to the new type, but either:
- The listener runs before the DOM/elements state is updated, or
- The listener always “corrects” to the element-at-cursor type and overwrites the user’s choice.

**Done when:** Clicking a format (1–8) leaves that option visibly selected in the Format Panel and it stays selected until the user moves the cursor or clicks another format.

**Verify by:** Click format 5 (Dialogue), type in the editor — format 5 stays selected. Click elsewhere in the doc or another format — panel updates. Repeat for other formats.

**Implementation notes:**
- [x] Differentiate “user chose type via Format Panel” vs “cursor moved.”
- [x] After a format button click: set `currentElementType`, apply the type to the current block (existing logic), then prevent the next `selectionchange` from overwriting (e.g. ref: `userJustChangedTypeRef`), **or** ensure elements + DOM are updated so that when `selectionchange` runs, the element at cursor already has the new type.
- [x] Key files: `frontend/src/components/FormatPanel.tsx` (buttons 1–8, `isActive = currentElementType === item.type`), `frontend/src/components/ScreenplayEditor.tsx` (selectionchange listener, `applyCurrentElementType`), `frontend/src/pages/Editor.tsx` (`currentElementType` state).

---

## 2. Saving — design from the ground up

**Goal:** A clear, end-to-end save design: when we save, what we save, where it lives, and how the user sees it.

**Current state:** `frontend/src/utils/autoSave.ts` runs every 30s and creates a project version with `scenes` + `elements`; `manualSave()` exists. No unified strategy, conflict handling, or clear “last saved” UX.

**Done when:** Strategy is documented, persistence path is clear, and the user can see when the doc was last saved (and optionally trigger a manual save). If you add page nodes (§5), the save format should include them.

**Verify by:** Confirm “last saved at” appears and updates; trigger manual save (if present) and see success/error; reload project and confirm content matches.

**Implementation notes:**
- [ ] **Save strategy:** Decide and document: auto-only, manual-only, or both; interval; triggers (e.g. on blur, idle, navigation).
- [ ] **Data model:** Define exactly what is persisted (scenes, elements, future page nodes, metadata) and where (e.g. `project_versions` table, “current” doc).
- [ ] **Conflicts / multi-tab:** How to handle multiple tabs or concurrent edits (last-write-wins, conflict UI, etc.).
- [ ] **UX:** “Last saved at” indicator (decide placement: status bar, header, or sidebar so it’s visible but not intrusive), saving/error states, optional manual Save button and shortcut.
- [ ] **Resilience (optional):** Queue saves when offline; retry when back online.

---

## 3. Character “lines” — clarification (no code change required)

**How the app knows:** Backend counts **dialogue elements** per character. In `backend/src/utils/breakdownExtractor.ts`, `updateCharacterLineCount` sets `characters.line_count` to `COUNT(*)` of `elements` where `character_id` = that character and `type = 'DIALOGUE'`. So “lines” = number of DIALOGUE blocks, not visual lines on the page.

**Usefulness:** Good for presence (“how much does this character speak”), casting/breakdowns, and stats (e.g. Stats page “total lines”). If you ever need “visual lines” for pagination, add a separate calculation (e.g. using `frontend/src/utils/pagination.ts` or layout measurement).

---

## 4. Night mode — editor text should switch to white (no lag)

**Goal:** In dark/night mode, editor body text is white immediately when the user toggles theme; no visible lag or delay.

**Current setup:** Editor content in `ScreenplayEditor.tsx` uses `color: colors.text` (from `getSportsThemeColors(theme)`). When `theme` updates in `Editor`, the component should re-render with the new color.

**Done when:** Toggling to dark mode updates the editor body text to white in the same frame (no visible delay). Theme state lives in `Editor.tsx`; toggle is in `SidebarNavigation.tsx` / `TopNavigationBar.tsx` → re-render path is Editor → ScreenplayEditor → content div.

**Verify by:** Toggle theme to dark; editor text should be white immediately (no fade or delay). Toggle back to light; text should be black immediately.

**Likely causes of lag:**
- [x] **Transitions:** A `transition` on `color` (e.g. `transition: 'all 0.2s'`) on the editor container or a parent — remove or narrow so `color` is not transitioned.
- [x] **Overriding CSS:** Global or scoped rules (e.g. `.ProseMirror`, `.element-content`, contenteditable) setting `color` and overriding the inline style, or updating in a later paint.
- [x] **Re-render path:** Confirm the node with `color: colors.text` is the same one that re-renders when `theme` changes (no intermediate wrapper that doesn’t receive `theme`).

**Implementation notes:**
- [x] Search codebase for `transition` and `color` on the editor content area and its ancestors; remove or restrict transitions for text color in the editor.
- [x] Ensure editor container (and any portal/ref-attached node) receives `theme` and re-renders in the same cycle as the rest of the app. *(Fixed: wrapper elements inherit color from container so theme updates apply immediately.)*

---

## 5. Page break / paginated view (large feature)

**Goal:** Automatic page breaks and a paginated view so that when content fills one standard screenplay page, a new page appears; pagination is identical on save and reload.

**Spec (condensed):**
- **Page:** US Letter 8.5×11 in; Courier Prime (or Courier New) 12pt; ~54–56 lines per page; margins 1.5" L, 1" R, 1" T, 1" B.
- **UI:** Each page is a visual “sheet” (white background, shadow, border, page number at bottom); pages stacked vertically in a scrollable container.
- **Data model:** Document has a page structure (e.g. `doc → page+`); each page node contains existing blocks (scene heading, action, character, dialogue, etc.). Save/load and export use this structure so pagination is preserved.
- **Behavior:** Typing past full page → auto-split to new page (debounced); backspace at start of page → merge with previous if there’s room; manual page break (e.g. Ctrl+Shift+Enter or Insert > Page Break); undo/redo and copy/paste work across pages; page numbers update live.

**Done when:** Full script paginates into visual pages that match the spec; save/reload and export preserve the same page breaks; cursor and editing work across page boundaries.

**Verify by:** Type until a page fills → new page appears with overflow; reload doc → same page breaks; delete from top of page → content flows up from next page; manual page break works; undo/redo and copy/paste across pages work.

**Dependency:** Align with §2 (Saving) so the persisted format can store page structure (e.g. page nodes or equivalent). A longer, Tiptap-focused spec exists elsewhere; adapt for this app’s custom editor.

**Consider:** Ship as an optional **Page view** mode (vs current “Draft” view) so users can fall back to continuous editing if needed; iterate on pagination without blocking everyone.

**Implementation notes:**
- [x] **Visible page breaks (shipped):** Automatic breaks at ~55 lines per page (estimation); **manual break** via **Ctrl+Shift+Enter** (or Cmd+Shift+Enter) after current block. Each new page shows as a sheet (card with shadow, “— N —” at bottom). Forced breaks are in state only (reset on scene change); persistence can be added later.
- [ ] **Editor stack:** This codebase uses a custom contenteditable/block-based editor (elements, `syncElementsFromDOM`), **not** Tiptap. So either: (a) implement a custom page model (PageNode, measure height, split/merge by block or word), or (b) migrate to Tiptap and use a pagination extension (e.g. tiptap-pages, tiptap-extension-pagination).
- [ ] **Schema:** Define top-level page structure (e.g. `doc → page+`); each page holds current block types.
- [ ] **Measure:** Implement or reuse `measurePageHeight` (e.g. getBoundingClientRect or hidden measurement div) and max content height per page (~54–56 lines).
- [ ] **Split/merge:** `splitPageIfNeeded` (overflow → new page, split at block or word boundary); `mergePagesIfPossible` when a page has room after deletion.
- [ ] **Undo/redo:** Define strategy for page splits/merges in the undo stack (or document v1 limitation if undo across page boundaries is partial).
- [ ] **Performance:** For 120+ page scripts, consider virtualizing or lazy-rendering pages (or document tested limits).
- [ ] **Revisions & export:** Confirm revision mode and FDX/PDF export work with page structure (revisions live inside page nodes; export uses same page boundaries). Reuse or extend existing `pdfExport` / FDX pipeline.
- [ ] **UI:** Stacked page “cards”; cursor/selection across pages; manual page break command and shortcut.
- [ ] **Persistence:** Save/load and PDF export use the same page structure.
- [ ] Existing `frontend/src/utils/pagination.ts` (e.g. `estimateLines`, `getPageNumber`) is for estimation only; the full “page break method” is this paginated view + persisted page nodes.

**Out of scope for this phase:** CONT'D on continued dialogue, strict orphan/widow rules, “(CONTINUED)” at bottom of page — defer to a later iteration.

---

## 5b. Character suggestions in ACTION (client ask)

**Goal:** When the user is typing in an **action** block, suggest project character names (same as in dialogue) so they can autocomplete names in action text (e.g. typing “J” or “Sec” → suggest “J” / “Security Guard”).

**Current state:** Character suggestions appear in dialogue/character blocks (e.g. `CharacterSuggestions` in `ScreenplayEditor.tsx`). Action blocks do not trigger suggestions.

**Done when:** In an action element, typing triggers the same (or similar) character-name suggestions; user can select to insert/complete the name. *(Implemented: suggest on last-word prefix in ACTION; replace that word on select.)*

**Verify by:** In an action line, type the start of a known character name (e.g. “J” or “Ben”) and confirm a suggestion dropdown appears; select one and the name is inserted.

**Implementation notes:**
- [x] Reuse or extend character-suggestion logic so it runs when cursor is in an element with `type === 'ACTION'` (and optionally other narrative blocks), not only dialogue/character.
- [x] Key files: `ScreenplayEditor.tsx`, `CharacterSuggestions.tsx`; consider `getElementAtCursor()` + `elements[elementIndex].type` to decide when to show suggestions.

---

## 6. Stats page UI — more depth and character

**Goal:** Make the Stats page feel more organized, layered, and on-brand (sports theme).

**Current state:** `frontend/src/pages/Stats.tsx` — flat cards, borders, icon accents; functional but minimal hierarchy.

**Done when:** Stats are grouped into clear sections, the page has noticeable depth (e.g. shadows/layers), and key numbers are the clear focal points while staying on-brand.

**Verify by:** Open Stats; confirm sections are distinct, key metrics stand out, and the page feels on-brand (sports theme) in both light and dark mode.

**Implementation notes:**
- [x] **Hierarchy:** Group stats into clear sections (e.g. Overview, By scene, Characters, Locations, Progress to goal) with headings and spacing.
- [x] **Depth:** Add subtle depth (e.g. shadows, layering, or a background strip) so sections feel distinct; keep contrast and readability in light and dark themes.
- [x] **Character:** Use sports theme consistently (typography, red accent, bold labels); consider one or two signature elements (e.g. progress ring/bar for “pages to target”) to give the page personality.
- [x] **Scanability:** Use typography and alignment so key numbers (total pages, words, character count) are focal; secondary info (e.g. scene list, “total lines”) slightly de-emphasized but still organized.

**Client ask (voice note):** Strengthen accountability: show **days in a row** (already), consider **weeks in a row**, **months in a row**; “how long for Act 1 / entire script”; **compare projects** (e.g. “write this project faster than the other one”). Alerts (phone / streak-at-risk) — in-app reminder exists (`StreakReminderBanner`); push/phone = future.

---

## Summary table

| # | Item                         | Type        | Effort | Main action |
|---|------------------------------|-------------|--------|-------------|
| 1 | Format 1–8 remain selected   | UX fix      | Quick  | Prevent selectionchange from overwriting currentElementType after format click; keep panel in sync. |
| 2 | Saving designed from ground up | Design + impl | Medium | Define strategy, data model, conflicts, UX; implement and wire UI. |
| 3 | Character lines              | Reference   | —      | No change; backend counts DIALOGUE elements; useful for presence/breakdowns. |
| 4 | Night mode text color lag    | Bug         | Quick  | Ensure editor color follows theme; remove/limit transition on color; check CSS overrides. |
| 5 | Page break / pagination      | Feature     | Large  | Page model + measure + split/merge + UI + persistence; align with §2. |
| 5b | Character suggestions in action | Feature  | Medium | Suggest character names when typing in action blocks (client ask). |
| 6 | Stats page UI                | Polish      | Medium | Hierarchy, depth, sports-theme character, scanability; client: streaks, compare. |

---

## How to check each feature

Use this when testing or demoing for the client.

| Item | How to verify |
|------|----------------|
| **§1 Format 1–8 stay selected** | Open editor, click format 5 (Dialogue). Type in the doc. Format 5 should stay selected in the Format Panel. Click another block or another format — panel should update. Repeat for Cmd+1, Cmd+2, etc. |
| **§2 Saving** | After implemented: confirm “last saved at” appears and updates; use manual save if present; reload project and confirm content is unchanged. |
| **§4 Night mode** | Toggle theme to dark (sidebar or top bar). Editor body text should turn white **immediately** (no fade/delay). Toggle to light — text black immediately. |
| **§5 Page break** | **Auto:** Add enough content (~55 lines’ worth, e.g. long action/dialogue) → a “new page” sheet appears with “— 2 —” at bottom. **Manual:** Put cursor in any block and press **Ctrl+Shift+Enter** (Windows) or **Cmd+Shift+Enter** (Mac) → page break inserts after that block. Forced breaks reset when you switch scenes (persistence not yet implemented). |
| **§5b Character in action** | When implemented: put cursor in an action line, type “J” or start of a character name → suggestion dropdown appears; select one → name inserted. |
| **§6 Stats** | Open Stats for a project. Check: sections are clear (Overview, By scene, Characters, etc.); depth/shadows on-brand; key numbers (pages, words, streak) stand out; works in light and dark. Client also wants days/weeks/months streaks and project comparison (backlog). |
| **Streaks / reminder** | Write on two consecutive days → Stats “days in a row” increases. Skip a day after a streak → `StreakReminderBanner` can show “Don’t break your streak” (already in app). |

---

*Last updated: plan derived from product and codebase review; client voice note and verification steps added. Check off items as they’re completed.*
