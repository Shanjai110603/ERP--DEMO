import { chromium } from 'playwright';

async function inspectHome() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Check if any dialog or overlay is present
  const overlayInfo = await page.evaluate(() => {
    const overlays = Array.from(document.querySelectorAll('[data-radix-dialog-overlay], .fixed.inset-0, [role="dialog"]')).map(el => ({
      tagName: el.tagName,
      className: el.className,
      role: el.getAttribute('role'),
      display: window.getComputedStyle(el).display,
      visibility: window.getComputedStyle(el).visibility,
      opacity: window.getComputedStyle(el).opacity,
      zIndex: window.getComputedStyle(el).zIndex,
    }));

    const bodyBg = window.getComputedStyle(document.body).backgroundColor;
    const htmlBg = window.getComputedStyle(document.documentElement).backgroundColor;
    const mainEl = document.querySelector('main');
    const mainBg = mainEl ? window.getComputedStyle(mainEl).backgroundColor : null;

    return { overlays, bodyBg, htmlBg, mainBg };
  });

  console.log('DOM & Background Info:', JSON.stringify(overlayInfo, null, 2));

  // Take screenshot of home page
  await page.screenshot({ path: 'test/home-page.png' });

  // Hover over the donut chart
  const pieSlice = page.locator('.recharts-pie-sector').nth(2); // Under repair (orange)
  if (await pieSlice.count() > 0) {
    await pieSlice.hover();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'test/donut-hover.png' });

    // Inspect tooltip z-index vs center text z-index
    const zInfo = await page.evaluate(() => {
      const tooltip = document.querySelector('.recharts-tooltip-wrapper');
      const centerGauge = document.querySelector('.absolute.inset-0.flex.items-center');
      return {
        tooltipZ: tooltip ? window.getComputedStyle(tooltip).zIndex : null,
        tooltipTransform: tooltip ? window.getComputedStyle(tooltip).transform : null,
        centerGaugeZ: centerGauge ? window.getComputedStyle(centerGauge).zIndex : null,
      };
    });
    console.log('Z-Index Info:', JSON.stringify(zInfo, null, 2));
  }

  await browser.close();
}

inspectHome().catch(console.error);
