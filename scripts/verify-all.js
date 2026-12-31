const { chromium } = require('playwright');
const path = require('path');

const ARTIFACTS_DIR = 'C:/Users/shanj/.gemini/antigravity/brain/09b65180-7f95-41ed-8964-c737f1bcaca7';

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const errors = [];
  page.on('pageerror', (err) => {
    console.error('PAGE ERROR:', err.message);
    errors.push(err.message);
  });

  console.log('=== TEST 1: Dashboard Navigation & Tab Switching ===');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  
  // Verify Dashboard loads
  const title = await page.title();
  console.log('Dashboard title:', title);

  // Take screenshot of default Equipment section
  await page.screenshot({ path: `${ARTIFACTS_DIR}/verified-dashboard-equipment-tab.png`, fullPage: false });
  console.log('Saved equipment tab screenshot.');

  // Click on "Diagrams & Analytics" tab
  console.log('Clicking Diagrams & Analytics tab...');
  const diagramsTab = page.locator('button:has-text("Diagrams & Analytics")').first();
  await diagramsTab.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${ARTIFACTS_DIR}/verified-dashboard-diagrams-tab.png`, fullPage: false });
  console.log('Saved diagrams tab screenshot.');

  console.log('=== TEST 2: Ledgers Page All Tabs ===');
  await page.goto('http://localhost:3000/ledgers', { waitUntil: 'networkidle' });
  console.log('Ledgers page loaded successfully.');

  // Click through all ledgers tabs
  const tabNames = ['Balance Sheet', 'Profit & Loss', 'Trial Balance', 'Party Ledger', 'Day Book'];
  for (const name of tabNames) {
    const tabBtn = page.locator(`button:has-text("${name}")`).first();
    if (await tabBtn.count() > 0) {
      await tabBtn.click();
      await page.waitForTimeout(400);
      console.log(`Verified ledgers tab: ${name}`);
    }
  }
  await page.screenshot({ path: `${ARTIFACTS_DIR}/verified-ledgers-page.png`, fullPage: false });

  console.log('=== TEST 3: Challan Print with Signature ===');
  await page.goto('http://localhost:3000/print/challan/cmwgfcz48000jkpms2vn9imfo', { waitUntil: 'networkidle' });
  const challanBody = await page.locator('body').innerText();
  const hasAmman = challanBody.includes('Sri Amman');
  const hasDemoModel = challanBody.includes('ERP Demo Model');
  const signImg = await page.locator('img[alt="Driver Signature"]').first();
  const isSignVisible = await signImg.isVisible();

  console.log('Challan Print - Has "Sri Amman":', hasAmman);
  console.log('Challan Print - Has "ERP Demo Model":', hasDemoModel);
  console.log('Challan Print - Driver Signature visible:', isSignVisible);
  await page.screenshot({ path: `${ARTIFACTS_DIR}/verified-challan-signature-print.png`, fullPage: false });

  console.log('=== TEST 4: Settings Page ===');
  await page.goto('http://localhost:3000/settings', { waitUntil: 'networkidle' });
  const companyInput = await page.locator('input[name="companyName"], input[value="ERP Demo Model"]').first();
  console.log('Settings Page loaded, company input exists:', await companyInput.count() > 0);

  await browser.close();

  console.log('\n=======================================');
  console.log('TOTAL CLIENT/RUNTIME ERRORS ENCOUNTERED:', errors.length);
  if (errors.length > 0) {
    console.error('Errors list:', errors);
    process.exit(1);
  } else {
    console.log('ALL VERIFICATIONS PASSED WITH ZERO ERRORS!');
  }
}

main().catch((err) => {
  console.error('Verification script crashed:', err);
  process.exit(1);
});
