import { chromium } from 'playwright';
import path from 'path';

async function run() {
  console.log('🚀 Verifying /ledgers Print Preview & Layout in Chrome...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });

  const page = await context.newPage();
  const outDir = 'C:\\Users\\shanj\\.gemini\\antigravity\\brain\\09b65180-7f95-41ed-8964-c737f1bcaca7\\scratch';

  await page.goto('http://localhost:3000/ledgers', { waitUntil: 'networkidle' });

  // 1. Switch to Party Statement tab
  console.log('--- 1. Testing Party Statement Print Modal ---');
  await page.click('button:has-text("Party Statement & Ledger")');
  await page.waitForTimeout(400);

  // Click Print Statement button
  const printStatementBtn = page.locator('button:has-text("Print Statement")').first();
  await printStatementBtn.click();
  await page.waitForTimeout(600);

  // Verify modal is open
  const modal = page.locator('[role="dialog"]');
  const isModalVisible = await modal.isVisible();
  console.log(`Modal open: ${isModalVisible}`);

  if (isModalVisible) {
    // Check Close button clearance from action buttons
    const printDocBtn = modal.locator('button:has-text("Print Statement")');
    const closeXBtn = modal.locator('button:has(svg.lucide-x)').first();

    if (await printDocBtn.isVisible() && await closeXBtn.isVisible()) {
      const printBox = await printDocBtn.boundingBox();
      const closeBox = await closeXBtn.boundingBox();

      if (printBox && closeBox) {
        const distance = closeBox.x - (printBox.x + printBox.width);
        console.log(`✓ Clearance between Print button and Close "X": ${Math.round(distance)}px gap`);
      }
    }

    // Check A4 document elements
    const a4Doc = modal.locator('.a4-print-document');
    if (await a4Doc.isVisible()) {
      const a4Box = await a4Doc.boundingBox();
      console.log(`✓ A4 Document size: width=${Math.round(a4Box?.width || 0)}px, height=${Math.round(a4Box?.height || 0)}px`);

      // Verify formal letterhead exists
      const hasLetterhead = await a4Doc.locator('text=SRI AMMAN').first().isVisible();
      const hasTitle = await a4Doc.locator('text=STATEMENT OF ACCOUNT').first().isVisible();
      const hasBank = await a4Doc.locator('text=Bank Remittance').first().isVisible();
      const hasSignatory = await a4Doc.locator('text=Authorized Signatory').first().isVisible();

      console.log(`✓ Letterhead present: ${hasLetterhead}`);
      console.log(`✓ Formal Title present: ${hasTitle}`);
      console.log(`✓ Bank Details present: ${hasBank}`);
      console.log(`✓ Signatory Block present: ${hasSignatory}`);
    }

    await page.screenshot({ path: path.join(outDir, 'statement-a4-preview.png') });
    console.log('✓ Captured statement-a4-preview.png');

    // Switch to 80mm Thermal mode
    console.log('--- 2. Testing 80mm Thermal Mode ---');
    await modal.locator('button:has-text("80mm Thermal")').click();
    await page.waitForTimeout(400);

    const thermalSlip = modal.locator('.thermal-receipt-container');
    if (await thermalSlip.isVisible()) {
      const thermalBox = await thermalSlip.boundingBox();
      console.log(`✓ Thermal slip width: ${Math.round(thermalBox?.width || 0)}px`);
    }

    await page.screenshot({ path: path.join(outDir, 'statement-thermal-preview.png') });
    console.log('✓ Captured statement-thermal-preview.png');

    // Close modal
    await modal.locator('button:has(svg.lucide-x)').first().click();
    await page.waitForTimeout(400);
  }

  // 3. Test Financial Report Print modal (Balance Sheet)
  console.log('--- 3. Testing Balance Sheet Report Print Modal ---');
  await page.click('button:has-text("Balance Sheet")');
  await page.waitForTimeout(400);

  const printReportBtn = page.locator('button:has-text("Print Report")').first();
  if (await printReportBtn.isVisible()) {
    await printReportBtn.click();
    await page.waitForTimeout(600);

    const finModal = page.locator('[role="dialog"]');
    if (await finModal.isVisible()) {
      const hasBsTitle = await finModal.locator('text=BALANCE SHEET (FINANCIAL POSITION STATEMENT)').isVisible();
      console.log(`✓ Balance Sheet Formal Statement present: ${hasBsTitle}`);
      await page.screenshot({ path: path.join(outDir, 'balance-sheet-report-preview.png') });
      console.log('✓ Captured balance-sheet-report-preview.png');
    }
  }

  await browser.close();
  console.log('🎉 Ledgers print verification complete!');
}

run().catch((err) => {
  console.error('Error during verification:', err);
  process.exit(1);
});
