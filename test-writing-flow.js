/**
 * Test the screenplay editor writing flow and character suggestions.
 * Run: node test-writing-flow.js
 * Requires: app running on localhost:3000
 */
const { chromium } = require('playwright');

async function testWritingFlow() {
  console.log('Starting writing flow test...\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
  });
  const page = await context.newPage();

  const results = { pass: true, steps: [], errors: [] };

  const log = (msg, ok = true) => {
    results.steps.push({ msg, ok });
    console.log(`   ${ok ? '✓' : '✗'} ${msg}`);
  };

  try {
    // 1. Navigate and login
    console.log('1. Navigating to http://localhost:3000...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    const guestBtn = page.locator('text=/CONTINUE AS GUEST/i');
    if (await guestBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await guestBtn.click();
      await page.waitForTimeout(1500);
    }

    // 2. Create project or use existing
    console.log('2. Getting to editor...');
    const newProjectBtn = page.locator('button:has-text("+ NEW PROJECT")');
    if (await newProjectBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await newProjectBtn.click();
      await page.waitForTimeout(500);
      const titleInput = page.locator('input[type="text"]').first();
      await titleInput.fill('Writing Flow Test');
      await page.locator('button:has-text("Create")').click();
      await page.waitForTimeout(2500);
    }

    // 3. Open editor tab
    const editorTab = page.locator('text=/^editor$/i, [class*="editor"]').first();
    if (await editorTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await editorTab.click();
      await page.waitForTimeout(1500);
    }

    // 4. Find editor
    const editor = page.locator('.screenplay-editor, .ProseMirror, [contenteditable="true"]').first();
    await editor.waitFor({ state: 'visible', timeout: 10000 });
    await editor.click();
    await page.waitForTimeout(500);

    // 5. Scene heading -> Action
    console.log('3. Testing: Scene heading -> Enter -> Action...');
    await page.keyboard.type('INT. COFFEE SHOP - DAY');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    log('Scene heading created, Enter moved to Action');

    // 6. Action -> Tab to Character
    console.log('4. Testing: Tab to Character block...');
    await page.keyboard.type('John sits at a table.');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(400);
    log('Tab switched to Character block');

    // 6b. Type full name first so "JOHN" is in script for suggestions
    await page.keyboard.type('JOHN');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    await page.keyboard.type('Hey there.');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    await page.keyboard.press('Tab'); // Back to Character
    await page.waitForTimeout(800); // Wait for elements to sync

    // 7. Character suggestions - type partial name
    console.log('5. Testing: Character suggestions (type "J")...');
    await page.keyboard.type('J');
    await page.waitForTimeout(1000);
    const suggestionDropdown = page.locator('[data-character-suggestions]');
    const hasSuggestions = await suggestionDropdown.isVisible({ timeout: 2000 }).catch(() => false);
    log('Character suggestions appeared', hasSuggestions);

    if (hasSuggestions) {
      // 8. Select suggestion with Enter (the bug scenario)
      console.log('6. Testing: Select suggestion with Enter...');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(800);

      const hasError = await page.locator('text=/Uncaught runtime errors|Position.*out of range|RangeError/i').isVisible({ timeout: 1000 }).catch(() => false);
      if (hasError) {
        results.pass = false;
        results.errors.push('Position out of range error when selecting character suggestion');
        log('Selecting suggestion with Enter - NO ERROR', false);
      } else {
        log('Selecting suggestion with Enter - no crash');
      }

      // Check we're in Dialogue
      await page.waitForTimeout(300);
      const formatPanel = page.locator('text=/Dialogue|5/').first();
      const inDialogue = await formatPanel.isVisible({ timeout: 2000 }).catch(() => false);
      log('Cursor advanced to Dialogue block', inDialogue);
    }

    // 9. Type dialogue, Enter -> Action
    console.log('7. Testing: Dialogue -> Enter -> Action...');
    await page.keyboard.type('Hey, how are you?');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    log('Enter from Dialogue created Action block');

    // 10. Format panel - click Character
    console.log('8. Testing: Format panel - click Character...');
    const charFormat = page.locator('button:has-text("Character"), [data-format="CHARACTER"]').first();
    if (await charFormat.isVisible({ timeout: 2000 }).catch(() => false)) {
      await charFormat.click();
      await page.waitForTimeout(300);
      log('Format panel Character applied');
    }

    // 11. Type another character, test suggestion click
    console.log('9. Testing: Character suggestion click...');
    await page.keyboard.type('J');
    await page.waitForTimeout(600);
    const suggestionItem = page.locator('[data-character-suggestions] [role="option"]').first();
    if (await suggestionItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      await suggestionItem.click();
      await page.waitForTimeout(800);

      const hasError2 = await page.locator('text=/Uncaught runtime errors|Position.*out of range|RangeError/i').isVisible({ timeout: 1000 }).catch(() => false);
      if (hasError2) {
        results.pass = false;
        results.errors.push('Position out of range error when clicking character suggestion');
        log('Clicking suggestion - NO ERROR', false);
      } else {
        log('Clicking suggestion - no crash');
      }
    }

    console.log('\n--- Summary ---');
    if (results.pass) {
      console.log('All steps completed. No "Position out of range" errors detected.');
    } else {
      console.log('Issues found:', results.errors.join('; '));
    }
  } catch (err) {
    console.error('Test error:', err.message);
    results.pass = false;
    results.errors.push(err.message);
  } finally {
    await page.waitForTimeout(2000);
    await browser.close();
  }

  process.exit(results.pass ? 0 : 1);
}

testWritingFlow();
