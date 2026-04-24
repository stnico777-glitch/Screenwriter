# Editor Verification Checklist

Use this checklist before client demos or release to ensure the screenplay editor works as the client expects. Check off each item as you verify it.

---

## 1. Writing Flow (Client's Preferred Flow)

- [ ] **Scene heading → Action → Tab to Character → Dialogue**
  - Create a scene heading (e.g., "INT. COFFEE SHOP - DAY"), press Enter
  - Cursor moves to Action block
  - Press Tab (or click Character in Format Panel) to create Character block
  - Type character name, press Enter → cursor moves to Dialogue block
  - Type dialogue, press Enter → cursor moves to Action block

- [ ] **Smart Type on Enter**
  - After CHARACTER block, Enter creates DIALOGUE
  - After DIALOGUE block, Enter creates ACTION
  - After SCENE_HEADING block, Enter creates ACTION
  - After PARENTHETICAL block, Enter creates DIALOGUE

---

## 2. Format Panel (1–8)

- [ ] **Format buttons apply to current block**
  - Click "1 Scene Heading" → current block becomes Scene Heading
  - Click "2 Action" → current block becomes Action
  - Click "3 Character" → current block becomes Character
  - Click "4 Parenthetical" → current block becomes Parenthetical
  - Click "5 Dialogue" → current block becomes Dialogue
  - Click "6 Transition" → current block becomes Transition
  - Click "7 Shot" → current block becomes Shot
  - Click "0 Unformatted Text" → current block becomes Note

- [ ] **Format stays selected while typing**
  - Click format 5 (Dialogue), type in the editor → format 5 stays highlighted in the panel
  - Move cursor to another block → panel updates to show that block's format
  - Click another format → panel updates immediately

---

## 3. Keyboard Shortcuts (Cmd+1–5)

- [ ] **Cmd+1** (Mac) / **Ctrl+1** (Windows) → Inserts new Scene Heading block
- [ ] **Cmd+2** → Inserts new Transition block with "CUT TO:"
- [ ] **Cmd+3** → Inserts new Transition block with "FADE IN."
- [ ] **Cmd+4** → Inserts new Transition block with "DISSOLVE TO:"
- [ ] **Cmd+5** → Inserts new Transition block with "FADE TO BLACK"

---

## 4. Character Suggestions

- [ ] **In ACTION blocks**
  - Type the start of a character name (e.g., "J" or "Ben" or "Sec")
  - Dropdown appears with matching character names
  - Click one or press Tab/Enter → name is inserted, replacing the partial word
  - Press Escape → dropdown dismisses

- [ ] **In CHARACTER blocks**
  - Type the start of a character name
  - Dropdown appears
  - Select one → block content replaced with full name, cursor advances to Dialogue

- [ ] **Character list**
  - Suggestions include characters from breakdown + characters used in the script
  - New names typed in CHARACTER blocks are learned for future suggestions

---

## 5. Page Breaks

- [ ] **Automatic pagination**
  - Add enough content (~55 lines) → new page appears with "— 2 —" at bottom
  - Pages 3, 4, 5+ appear as content grows
  - Each page is a visual "sheet" (white, shadow, border)

- [ ] **Manual page break**
  - Put cursor in any block
  - Press **Cmd+Shift+Enter** (Mac) or **Ctrl+Shift+Enter** (Windows)
  - Page break inserts after that block

- [ ] **Page count in status bar**
  - Status bar shows correct page count (PAGES 1, 2, 3, etc.)

---

## 6. Saving & Status Bar

- [ ] **Auto-save**
  - Type in editor, wait ~2 seconds → status shows "SAVING" (red dot), then "SAVED" (gray dot)

- [ ] **Last saved at**
  - After save, status bar shows "Saved X min ago" or "Saved at HH:MM"
  - Timestamp updates periodically (e.g., every 30 sec)

- [ ] **Reload persistence**
  - Type content, wait for save, refresh page → content is still there

---

## 7. Status Bar & Metrics

- [ ] **Words** count updates as you type
- [ ] **Pages** count matches visible page breaks
- [ ] **Characters** count updates (character count in script)

---

## 8. Theme (Light / Dark)

- [ ] **Toggle to dark mode**
  - Editor text turns white immediately (no lag)
  - Page cards and background switch to dark theme

- [ ] **Toggle to light mode**
  - Editor text turns black immediately
  - Page cards stay white, background light gray

---

## 9. Editor Layout & Polish

- [ ] **Editor centered**
  - Editor content (page cards) is horizontally centered in the app
  - Gray/off-white area around pages is even on left and right

- [ ] **Page appearance (Google Docs style)**
  - Page cards: white background, subtle border, shadow
  - Clear contrast between page and surrounding background
  - Pages feel like "paper on a desk"

- [ ] **Caret position**
  - Typing cursor (caret) appears directly next to the last character typed
  - No gap or offset between text and cursor

---

## 10. Stats Page

- [ ] **Sections**
  - Overview (words, pages, characters)
  - Writing Streak (days, weeks, months in a row)
  - Progress to goal
  - By scene
  - Characters & locations

- [ ] **Streaks**
  - "X days in a row" displays
  - "X weeks in a row" displays when applicable
  - "X months in a row" displays when applicable

- [ ] **Theme**
  - Stats page works in light and dark mode
  - Sports theme (red accent, typography) consistent

---

## 11. Streak Reminder

- [ ] **Streak at risk**
  - After writing on consecutive days, skip a day
  - `StreakReminderBanner` can show "Don't break your streak" (or similar)

---

## 12. Export

- [ ] **PDF export**
  - Export button works, PDF downloads with screenplay content

- [ ] **FDX export**
  - Export FDX button works, .fdx file downloads

---

## 13. Scene Navigation

- [ ] **Scene list**
  - Sidebar or Navigator shows scene list
  - Click scene → editor loads that scene's content

- [ ] **Create new scene**
  - Can create new scene from Format Panel (Scenes tab) or elsewhere
  - New scene appears in list, can switch to it

---

## 14. Edge Cases

- [ ] **Empty scene**
  - New/empty scene loads with one empty Action block
  - Can type immediately

- [ ] **No scene selected**
  - "Select a scene to start writing" (or similar) shown when no scene selected

- [ ] **Format panel collapsed**
  - Collapse/expand button works
  - Editor area adjusts when panel opens/closes

---

## Quick Smoke Test (5 min)

1. Open editor, select a scene
2. Type "INT. LOCATION - DAY", press Enter
3. Type "J walks in.", press Enter
4. Click "3 Character" in Format Panel, type "J", select from dropdown
5. Type "Hello there.", press Enter
6. Click "1 Scene Heading" in Format Panel → current block becomes Scene Heading
7. Add ~60 lines of content → verify page 2, 3 appear
8. Toggle dark mode → text turns white
9. Wait for save → status shows "Saved X min ago"
10. Refresh page → content persists

---

*Reference: docs/almostdone.md, client voice note summary*
