import { chromium } from 'playwright';

async function verifyAll() {
  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║  VERIFYING INVOICE/QUOTE EDIT, CONFIRMATION, INVENTORY & PRINTS    ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝\n');

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    // 1. Check Billing Inventory Integration
    console.log('▶ 1. Testing /billing Inventory Integration...');
    await page.goto('http://localhost:3000/billing', { waitUntil: 'networkidle' });
    
    // Check for "+ Add from Inventory" button
    const addInvBtn = page.locator('button:has-text("Add from Inventory")');
    const hasAddInvBtn = await addInvBtn.count();
    console.log(`  ✓ "+ Add from Inventory" button present: ${hasAddInvBtn > 0}`);
    if (hasAddInvBtn === 0) throw new Error('Missing "+ Add from Inventory" button on /billing');

    await addInvBtn.click();
    await page.waitForTimeout(500);

    // Verify modal opened
    const invModalTitle = page.locator('text=Select Equipment from Inventory');
    console.log(`  ✓ Inventory Picker modal opened: ${(await invModalTitle.count()) > 0}`);

    // Click "Add to Bill" on the first equipment item (which adds item and auto-closes modal)
    const firstAdd = page.locator('button:has-text("Add to Bill")').first();
    await firstAdd.click();
    await page.waitForTimeout(600);

    // Take screenshot of billing page with items
    await page.screenshot({ path: 'test/billing-verified-new.png' });
    console.log('  ✓ Saved test/billing-verified-new.png');

    // 2. Check Quotations Edit & Confirmation
    console.log('\n▶ 2. Testing /quotations Edit & Confirm to Invoice...');
    await page.goto('http://localhost:3000/quotations', { waitUntil: 'networkidle' });

    // Verify Edit button exists
    const editQuoteBtns = page.locator('button:has-text("Edit")');
    const editQuoteCount = await editQuoteBtns.count();
    console.log(`  ✓ Quotations have Edit buttons: ${editQuoteCount > 0}`);
    if (editQuoteCount === 0) throw new Error('No Edit buttons found on /quotations');

    // Click Edit on the first quotation
    await editQuoteBtns.first().click();
    await page.waitForTimeout(500);

    // Verify Edit Quotation dialog is open
    const editQuoteDialog = page.locator('text=Edit Rate Quotation & Hire Agreement');
    console.log(`  ✓ Edit Quotation modal opened: ${(await editQuoteDialog.count()) > 0}`);

    // Close the edit modal
    await page.click('button:has-text("Cancel")');
    await page.waitForTimeout(300);

    // Verify Confirm to Invoice button exists
    const confirmBtns = page.locator('button:has-text("Confirm to Invoice")');
    const confirmCount = await confirmBtns.count();
    console.log(`  ✓ "Confirm to Invoice →" buttons present: ${confirmCount > 0}`);
    if (confirmCount === 0) throw new Error('No Confirm to Invoice buttons found on /quotations');

    // Click Confirm on first quotation
    await confirmBtns.first().click();
    await page.waitForTimeout(500);

    // Verify Confirm modal opened
    const confirmModalTitle = page.locator('text=Confirm Quotation to Tax Invoice');
    console.log(`  ✓ Confirm to Invoice modal opened: ${(await confirmModalTitle.count()) > 0}`);

    // Close confirm modal
    await page.click('button:has-text("Cancel")');
    await page.waitForTimeout(300);

    // Verify Quotation Print Preview
    console.log('  Testing Quotation Print Preview...');
    await page.locator('button:has-text("Print")').first().click();
    await page.waitForTimeout(600);
    await page.emulateMedia({ media: 'print' });
    const quotePdf = await page.pdf({ format: 'A4', printBackground: true });
    console.log(`  ✓ Quotation A4 PDF generated: ${quotePdf.length} bytes`);
    if (quotePdf.length < 20000) throw new Error(`Quotation print is blank! (${quotePdf.length} bytes)`);

    await page.emulateMedia({ media: 'screen' });
    await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
    await page.waitForTimeout(300);

    // 3. Check Invoices Edit & Print
    console.log('\n▶ 3. Testing /invoices Edit & Print...');
    await page.goto('http://localhost:3000/invoices', { waitUntil: 'networkidle' });

    // Verify Edit button exists on invoice rows
    const editInvBtns = page.locator('button:has-text("Edit")');
    const editInvCount = await editInvBtns.count();
    console.log(`  ✓ Invoices have Edit buttons: ${editInvCount > 0}`);
    if (editInvCount === 0) throw new Error('No Edit buttons found on /invoices');

    // Click Edit on first invoice
    await editInvBtns.first().click();
    await page.waitForTimeout(500);

    // Verify Edit Invoice modal opened
    const editInvDialog = page.locator('text=Edit Tax Invoice');
    console.log(`  ✓ Edit Invoice modal opened: ${(await editInvDialog.count()) > 0}`);

    // Check line items table in modal
    const rentalLines = page.locator('select:has-text("RENTAL")');
    console.log(`  ✓ Line items with sections present: ${(await rentalLines.count()) > 0}`);

    // Take screenshot of Edit Invoice modal
    await page.screenshot({ path: 'test/invoice-edit-modal.png' });
    console.log('  ✓ Saved test/invoice-edit-modal.png');

    // Close edit modal
    await page.click('button:has-text("Cancel")');
    await page.waitForTimeout(300);

    // Check Invoice Print
    console.log('  Testing Invoice Print Preview...');
    await page.locator('button:has-text("Print")').first().click();
    await page.waitForTimeout(600);
    await page.emulateMedia({ media: 'print' });
    const invPdf = await page.pdf({ format: 'A4', printBackground: true });
    console.log(`  ✓ Invoice A4 PDF generated: ${invPdf.length} bytes`);
    if (invPdf.length < 20000) throw new Error(`Invoice print is blank! (${invPdf.length} bytes)`);

    await page.emulateMedia({ media: 'screen' });
    await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
    await page.waitForTimeout(300);

    // 4. Verify no stuck dimming overlay
    console.log('\n▶ 4. Verifying screen brightness / no stuck dimming overlays...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    const overlays = page.locator('[data-radix-dialog-overlay], .backdrop-blur');
    const overlayCount = await overlays.count();
    console.log(`  ✓ Open overlays on dashboard: ${overlayCount} (must be 0)`);
    if (overlayCount !== 0) throw new Error(`Stuck overlay detected on dashboard! Count: ${overlayCount}`);

    await page.screenshot({ path: 'test/dashboard-verified-clean.png' });
    console.log('  ✓ Saved test/dashboard-verified-clean.png');

    console.log('\n✅ ALL VERIFICATIONS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('❌ Verification failed:', err);
    throw err;
  } finally {
    await browser.close();
  }
}

verifyAll().catch(() => process.exit(1));
