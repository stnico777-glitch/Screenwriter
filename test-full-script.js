/**
 * Types a ~25-page screenplay: Joey and his 3-year-old son, the next great hockey player.
 * Run: node test-full-script.js
 * Requires: app running on localhost:3000
 */
const { chromium } = require('playwright');

// ~54 lines per page, 25 pages = ~1350 lines
const TYPING_DELAY = 12; // ms between keystrokes
const BLOCK_PAUSE = 80;  // ms after Enter

const SCENE_HEADINGS = [
  'INT. COMMUNITY RINK - EARLY MORNING',
  'EXT. DRIVEWAY - DAY',
  'INT. JOEY\'S KITCHEN - MORNING',
  'INT. HOCKEY RINK - LATER',
  'EXT. BACKYARD - AFTERNOON',
  'INT. MINI RINK - DAY',
  'INT. SPORTS STORE - DAY',
  'INT. JOEY\'S LIVING ROOM - NIGHT',
  'EXT. POND - WINTER',
  'INT. ARENA LOCKER ROOM - DAY',
];

const TRANSITIONS = ['CUT TO:', 'FADE IN.', 'DISSOLVE TO:', 'SMASH CUT TO:'];

const ACTION_LINES = [
  'Joey laces up his son\'s tiny skates. The boy wobbles, grins.',
  'A plastic stick. A ball. The driveway. That\'s where it started.',
  'His son, three years old, pushes a chair across the kitchen floor.',
  'Skates. The kid can barely walk in them. But on ice? Different story.',
  'Joey watches from the boards. His chest swells.',
  'The puck slides. The boy chases. Falls. Gets up. Again.',
  'Tiny gloves. Tiny helmet. Heart the size of the rink.',
  'Joey holds his breath. The stick connects. The net ripples.',
  'Other parents stare. They\'ve never seen a three-year-old do that.',
  'Scraped knees. Bruised elbows. A smile that won\'t quit.',
  'Joey kneels. Wipes the ice from his son\'s face.',
  'The Zamboni rumbles past. Fresh ice. A fresh chance.',
  'His son points at the scoreboard. Doesn\'t know what it means. Yet.',
  'Joey remembers his own first goal. Thirty years ago. Feels like yesterday.',
  'The boy falls. Laughs. Gets up. Skates again.',
];

const CHARACTERS = ['JOEY', 'LITTLE JOEY', 'COACH MIKE', 'SARAH', 'ANNOUNCER', 'OTHER DAD', 'REFEREE', 'KID'];

const PARENTHETICALS = ['(to his son)', '(laughing)', '(proud)', '(whispers)', '(beat)', '(choked up)'];

const DIALOGUE_LINES = [
  'That\'s my boy. That\'s my boy right there.',
  'Daddy, I scored! I scored!',
  'You\'re gonna be great. You hear me? Great.',
  'Again. Let\'s do it again.',
  'He\'s three. Three years old.',
  'I\'ve never seen anything like it.',
  'Keep your stick on the ice, buddy.',
  'That\'s it. That\'s the one.',
  'You want to go again?',
  'Your kid\'s got something special.',
  'Daddy, can we practice?',
  'One more. Just one more.',
  'He\'s going to play in the show one day.',
  'I know, buddy. I know.',
  'That\'s hockey. That\'s my boy.',
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function clickFormat(page, formatType) {
  const btn = page.locator(`[data-format="${formatType}"]`).first();
  if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) {
    await btn.click();
    await page.waitForTimeout(150);
  } else {
    console.warn(`   Format "${formatType}" not found - is Format Panel expanded and on Format tab?`);
  }
}

async function typeBlock(page, editor, text, thenEnter = true) {
  await editor.type(text, { delay: TYPING_DELAY });
  if (thenEnter) {
    await page.waitForTimeout(BLOCK_PAUSE);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(BLOCK_PAUSE);
  }
}

async function main() {
    console.log('Starting: Joey & his son - the next great hockey player (age 3)...\n');
    console.log('Chrome will open. Watch the script being written.\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
  });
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
      await page.locator('input[type="text"]').first().fill('Joey\'s Boy - The Greatest Three-Year-Old');
      await page.locator('button:has-text("Create")').click();
      await page.waitForTimeout(2500);
    }

    const editorTab = page.locator('text=/^editor$/i, [class*="editor"]').first();
    if (await editorTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await editorTab.click();
      await page.waitForTimeout(1500);
    }

    const editor = page.locator('.screenplay-editor, .ProseMirror, [contenteditable="true"]').first();
    await editor.waitFor({ state: 'visible', timeout: 10000 });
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

    console.log('3. Writing script using Format Panel (Scene Heading, Action, Character, etc.)...\n');

    let lineCount = 0;
    const targetLines = 1350; // ~25 pages at ~54 lines/page
    let sceneIdx = 0;

    while (lineCount < targetLines) {
      // --- Transition between scenes (except first) ---
      if (sceneIdx > 0) {
        await clickFormat(page, 'TRANSITION');
        await typeBlock(page, editor, pick(TRANSITIONS));
        lineCount++;
        if (lineCount % 50 === 0) console.log(`   ... ${lineCount} lines (page ~${Math.ceil(lineCount / 54)})`);
      }

      // --- Scene Heading ---
      await clickFormat(page, 'SCENE_HEADING');
      const heading = SCENE_HEADINGS[sceneIdx % SCENE_HEADINGS.length];
      await typeBlock(page, editor, heading);
      lineCount++;
      if (lineCount % 50 === 0) console.log(`   ... ${lineCount} lines (page ~${Math.ceil(lineCount / 54)})`);

      // --- Action (2-4 blocks) ---
      const actionCount = 2 + (lineCount % 3);
      for (let a = 0; a < actionCount && lineCount < targetLines; a++) {
        await clickFormat(page, 'ACTION');
        await typeBlock(page, editor, pick(ACTION_LINES));
        lineCount++;
      }

      // --- Character, optional Parenthetical, Dialogue (3-6 exchanges per scene) ---
      const exchangeCount = 3 + (lineCount % 4);
      for (let e = 0; e < exchangeCount && lineCount < targetLines; e++) {
        await clickFormat(page, 'CHARACTER');
        await typeBlock(page, editor, pick(CHARACTERS));
        lineCount++;

        // Optional Parenthetical (~20% of the time)
        if (e % 5 === 2) {
          await clickFormat(page, 'PARENTHETICAL');
          await typeBlock(page, editor, pick(PARENTHETICALS));
          lineCount++;
        }

        await clickFormat(page, 'DIALOGUE');
        await typeBlock(page, editor, pick(DIALOGUE_LINES));
        lineCount++;
      }

      sceneIdx++;
    }

    console.log(`\n4. Done. Wrote ${lineCount} lines (~${Math.ceil(lineCount / 54)} pages).`);
    console.log('5. Waiting 5 seconds for pagination to settle...');
    await page.waitForTimeout(5000);

    const pageCount = await page.locator('text=/—\\s*\\d+\\s*—/').count();
    console.log(`   Page numbers visible: ${pageCount}`);

    console.log('\nTest complete. Browser will stay open 3 more seconds.');
    await page.waitForTimeout(3000);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await browser.close();
  }
}

main();
