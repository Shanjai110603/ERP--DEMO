import { chromium } from 'playwright';

async function testOpenClose() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  console.log('1. Pressing Ctrl+K to open...');
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(500);

  let overlays = await page.$$eval('[class*="bg-black"], [data-state]', els => els.map(e => ({
    tag: e.tagName,
    class: e.className,
    state: e.getAttribute('data-state'),
  })));
  console.log('Open state elements:', overlays);

  console.log('2. Pressing Escape to close...');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  overlays = await page.$$eval('[class*="bg-black"], [data-state]', els => els.map(e => ({
    tag: e.tagName,
    class: e.className,
    state: e.getAttribute('data-state'),
  })));
  console.log('After Escape elements:', overlays);

  await browser.close();
}

testOpenClose().catch(console.error);
