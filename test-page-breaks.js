const { chromium } = require('playwright');

async function testPageBreaks() {
  console.log('Starting page break test...\n');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  const results = {
    pass: true,
    blockers: [],
    details: []
  };

  try {
    // Navigate to localhost:3000
    console.log('1. Navigating to http://localhost:3000...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Check if we need to login as guest
    console.log('2. Checking for login page...');
    const guestButton = page.locator('text=/CONTINUE AS GUEST/i');
    if (await guestButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      console.log('   - Clicking "Continue as Guest"...');
      await guestButton.click();
      await page.waitForTimeout(2000);
    }

    // Create a new project
    console.log('3. Creating new project...');
    
    // Wait for projects page to load
    await page.waitForTimeout(2000);
    
    // Click the "+ NEW PROJECT" button
    const newProjectButton = page.locator('button:has-text("+ NEW PROJECT")');
    await newProjectButton.click();
    await page.waitForTimeout(1000);
    
    // Fill in project title in the modal/form
    console.log('   - Filling in project details...');
    const titleInput = page.locator('input[type="text"]').first();
    await titleInput.fill('Test Project for Page Breaks');
    await page.waitForTimeout(500);
    
    // Click Create button
    const createButton = page.locator('button:has-text("Create")');
    await createButton.click();
    await page.waitForTimeout(3000); // Wait for project to be created and page to navigate

    // Try to find editor tab or button
    console.log('4. Looking for editor tab...');
    const editorTab = page.locator('text=/^editor$/i, [class*="editor"]').first();
    if (await editorTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await editorTab.click();
      await page.waitForTimeout(2000);
    }

    // Find the editor content area
    console.log('5. Finding editor content area...');
    const editorContent = page.locator('.screenplay-editor, .ProseMirror, [contenteditable="true"]').first();
    await editorContent.waitFor({ state: 'visible', timeout: 10000 });
    
    // Click into the editor
    await editorContent.click();
    await page.waitForTimeout(500);

    console.log('6. Typing content to reach 5 pages...');
    
    // Type enough content to reach 5 pages
    // Each page is approximately 54 lines, so we need ~270 lines total
    // We'll type paragraphs of action text (most common screenplay element)
    const paragraphText = 'The character walks through the dimly lit corridor, their footsteps echoing against the cold stone walls. Shadows dance across the ancient tapestries hanging from the ceiling. A sense of unease fills the air as they approach the heavy wooden door at the end of the hall.';
    
    // Type approximately 90 paragraphs (should give us 5+ pages)
    for (let i = 0; i < 90; i++) {
      await editorContent.type(`${paragraphText} Paragraph ${i + 1}.`);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter'); // Extra line break between paragraphs
      
      // Log progress every 15 paragraphs
      if ((i + 1) % 15 === 0) {
        console.log(`   - Typed ${i + 1} paragraphs...`);
      }
      
      // Brief pause every 30 paragraphs to let pagination update
      if ((i + 1) % 30 === 0) {
        await page.waitForTimeout(1000);
      }
    }

    console.log('7. Waiting for pagination to stabilize...');
    await page.waitForTimeout(3000);

    console.log('8. Checking page breaks and page numbers...\n');

    // Check for page numbers 1-5
    const pageNumberChecks = [];
    for (let pageNum = 1; pageNum <= 5; pageNum++) {
      const pageNumberElement = page.locator(`text=/—\\s*${pageNum}\\s*—/`).first();
      const isVisible = await pageNumberElement.isVisible({ timeout: 2000 }).catch(() => false);
      
      if (isVisible) {
        // Get the bounding box to check position
        const box = await pageNumberElement.boundingBox();
        
        if (box) {
          // Check if it's bottom-center positioned
          // Page width is 816px, so center should be around 408px (±50px tolerance)
          const pageContainer = page.locator('.screenplay-editor, [style*="width: 816px"]').first();
          const containerBox = await pageContainer.boundingBox().catch(() => null);
          
          let isBottomCenter = true;
          let positionDetails = '';
          
          if (containerBox) {
            const centerX = containerBox.x + (containerBox.width / 2);
            const elementCenterX = box.x + (box.width / 2);
            const horizontalOffset = Math.abs(elementCenterX - centerX);
            
            positionDetails = `(x: ${Math.round(elementCenterX)}, expected center: ${Math.round(centerX)}, offset: ${Math.round(horizontalOffset)}px)`;
            
            if (horizontalOffset > 50) {
              isBottomCenter = false;
              results.blockers.push(`Page ${pageNum} number is not horizontally centered ${positionDetails}`);
              results.pass = false;
            }
          }
          
          pageNumberChecks.push({
            page: pageNum,
            visible: true,
            bottomCenter: isBottomCenter,
            position: positionDetails
          });
          
          console.log(`   ✓ Page ${pageNum}: Number visible ${positionDetails}`);
        } else {
          pageNumberChecks.push({
            page: pageNum,
            visible: true,
            bottomCenter: false,
            position: 'Could not get bounding box'
          });
          results.blockers.push(`Page ${pageNum} number visible but position could not be verified`);
          console.log(`   ⚠ Page ${pageNum}: Number visible but position could not be verified`);
        }
      } else {
        pageNumberChecks.push({
          page: pageNum,
          visible: false,
          bottomCenter: false
        });
        results.blockers.push(`Page ${pageNum} number is not visible`);
        results.pass = false;
        console.log(`   ✗ Page ${pageNum}: Number NOT visible`);
      }
    }

    // Check visual consistency of page breaks (1->2, 2->3, 3->4, 4->5)
    console.log('\n9. Checking page break visual consistency...\n');
    
    // Take screenshots of each page boundary
    const pageHeight = 1056; // From SCREENPLAY_LAYOUT_SPEC
    const scrollContainer = page.locator('.screenplay-editor-wrapper, [style*="overflow: auto"]').first();
    
    for (let i = 1; i < 5; i++) {
      const nextPage = i + 1;
      console.log(`   Checking page break ${i} -> ${nextPage}...`);
      
      // Scroll to the boundary between pages
      const scrollPosition = (i * pageHeight) - 300; // Show some of current page and next page
      await scrollContainer.evaluate((el, pos) => {
        el.scrollTop = pos;
      }, scrollPosition);
      
      await page.waitForTimeout(500);
      
      // Check if both page numbers are visible at the boundary
      const currentPageNum = page.locator(`text=/—\\s*${i}\\s*—/`).first();
      const nextPageNum = page.locator(`text=/—\\s*${nextPage}\\s*—/`).first();
      
      const currentVisible = await currentPageNum.isVisible({ timeout: 1000 }).catch(() => false);
      const nextVisible = await nextPageNum.isVisible({ timeout: 1000 }).catch(() => false);
      
      // Take a screenshot of this boundary
      await page.screenshot({ 
        path: `/Users/nicolasherrera/Screenwriter/page-break-${i}-to-${nextPage}.png`,
        fullPage: false 
      });
      
      if (currentVisible && nextVisible) {
        console.log(`   ✓ Page break ${i} -> ${nextPage}: Both page numbers visible at boundary`);
        results.details.push(`Page break ${i}->${nextPage}: Visual consistency OK`);
      } else if (!currentVisible && nextVisible) {
        console.log(`   ⚠ Page break ${i} -> ${nextPage}: Only next page number visible`);
        results.details.push(`Page break ${i}->${nextPage}: Only next page visible`);
      } else if (currentVisible && !nextVisible) {
        console.log(`   ⚠ Page break ${i} -> ${nextPage}: Only current page number visible`);
        results.details.push(`Page break ${i}->${nextPage}: Only current page visible`);
      } else {
        console.log(`   ✗ Page break ${i} -> ${nextPage}: Neither page number visible`);
        results.blockers.push(`Page break ${i}->${nextPage}: Page numbers not visible at boundary`);
        results.pass = false;
      }
    }

    // Take a full screenshot for reference
    await page.screenshot({ 
      path: '/Users/nicolasherrera/Screenwriter/full-editor-view.png',
      fullPage: true 
    });

    console.log('\n10. Verifying page count in status bar...');
    const statusBar = page.locator('text=/PAGES/i').first();
    if (await statusBar.isVisible({ timeout: 2000 }).catch(() => false)) {
      const statusText = await statusBar.textContent();
      console.log(`   Status bar shows: ${statusText}`);
      results.details.push(`Status bar: ${statusText}`);
    }

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    results.pass = false;
    results.blockers.push(`Test error: ${error.message}`);
    
    // Take error screenshot
    await page.screenshot({ 
      path: '/Users/nicolasherrera/Screenwriter/error-screenshot.png' 
    }).catch(() => {});
  } finally {
    await page.waitForTimeout(2000); // Keep browser open briefly for observation
    await browser.close();
  }

  // Print results
  console.log('\n' + '='.repeat(80));
  console.log('TEST RESULTS');
  console.log('='.repeat(80));
  console.log(`\nStatus: ${results.pass ? '✅ PASS' : '❌ FAIL'}\n`);
  
  if (results.blockers.length > 0) {
    console.log('BLOCKERS:');
    results.blockers.forEach((blocker, i) => {
      console.log(`  ${i + 1}. ${blocker}`);
    });
    console.log('');
  }
  
  if (results.details.length > 0) {
    console.log('DETAILS:');
    results.details.forEach((detail, i) => {
      console.log(`  - ${detail}`);
    });
    console.log('');
  }
  
  console.log('Screenshots saved:');
  console.log('  - full-editor-view.png');
  console.log('  - page-break-1-to-2.png');
  console.log('  - page-break-2-to-3.png');
  console.log('  - page-break-3-to-4.png');
  console.log('  - page-break-4-to-5.png');
  console.log('='.repeat(80) + '\n');

  return results;
}

// Run the test
testPageBreaks()
  .then(results => {
    process.exit(results.pass ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
