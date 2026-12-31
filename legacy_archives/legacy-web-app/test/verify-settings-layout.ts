import { chromium } from 'playwright';
import path from 'path';

async function run() {
  console.log('🚀 Verifying Settings & GST layout in Chrome...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });

  const page = await context.newPage();

  const outDir = 'C:\\Users\\shanj\\.gemini\\antigravity\\brain\\09b65180-7f95-41ed-8964-c737f1bcaca7\\scratch';

  // 1. Settings - Profile Tab
  await page.goto('http://localhost:3000/settings', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, 'settings-profile.png'), fullPage: true });
  console.log('✓ Captured settings-profile.png');

  // Check right-side width utilization
  const containerBox = await page.evaluate(() => {
    const el = document.querySelector('form.w-full');
    const main = document.querySelector('main');
    return {
      formWidth: el ? el.getBoundingClientRect().width : 0,
      mainWidth: main ? main.getBoundingClientRect().width : 0,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });
  console.log(`Settings Width Utilization: Form = ${containerBox.formWidth}px / Main = ${containerBox.mainWidth}px`);
  console.log(`Horizontal Overflow: ${containerBox.scrollWidth > containerBox.clientWidth ? 'YES' : 'NO'}`);

  // 2. Settings - Tax Groups Tab
  await page.click('button:has-text("Tax Groups")');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'settings-tax-groups.png'), fullPage: true });
  console.log('✓ Captured settings-tax-groups.png');

  // 3. Settings - Backup Tab
  await page.click('button:has-text("Backup & Portability")');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'settings-backup.png'), fullPage: true });
  console.log('✓ Captured settings-backup.png');

  // 4. GST - GSTR-3B Tab
  await page.goto('http://localhost:3000/gst', { waitUntil: 'networkidle' });
  await page.click('button:has-text("GSTR-3B Summary")');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'gst-gstr3b.png'), fullPage: true });
  console.log('✓ Captured gst-gstr3b.png');

  // 5. GST - Tally Tab
  await page.click('button:has-text("Tally Prime Sync Guide")');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'gst-tally.png'), fullPage: true });
  console.log('✓ Captured gst-tally.png');

  await browser.close();
  console.log('🎉 Verification complete!');
}

run().catch((err) => {
  console.error('Error during verification:', err);
  process.exit(1);
});

