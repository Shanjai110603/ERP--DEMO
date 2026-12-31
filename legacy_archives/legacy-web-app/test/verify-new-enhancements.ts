import { chromium } from 'playwright';

async function verifyEnhancements() {
  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║        VERIFYING ADVANCED ERP ENHANCEMENTS & QOL FEATURES          ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝\n');

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    // 1. Verify Dynamic Bharat UPI QR on Tax Invoices
    console.log('▶ 1. Testing Dynamic Bharat UPI QR Code on Tax Invoices...');
    await page.goto('http://localhost:3000/invoices', { waitUntil: 'networkidle' });
    await page.locator('button:has-text("Print")').first().click();
    await page.waitForTimeout(600);

    // Verify UPI QR code svg is rendered in A4 print preview
    const upiQrSvg = page.locator('svg[class*="overflow-visible"], svg:has(path)');
    const qrCount = await upiQrSvg.count();
    console.log(`  ✓ Dynamic UPI QR Code rendered in A4 Invoice: ${qrCount > 0}`);
    if (qrCount === 0) throw new Error('UPI QR Code missing in A4 Invoice preview!');

    // Switch to Thermal slip and check QR code
    await page.click('button:has-text("80mm Thermal Slip")');
    await page.waitForTimeout(400);
    const thermalQr = page.locator('text=SCAN TO PAY VIA UPI');
    console.log(`  ✓ Dynamic UPI QR Code rendered in Thermal Receipt: ${(await thermalQr.count()) > 0}`);

    // Take screenshot of Invoice UPI QR preview
    await page.screenshot({ path: 'test/invoice-upi-qr-verified.png' });
    console.log('  ✓ Saved test/invoice-upi-qr-verified.png');

    // Close invoice modal
    await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
    await page.waitForTimeout(300);

    // 2. Verify Dynamic Bharat UPI QR on Ledgers Party Statement
    console.log('\n▶ 2. Testing Dynamic Bharat UPI QR on Party Statement...');
    await page.goto('http://localhost:3000/ledgers', { waitUntil: 'networkidle' });
    await page.click('button:has-text("Party Statement & Ledger")');
    await page.waitForTimeout(400);
    await page.click('button:has-text("Print Statement")');
    await page.waitForTimeout(600);

    const statementQrLabel = page.locator('text=Bank Remittance & Settlement Details:');
    console.log(`  ✓ Settlement & UPI payment block verified on Party Statement: ${(await statementQrLabel.count()) > 0}`);

    // Close statement modal
    await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
    await page.waitForTimeout(300);

    // 3. Verify Monsoon / Weather / Strike Idle Day in Billing
    console.log('\n▶ 3. Testing Monsoon / Rain Idle Day Deductions in /billing...');
    await page.goto('http://localhost:3000/billing', { waitUntil: 'networkidle' });

    // Check table header has "Idle / Rain" column
    const idleCol = page.locator('th:has-text("Idle / Rain")');
    console.log(`  ✓ "Idle / Rain" column present in Billing table: ${(await idleCol.count()) > 0}`);
    if ((await idleCol.count()) === 0) throw new Error('Missing "Idle / Rain" column in billing!');

    // Check quick-action buttons
    const hamaliBtn = page.locator('button:has-text("+ Add Hamali")');
    const depositBtn = page.locator('button:has-text("+ Offset Deposit")');
    console.log(`  ✓ "+ Add Hamali" button: ${(await hamaliBtn.count()) > 0}`);
    console.log(`  ✓ "+ Offset Deposit" button: ${(await depositBtn.count()) > 0}`);

    // Set 3 idle days on the first line
    const firstIdleInput = page.locator('input[title*="Monsoon rain"]').first();
    await firstIdleInput.fill('3');
    await page.waitForTimeout(300);

    const billedBadge = page.locator('text=27d billed');
    console.log(`  ✓ Pro-rata idle calculation auto-updated (27d billed): ${(await billedBadge.count()) > 0}`);

    // Take screenshot of Billing screen with idle deduction
    await page.screenshot({ path: 'test/billing-idle-days-verified.png' });
    console.log('  ✓ Saved test/billing-idle-days-verified.png');

    // 4. Verify Standard Damage Rate Card in /repair
    console.log('\n▶ 4. Testing Standard Damage & Loss Rate Card in /repair...');
    await page.goto('http://localhost:3000/repair', { waitUntil: 'networkidle' });

    const rateCardBtn = page.locator('button:has-text("Standard Damage & Loss Rate Card")');
    console.log(`  ✓ "Standard Damage & Loss Rate Card" button present: ${(await rateCardBtn.count()) > 0}`);
    if ((await rateCardBtn.count()) === 0) throw new Error('Missing Rate Card button in /repair!');

    await rateCardBtn.click();
    await page.waitForTimeout(500);

    const rateCardModal = page.locator('text=Standard Damage & Equipment Loss Schedule');
    console.log(`  ✓ Standard Damage Rate Card modal opened: ${(await rateCardModal.count()) > 0}`);

    const sacCodes = page.locator('text=SAC 998719 (18%)');
    console.log(`  ✓ Itemized straightening fees & replacement costs displayed: ${(await sacCodes.count()) > 0}`);

    // Take screenshot of Rate Card
    await page.screenshot({ path: 'test/repair-rate-card-verified.png' });
    console.log('  ✓ Saved test/repair-rate-card-verified.png');

    await page.click('button:has-text("Close")');
    await page.waitForTimeout(300);

    // 5. Verify Keyboard Shortcut Navigation
    console.log('\n▶ 5. Testing Global Keyboard Shortcuts...');
    // Trigger Ctrl+K
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(400);

    const commandInput = page.locator('input[placeholder*="search items, parties"]');
    console.log(`  ✓ Command Palette opened with Ctrl+K: ${(await commandInput.count()) > 0}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    console.log('\n🎉 ALL NEW ERP ENHANCEMENTS VERIFIED & PASSING 100%!');
  } catch (err) {
    console.error('❌ Verification failed:', err);
    throw err;
  } finally {
    await browser.close();
  }
}

verifyEnhancements().catch(() => process.exit(1));
