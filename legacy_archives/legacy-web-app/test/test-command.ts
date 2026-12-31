import { chromium } from 'playwright';

async function testCommandPalette() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Click the search bar
  console.log('Clicking search bar...');
  await page.click('button:has-text("Search items, contractors")');
  await page.waitForTimeout(600);

  // Take screenshot
  await page.screenshot({ path: 'test/command-palette-open.png' });

  const info = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const overlay = document.querySelector('[data-radix-dialog-overlay]');
    return {
      hasDialog: !!dialog,
      dialogRect: dialog ? dialog.getBoundingClientRect() : null,
      dialogDisplay: dialog ? window.getComputedStyle(dialog).display : null,
      dialogVisibility: dialog ? window.getComputedStyle(dialog).visibility : null,
      hasOverlay: !!overlay,
      overlayRect: overlay ? overlay.getBoundingClientRect() : null,
      overlayDisplay: overlay ? window.getComputedStyle(overlay).display : null,
      overlayBg: overlay ? window.getComputedStyle(overlay).backgroundColor : null,
    };
  });

  console.log(JSON.stringify(info, null, 2));
  await browser.close();
}

testCommandPalette().catch(console.error);
