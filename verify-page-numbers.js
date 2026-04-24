const { chromium } = require('playwright');

async function verifyPageNumbers() {
  console.log('Starting detailed page number verification...\n');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  const results = {
    pass: true,
    pageNumbers: [],
    blockers: []
  };

  try {
    // Navigate and login
    console.log('1. Navigating to the existing project...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const guestButton = page.locator('text=/CONTINUE AS GUEST/i');
    if (await guestButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await guestButton.click();
      await page.waitForTimeout(2000);
    }

    // Click on the first project (should be our test project)
    const firstProject = page.locator('[style*="cursor: pointer"]').first();
    if (await firstProject.isVisible({ timeout: 5000 }).catch(() => false)) {
      await firstProject.click();
      await page.waitForTimeout(3000);
    }

    console.log('2. Finding editor and page structure...\n');
    
    // Wait for editor to be visible
    const editorContent = page.locator('.screenplay-editor, .ProseMirror').first();
    await editorContent.waitFor({ state: 'visible', timeout: 10000 });
    
    const scrollContainer = page.locator('.screenplay-editor-wrapper, [style*="overflow: auto"]').first();
    
    // Scroll to top first
    await scrollContainer.evaluate(el => el.scrollTop = 0);
    await page.waitForTimeout(1000);

    console.log('3. Checking each page number individually...\n');

    const pageHeight = 1056; // From SCREENPLAY_LAYOUT_SPEC
    
    for (let pageNum = 1; pageNum <= 5; pageNum++) {
      console.log(`   Checking Page ${pageNum}:`);
      
      // Scroll to show the bottom of this page (where the page number should be)
      const scrollPosition = (pageNum * pageHeight) - 400; // Show bottom portion of page
      await scrollContainer.evaluate((el, pos) => {
        el.scrollTop = pos;
      }, scrollPosition);
      
      await page.waitForTimeout(800);
      
      // Look for the page number
      const pageNumberElement = page.locator(`text=/—\\s*${pageNum}\\s*—/`).first();
      const isVisible = await pageNumberElement.isVisible({ timeout: 2000 }).catch(() => false);
      
      if (isVisible) {
        const box = await pageNumberElement.boundingBox();
        
        if (box) {
          // Calculate center position
          const elementCenterX = box.x + (box.width / 2);
          const viewportCenterX = 1920 / 2;
          const horizontalOffset = Math.abs(elementCenterX - viewportCenterX);
          
          console.log(`      ✓ Page number "— ${pageNum} —" is visible`);
          console.log(`      - Position: x=${Math.round(box.x)}, y=${Math.round(box.y)}`);
          console.log(`      - Center X: ${Math.round(elementCenterX)} (viewport center: ${viewportCenterX})`);
          console.log(`      - Horizontal offset from center: ${Math.round(horizontalOffset)}px`);
          
          results.pageNumbers.push({
            page: pageNum,
            visible: true,
            centered: horizontalOffset < 100,
            position: { x: box.x, y: box.y, width: box.width, height: box.height }
          });
        } else {
          console.log(`      ⚠ Page number visible but position could not be determined`);
          results.pageNumbers.push({
            page: pageNum,
            visible: true,
            centered: false
          });
        }
      } else {
        console.log(`      ✗ Page number "— ${pageNum} —" is NOT visible`);
        results.blockers.push(`Page ${pageNum} number not visible`);
        results.pass = false;
        results.pageNumbers.push({
          page: pageNum,
          visible: false,
          centered: false
        });
      }
      
      // Take a screenshot of this page
      await page.screenshot({ 
        path: `/Users/nicolasherrera/Screenwriter/page-${pageNum}-detail.png`,
        fullPage: false 
      });
      
      console.log(`      - Screenshot saved: page-${pageNum}-detail.png\n`);
    }

    console.log('4. Checking page break transitions...\n');
    
    for (let i = 1; i < 5; i++) {
      const nextPage = i + 1;
      
      // Scroll to show the boundary between pages
      const scrollPosition = (i * pageHeight) - 300;
      await scrollContainer.evaluate((el, pos) => {
        el.scrollTop = pos;
      }, scrollPosition);
      
      await page.waitForTimeout(500);
      
      // Check if we can see both page numbers
      const currentPageNum = page.locator(`text=/—\\s*${i}\\s*—/`).first();
      const nextPageNum = page.locator(`text=/—\\s*${nextPage}\\s*—/`).first();
      
      const currentVisible = await currentPageNum.isVisible({ timeout: 1000 }).catch(() => false);
      const nextVisible = await nextPageNum.isVisible({ timeout: 1000 }).catch(() => false);
      
      console.log(`   Page ${i} → ${nextPage} boundary:`);
      console.log(`      - Page ${i} number visible: ${currentVisible ? '✓' : '✗'}`);
      console.log(`      - Page ${nextPage} number visible: ${nextVisible ? '✓' : '✗'}`);
      
      if (!currentVisible && !nextVisible) {
        console.log(`      ⚠ Neither page number visible at boundary\n`);
      } else {
        console.log(`      ✓ Page break is visually consistent\n`);
      }
    }

    console.log('5. Final verification - scrolling through all pages...\n');
    
    // Smooth scroll through the document
    for (let scroll = 0; scroll < pageHeight * 5; scroll += 500) {
      await scrollContainer.evaluate((el, pos) => {
        el.scrollTop = pos;
      }, scroll);
      await page.waitForTimeout(100);
    }
    
    await page.waitForTimeout(1000);
    
    // Take final screenshot
    await page.screenshot({ 
      path: '/Users/nicolasherrera/Screenwriter/final-verification.png',
      fullPage: true 
    });

  } catch (error) {
    console.error('\n❌ Verification failed with error:', error.message);
    results.pass = false;
    results.blockers.push(`Error: ${error.message}`);
    
    await page.screenshot({ 
      path: '/Users/nicolasherrera/Screenwriter/verification-error.png' 
    }).catch(() => {});
  } finally {
    await page.waitForTimeout(2000);
    await browser.close();
  }

  // Print results
  console.log('\n' + '='.repeat(80));
  console.log('DETAILED VERIFICATION RESULTS');
  console.log('='.repeat(80));
  console.log(`\nStatus: ${results.pass ? '✅ PASS' : '❌ FAIL'}\n`);
  
  console.log('PAGE NUMBERS:');
  results.pageNumbers.forEach(pn => {
    const status = pn.visible ? '✅' : '❌';
    const centered = pn.centered ? '(centered)' : '(not centered)';
    console.log(`  ${status} Page ${pn.page}: ${pn.visible ? 'Visible ' + centered : 'Not visible'}`);
  });
  console.log('');
  
  if (results.blockers.length > 0) {
    console.log('BLOCKERS:');
    results.blockers.forEach((blocker, i) => {
      console.log(`  ${i + 1}. ${blocker}`);
    });
    console.log('');
  }
  
  console.log('Screenshots saved:');
  for (let i = 1; i <= 5; i++) {
    console.log(`  - page-${i}-detail.png`);
  }
  console.log('  - final-verification.png');
  console.log('='.repeat(80) + '\n');

  return results;
}

// Run the verification
verifyPageNumbers()
  .then(results => {
    process.exit(results.pass ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
