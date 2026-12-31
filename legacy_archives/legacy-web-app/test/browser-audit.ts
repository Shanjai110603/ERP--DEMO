import { chromium } from 'playwright';

interface Issue {
  route: string;
  type: 'CONSOLE_ERROR' | 'ALIGNMENT' | 'OVERLAP' | 'OVERFLOW' | 'FUNCTIONALITY';
  description: string;
  details?: any;
}

const issues: Issue[] = [];

async function runBrowserAudit() {
  console.log('🚀 Launching Chrome browser for full UI/UX & Functionality Audit...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });

  const page = await context.newPage();

  page.on('requestfailed', (req) => {
    console.log(`  [Request Failed]: ${req.url()} - ${req.failure()?.errorText}`);
  });

  page.on('response', (res) => {
    if (res.status() >= 400) {
      console.log(`  [HTTP ${res.status()}]: ${res.url()}`);
    }
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore React 19 / Recharts known inert warnings if any
      if (!text.includes('deprecated') && !text.includes('favicon')) {
        issues.push({
          route: page.url(),
          type: 'CONSOLE_ERROR',
          description: `Browser console error: ${text}`,
        });
      }
    }
  });

  page.on('pageerror', (err) => {
    issues.push({
      route: page.url(),
      type: 'CONSOLE_ERROR',
      description: `Unhandled page exception: ${err.message}`,
    });
  });

  const routes = [
    '/',
    '/billing',
    '/challans',
    '/invoices',
    '/quotations',
    '/purchases',
    '/equipment',
    '/parties',
    '/vouchers',
    '/ledgers',
    '/repair',
    '/settings',
    '/gst',
    '/audit-trail',
  ];

  console.log('\n--- 1. Testing Route Navigation & Horizontal Overflow ---');
  for (const r of routes) {
    const url = `http://localhost:3000${r}`;
    await page.goto(url, { waitUntil: 'networkidle' });

    // Check for unwanted horizontal body overflow (common UX bug)
    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });

    if (hasHorizontalOverflow) {
      const diff = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      issues.push({
        route: r,
        type: 'OVERFLOW',
        description: `Page has unwanted horizontal overflow: scrollWidth exceeds clientWidth by ${diff}px`,
      });
      console.log(`  ❌ [${r}] Horizontal overflow detected (+${diff}px)`);
    } else {
      console.log(`  ✓ [${r}] Clean layout, no horizontal overflow`);
    }
  }

  console.log('\n--- 2. Auditing /invoices Print Preview & Overlap ---');
  await page.goto('http://localhost:3000/invoices', { waitUntil: 'networkidle' });
  // Find first Print button in the invoices table
  const invoicePrintBtn = page.locator('button:has-text("Print")').first();
  if (await invoicePrintBtn.isVisible()) {
    await invoicePrintBtn.click();
    await page.waitForTimeout(600);

    // Verify modal is open
    const modal = page.locator('[role="dialog"]');
    if (await modal.isVisible()) {
      // Find Print Document button and Close X button inside modal
      const printDocBtn = modal.locator('button:has-text("Print Document")');
      const closeXBtn = modal.locator('button:has(svg.lucide-x)').first();

      if (await printDocBtn.isVisible() && await closeXBtn.isVisible()) {
        const printBox = await printDocBtn.boundingBox();
        const closeBox = await closeXBtn.boundingBox();

        if (printBox && closeBox) {
          const overlap = !(
            printBox.x + printBox.width < closeBox.x ||
            closeBox.x + closeBox.width < printBox.x ||
            printBox.y + printBox.height < closeBox.y ||
            closeBox.y + closeBox.height < printBox.y
          );

          if (overlap) {
            issues.push({
              route: '/invoices',
              type: 'OVERLAP',
              description: 'Modal Close "X" button still overlaps the Print Document button!',
              details: { printBox, closeBox },
            });
            console.log('  ❌ Invoices modal: Close "X" overlaps Print Document button!');
          } else {
            const distance = closeBox.x - (printBox.x + printBox.width);
            console.log(`  ✓ Invoices modal: Clean clearance between Print and Close "X" (${Math.round(distance)}px gap)`);
          }
        }
      }

      // Check A4 sheet dimensions
      const a4Doc = modal.locator('.a4-print-document');
      if (await a4Doc.isVisible()) {
        const a4Box = await a4Doc.boundingBox();
        console.log(`  ✓ A4 document size in preview: width=${Math.round(a4Box?.width || 0)}px, height=${Math.round(a4Box?.height || 0)}px`);
      } else {
        issues.push({
          route: '/invoices',
          type: 'ALIGNMENT',
          description: '.a4-print-document container not rendered or not visible in A4 preview',
        });
      }

      // Switch to 80mm thermal mode
      const thermalTab = modal.locator('button:has-text("Thermal")');
      if (await thermalTab.isVisible()) {
        await thermalTab.click();
        await page.waitForTimeout(300);
        const thermalDoc = modal.locator('.thermal-receipt-container');
        if (await thermalDoc.isVisible()) {
          const thBox = await thermalDoc.boundingBox();
          console.log(`  ✓ 80mm Thermal slip in preview: width=${Math.round(thBox?.width || 0)}px`);
        } else {
          issues.push({
            route: '/invoices',
            type: 'ALIGNMENT',
            description: '.thermal-receipt-container not visible when Thermal mode is active',
          });
        }
      }

      // Close modal
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  }

  console.log('\n--- 3. Auditing /challans Print Preview & Outward/Inward Modals ---');
  await page.goto('http://localhost:3000/challans', { waitUntil: 'networkidle' });

  // Test Challan Print Modal
  const challanPrintBtn = page.locator('button:has-text("Print")').first();
  if (await challanPrintBtn.isVisible()) {
    await challanPrintBtn.click();
    await page.waitForTimeout(600);

    const modal = page.locator('[role="dialog"]');
    if (await modal.isVisible()) {
      const printNowBtn = modal.locator('button:has-text("Print Now")');
      const closeXBtn = modal.locator('button:has(svg.lucide-x)').first();

      if (await printNowBtn.isVisible() && await closeXBtn.isVisible()) {
        const printBox = await printNowBtn.boundingBox();
        const closeBox = await closeXBtn.boundingBox();

        if (printBox && closeBox) {
          const overlap = !(
            printBox.x + printBox.width < closeBox.x ||
            closeBox.x + closeBox.width < printBox.x ||
            printBox.y + printBox.height < closeBox.y ||
            closeBox.y + closeBox.height < printBox.y
          );

          if (overlap) {
            issues.push({
              route: '/challans',
              type: 'OVERLAP',
              description: 'Challan modal: Close "X" overlaps Print Now button!',
              details: { printBox, closeBox },
            });
            console.log('  ❌ Challans modal: Close "X" overlaps Print button!');
          } else {
            const distance = closeBox.x - (printBox.x + printBox.width);
            console.log(`  ✓ Challans modal: Clean clearance between Print and Close "X" (${Math.round(distance)}px gap)`);
          }
        }
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  }

  console.log('\n--- 4. Auditing /quotations Modal & Print Preview ---');
  await page.goto('http://localhost:3000/quotations', { waitUntil: 'networkidle' });
  const newQuoteBtn = page.locator('button:has-text("New Quotation")');
  if (await newQuoteBtn.isVisible()) {
    await newQuoteBtn.click();
    await page.waitForTimeout(500);

    const quoteModal = page.locator('[role="dialog"]');
    if (await quoteModal.isVisible()) {
      // Check table columns in quotation creation modal
      const headers = await quoteModal.locator('thead th').allInnerTexts();
      console.log('  ✓ Quotation modal headers:', headers.join(' | '));

      // Test adding line
      const addLineBtn = quoteModal.locator('button:has-text("Add Equipment Line")');
      await addLineBtn.click();
      await page.waitForTimeout(200);

      // Verify delete button
      const delBtns = quoteModal.locator('tbody tr button');
      const count = await delBtns.count();
      console.log(`  ✓ Quotation modal item rows: ${count}`);

      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  }

  console.log('\n--- 5. Auditing /purchases Inward Purchase Modal ---');
  await page.goto('http://localhost:3000/purchases', { waitUntil: 'networkidle' });
  const inwardPurchaseBtn = page.locator('button:has-text("Inward Purchase")');
  if (await inwardPurchaseBtn.isVisible()) {
    await inwardPurchaseBtn.click();
    await page.waitForTimeout(500);

    const purchaseModal = page.locator('[role="dialog"]');
    if (await purchaseModal.isVisible()) {
      const headers = await purchaseModal.locator('thead th').allInnerTexts();
      console.log('  ✓ Purchase modal headers:', headers.join(' | '));

      // Check footer total
      const footerText = await purchaseModal.locator('tfoot').innerText();
      console.log('  ✓ Purchase modal footer totals:', footerText.replace(/\n/g, ' '));

      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  }

  console.log('\n--- 6. Auditing /billing Grid, Deletions, and Cascade ---');
  await page.goto('http://localhost:3000/billing', { waitUntil: 'networkidle' });

  // Check initial rows count
  let rowCount = await page.locator('table tbody tr').count();
  console.log(`  ✓ Initial billing lines: ${rowCount}`);

  // Test deleting all rows
  while (rowCount > 0) {
    const delBtn = page.locator('table tbody tr button[title="Remove line"]').first();
    if (await delBtn.isVisible()) {
      await delBtn.click();
      await page.waitForTimeout(100);
      rowCount = await page.locator('table tbody tr button[title="Remove line"]').count();
    } else {
      break;
    }
  }

  // Check if empty state is displayed
  const emptyNotice = page.locator('text=No billable lines in this invoice draft.');
  if (await emptyNotice.isVisible()) {
    console.log('  ✓ Billing table correctly displays empty state fallback when all lines removed!');
  } else {
    issues.push({
      route: '/billing',
      type: 'FUNCTIONALITY',
      description: 'Empty state notice not shown when billing lines are cleared',
    });
  }

  // Click Add Rental Line from empty state
  const addLineFromEmpty = page.locator('button:has-text("Add Rental Line")').first();
  if (await addLineFromEmpty.isVisible()) {
    await addLineFromEmpty.click();
    await page.waitForTimeout(200);
    const newCount = await page.locator('table tbody tr').count();
    console.log(`  ✓ Successfully added rental line from empty state. Current rows: ${newCount}`);
  }

  await browser.close();

  console.log('\n================ AUDIT SUMMARY ================');
  if (issues.length === 0) {
    console.log('🎉 ZERO UI/UX, ALIGNMENT, OVERLAP, OR CONSOLE ISSUES DETECTED!');
  } else {
    console.log(`⚠️ Found ${issues.length} issue(s):`);
    issues.forEach((iss, idx) => {
      console.log(`  ${idx + 1}. [${iss.type}] ${iss.route}: ${iss.description}`);
    });
  }
}

runBrowserAudit().catch((err) => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
