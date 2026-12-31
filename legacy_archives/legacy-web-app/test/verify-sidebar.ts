import { chromium } from 'playwright';
import path from 'path';

async function run() {
  console.log('🚀 Verifying Sidebar enhancements in Chrome...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });

  const page = await context.newPage();
  const outDir = 'C:\\Users\\shanj\\.gemini\\antigravity\\brain\\09b65180-7f95-41ed-8964-c737f1bcaca7\\scratch';

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });

  // 1. Expanded sidebar check
  const sidebar = page.locator('aside');
  const expandedBox = await sidebar.boundingBox();
  console.log(`✓ Expanded Sidebar Width: ${Math.round(expandedBox?.width || 0)}px`);

  // Verify dynamic company name in brand header
  const brandText = await sidebar.locator('text=Rentals').first().textContent();
  console.log(`✓ Brand text in sidebar: ${brandText}`);

  // Verify Equipment & Kits link exists
  const equipLink = sidebar.locator('a[href="/equipment"]');
  const hasEquipLink = await equipLink.isVisible();
  console.log(`✓ Equipment & Kits link present: ${hasEquipLink}`);

  await page.screenshot({ path: path.join(outDir, 'sidebar-expanded.png') });
  console.log('✓ Captured sidebar-expanded.png');

  // 2. Collapse Sidebar via button
  console.log('--- Testing Collapse ---');
  const collapseBtn = sidebar.locator('button[title*="Collapse"]').first();
  await collapseBtn.click();
  await page.waitForTimeout(400);

  const collapsedBox = await sidebar.boundingBox();
  console.log(`✓ Collapsed Sidebar Width: ${Math.round(collapsedBox?.width || 0)}px`);

  // Hover over an icon in collapsed mode to trigger flyout tooltip
  const firstNavIcon = sidebar.locator('a[href="/challans"]').first();
  await firstNavIcon.hover();
  await page.waitForTimeout(200);

  await page.screenshot({ path: path.join(outDir, 'sidebar-collapsed.png') });
  console.log('✓ Captured sidebar-collapsed.png');

  // 3. Test keyboard shortcut Ctrl+B to expand
  console.log('--- Testing Keyboard Shortcut Ctrl+B ---');
  await page.keyboard.press('Control+b');
  await page.waitForTimeout(400);

  const reExpandedBox = await sidebar.boundingBox();
  console.log(`✓ Re-expanded via Ctrl+B: ${Math.round(reExpandedBox?.width || 0)}px`);

  // 4. Click Equipment & Kits link and verify navigation
  await equipLink.click();
  await page.waitForTimeout(400);
  console.log(`✓ Current URL after clicking Equipment & Kits: ${page.url()}`);

  await browser.close();
  console.log('🎉 Sidebar verification complete!');
}

run().catch((err) => {
  console.error('Error during sidebar verification:', err);
  process.exit(1);
});

