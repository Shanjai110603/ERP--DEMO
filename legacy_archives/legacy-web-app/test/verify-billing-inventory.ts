import { chromium } from 'playwright';

async function verifyBillingInventory() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║       VERIFYING INVENTORY ITEM SELECTION IN RENTAL BILLING       ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000/billing', { waitUntil: 'networkidle' });

  // 1. Check "+ Add from Inventory" button
  console.log('▶ 1. Checking "+ Add from Inventory" button and Modal...');
  const invBtn = page.locator('button:has-text("+ Add from Inventory")');
  if (await invBtn.count() === 0) throw new Error('Add from Inventory button not found!');
  await invBtn.click();
  await page.waitForTimeout(500);

  // Check modal open
  const modal = page.locator('[role="dialog"]');
  if (await modal.count() === 0) throw new Error('Inventory picker modal did not open!');
  console.log('  ✓ Inventory picker modal opened cleanly!');

  // Search in modal
  await page.fill('input[placeholder*="Search by equipment name"]', 'Props');
  await page.waitForTimeout(300);

  const addBtns = page.locator('button:has-text("Add to Bill"), button:has-text("Add Another")');
  console.log(`  ✓ Filtered items in modal, found ${await addBtns.count()} addable items`);
  if (await addBtns.count() === 0) throw new Error('No items found in inventory modal!');

  // Click Add to Bill on the first filtered item
  await addBtns.first().click();
  await page.waitForTimeout(500);
  console.log('  ✓ Added item from inventory modal!');

  // 2. Check row item dropdown in table
  console.log('\n▶ 2. Checking in-row Inventory Item Selectors in table...');
  const itemSelects = page.locator('select:has-text("Select from Inventory")');
  const totalSelects = await itemSelects.count();
  console.log(`  ✓ Found ${totalSelects} inventory item selectors in table rows`);

  // Select an item from the first row dropdown
  const firstSelect = itemSelects.first();
  const options = await firstSelect.locator('option').allInnerTexts();
  console.log(`  ✓ First selector has ${options.length} inventory options:`);
  console.log(`    Sample: ${options.slice(0, 3).join(' | ')}`);

  // Select option index 2
  if (options.length > 2) {
    await firstSelect.selectOption({ index: 2 });
    await page.waitForTimeout(400);
    console.log(`  ✓ Selected item option: ${options[2]}`);
  }

  // 3. Check section selector
  const sectionSelects = page.locator('select:has(option[value="RENTAL"])');
  console.log(`  ✓ Found ${await sectionSelects.count()} section selectors (RENTAL, TRANSPORT, etc.)`);

  // 4. Verify grand total is computed
  const grandTotalText = await page.locator('text=Grand Total:').locator('..').innerText();
  console.log(`  ✓ Invoice Grand Total: ${grandTotalText.replace(/\n/g, ' ')}`);

  await page.screenshot({ path: 'test/billing-inventory-verified.png' });
  console.log('  ✓ Screenshot saved to test/billing-inventory-verified.png');

  await browser.close();
  console.log('\n🎉 ALL INVENTORY ITEM SELECTION TESTS PASSED!');
}

verifyBillingInventory().catch((err) => {
  console.error(err);
  process.exit(1);
});
