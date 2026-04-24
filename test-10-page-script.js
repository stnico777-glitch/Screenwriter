/**
 * Fast smoke test that exercises all 8 Format Panel options and export flow.
 * Run: npm run chrometester  OR  node test-10-page-script.js
 * Requires: app running on localhost:3000
 */
const { chromium } = require('playwright');

const TYPING_DELAY = 10;
const BLOCK_PAUSE = 60;

const SCENE_HEADINGS = [
  'INT. COFFEE SHOP - MORNING',
  'EXT. PARK - DAY',
  'INT. OFFICE - LATER',
  'INT. APARTMENT - NIGHT',
  'EXT. STREET - RAIN',
];

const TRANSITIONS = ['CUT TO:', 'FADE IN.', 'DISSOLVE TO:', 'FADE TO BLACK'];

const ACTION_LINES = [
  'Sarah enters, rain dripping from her coat.',
  'The room is silent. A clock ticks.',
  'Papers scatter across the desk.',
  'He stares out the window. Traffic below.',
  'She picks up the phone. Hesitates.',
  'The door creaks open. No one there.',
  'Coffee steams. The morning begins.',
  'A photograph. A memory. A choice.',
];

const CHARACTERS = ['SARAH', 'JAMES', 'DETECTIVE', 'ANNA', 'BARTENDER', 'STRANGER'];

const PARENTHETICALS = ['(beat)', '(whispers)', '(cold)', '(sighs)', '(to himself)'];

const DIALOGUE_LINES = [
  'We need to talk.',
  'I never thought it would come to this.',
  'Tell me the truth. For once.',
  'It is what it is.',
  'I cannot do this anymore.',
  'There is always another way.',
  'What did you expect?',
  'Some things cannot be undone.',
];

const SHOT_LINES = [
  "CLOSE ON - Sarah's hands",
  'WIDE SHOT - The park',
  'OVER THE SHOULDER - James',
  'POV - Through the window',
  'CUT TO - The clock',
];

const NOTE_LINES = [
  '[Production: insert B-roll]',
  '[VFX: add rain]',
  '[Note: revise later]',
  '[Continuity: match previous scene]',
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function clickFormat(page, formatType) {
  const btn = page.locator(`[data-format="${formatType}"]`).first();
  if (await btn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await btn.click();
    await page.waitForTimeout(120);
  } else {
    console.warn(`   Format "${formatType}" not found`);
  }
}

async function getEditor(page) {
  const editor = page.locator('.screenplay-editor-root .ProseMirror, .ProseMirror, [contenteditable="true"]').first();
  await editor.waitFor({ state: 'visible', timeout: 10000 });
  return editor;
}

async function typeBlock(page, text, thenEnter = true) {
  const editor = await getEditor(page);
  await editor.click({ timeout: 5000 });
  try {
    await editor.type(text, { delay: TYPING_DELAY, timeout: 15000 });
  } catch {
    // One retry after re-focusing editor makes test much more stable.
    await page.waitForTimeout(200);
    await editor.click({ timeout: 5000 });
    await editor.type(text, { delay: TYPING_DELAY, timeout: 15000 });
  }
  if (thenEnter) {
    await page.waitForTimeout(BLOCK_PAUSE);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(BLOCK_PAUSE);
  }
}

async function main() {
  console.log('Screenwriter Smoke Test - Format Panel + Export\n');
  console.log('Chrome will open and run a short deterministic flow.\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  try {
    console.log('1. Navigating to http://localhost:3000...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    const guestBtn = page.locator('text=/CONTINUE AS GUEST/i');
    if (await guestBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await guestBtn.click();
      await page.waitForTimeout(1500);
    }

    console.log('2. Creating project...');
    const newProjectBtn = page.locator('button:has-text("+ NEW PROJECT")');
    if (await newProjectBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await newProjectBtn.click();
      await page.waitForTimeout(500);
      await page.locator('input[type="text"]').first().fill('10-Page Pagination Test');
      await page.locator('button:has-text("Create")').click();
      await page.waitForTimeout(2500);
    }

    const editorTab = page.locator('text=/^editor$/i, [class*="editor"]').first();
    if (await editorTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await editorTab.click();
      await page.waitForTimeout(1500);
    }

    const editor = await getEditor(page);
    await editor.click();
    await page.waitForTimeout(500);

    // Ensure Format Panel is expanded and on Format tab
    const expandBtn = page.locator('button[title="Expand Format Panel"]');
    if (await expandBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expandBtn.click();
      await page.waitForTimeout(300);
    }
    const formatTab = page.locator('button:has-text("format")').first();
    if (await formatTab.isVisible({ timeout: 1000 }).catch(() => false)) {
      await formatTab.click();
      await page.waitForTimeout(200);
    }

    console.log('3. Writing smoke content using all 8 format options...\n');

    await clickFormat(page, 'SCENE_HEADING');
    await typeBlock(page, SCENE_HEADINGS[0]);

    await clickFormat(page, 'ACTION');
    await typeBlock(page, ACTION_LINES[0]);

    await clickFormat(page, 'CHARACTER');
    await typeBlock(page, CHARACTERS[0]);

    await clickFormat(page, 'PARENTHETICAL');
    await typeBlock(page, PARENTHETICALS[0]);

    await clickFormat(page, 'DIALOGUE');
    await typeBlock(page, DIALOGUE_LINES[0]);

    await clickFormat(page, 'TRANSITION');
    await typeBlock(page, TRANSITIONS[0]);

    await clickFormat(page, 'SHOT');
    await typeBlock(page, SHOT_LINES[0]);

    await clickFormat(page, 'NOTE');
    await typeBlock(page, NOTE_LINES[0]);

    console.log('\n4. Waiting for save indicators to settle...');
    await page.waitForTimeout(3000);

    const statusPages = await page.locator('text=/PAGES\\s+\\d+/').first().textContent().catch(() => '');
    const pageNumbers = await page.locator('text=/—\\s*\\d+\\s*—/').count();
    console.log(`   Status bar: ${statusPages}`);
    console.log(`   Page numbers visible: ${pageNumbers}`);

    console.log('\n5. Exporting PDF...');
    const exportPdfBtn = page.locator('button[title="Export PDF"]').first();
    if (await exportPdfBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15000 }),
        exportPdfBtn.click()
      ]);
      const path = await download.path();
      console.log(`   PDF downloaded: ${path}`);
    } else {
      console.log('   Export PDF button not found (may need to be on editor tab)');
    }

    console.log('\n6. Exporting FDX...');
    const exportFdxBtn = page.locator('button:has-text("FDX"), [title="Export FDX"]').first();
    if (await exportFdxBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15000 }),
        exportFdxBtn.click()
      ]);
      const path = await download.path();
      console.log(`   FDX downloaded: ${path}`);
    } else {
      console.log('   Export FDX button not found');
    }

    console.log('\nSmoke test complete. Browser will stay open 5 seconds.');
    await page.waitForTimeout(5000);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await browser.close();
  }
}

main();
