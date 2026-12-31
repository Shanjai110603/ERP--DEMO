import { chromium } from 'playwright';

async function verifyChart() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Hover over the 3rd slice: Under Repair
  const sectors = page.locator('.recharts-pie-sector');
  console.log(`Found ${await sectors.count()} pie sectors`);
  
  // Hover 3rd slice
  await sectors.nth(2).hover();
  await page.waitForTimeout(400);

  const centerText = await page.locator('.w-28.h-28').innerText();
  console.log('Center gauge text on hover:', JSON.stringify(centerText));

  // Check z-index stacking
  const zInfo = await page.evaluate(() => {
    const tooltipWrapper = document.querySelector('.recharts-tooltip-wrapper');
    const centerCallout = document.querySelector('.w-28.h-28')?.parentElement;
    return {
      tooltipWrapperZ: tooltipWrapper ? window.getComputedStyle(tooltipWrapper).zIndex : null,
      centerCalloutZ: centerCallout ? window.getComputedStyle(centerCallout).zIndex : null,
      isTooltipAbove: tooltipWrapper && centerCallout 
        ? parseInt(window.getComputedStyle(tooltipWrapper).zIndex || '0', 10) > parseInt(window.getComputedStyle(centerCallout).zIndex || '0', 10)
        : null
    };
  });
  console.log('Z-Index verification:', zInfo);

  await page.screenshot({ path: 'test/donut-fixed.png' });
  console.log('Screenshot saved to test/donut-fixed.png');

  await browser.close();
}

verifyChart().catch(console.error);
