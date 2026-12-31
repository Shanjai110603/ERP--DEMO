import { chromium } from 'playwright';
import path from 'path';

async function run() {
  console.log('🚀 Verifying Visual Diagrams and Charts in Chrome...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });

  const page = await context.newPage();
  const outDir = 'C:\\Users\\shanj\\.gemini\\antigravity\\brain\\09b65180-7f95-41ed-8964-c737f1bcaca7\\scratch';

  // 1. Dashboard Visual Diagrams
  console.log('--- 1. Testing Dashboard Charts & Flow Diagram ---');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });

  // Verify RentalFlowDiagram is visible
  const flowDiagram = page.locator('text=End-to-End Equipment Rental & Accounting Architecture Flow');
  const hasFlow = await flowDiagram.isVisible();
  console.log(`✓ Rental Flow Diagram Present: ${hasFlow}`);

  // Verify Fleet Donut is visible
  const donutChart = page.locator('text=Fleet Stock Allocation');
  const hasDonut = await donutChart.isVisible();
  console.log(`✓ Fleet Stock Donut Present: ${hasDonut}`);

  // Verify Cash Flow Chart is visible
  const cashFlow = page.locator('text=Revenue & Collections Cash-Flow');
  const hasCashFlow = await cashFlow.isVisible();
  console.log(`✓ Cash Flow Chart Present: ${hasCashFlow}`);

  // Verify Top Equipment is visible
  const topEquip = page.locator('text=Top Revenue Assets & Fleet Utilization');
  const hasTopEquip = await topEquip.isVisible();
  console.log(`✓ Top Assets Chart Present: ${hasTopEquip}`);

  // Verify Aging Chart is visible
  const aging = page.locator('text=Trade Receivables Aging Breakdown');
  const hasAging = await aging.isVisible();
  console.log(`✓ Aging Chart Present: ${hasAging}`);

  await page.screenshot({ path: path.join(outDir, 'dashboard-diagrams.png'), fullPage: true });
  console.log('✓ Captured dashboard-diagrams.png');

  // 2. Workshop Repair ROI Chart
  console.log('--- 2. Testing Workshop Repair ROI Chart ---');
  await page.goto('http://localhost:3000/repair', { waitUntil: 'networkidle' });

  const repairChart = page.locator('text=Equipment Fleet ROI & Maintenance Expense Ratio');
  const hasRepairChart = await repairChart.isVisible();
  console.log(`✓ Workshop ROI Chart Present: ${hasRepairChart}`);

  await page.screenshot({ path: path.join(outDir, 'repair-diagram.png'), fullPage: true });
  console.log('✓ Captured repair-diagram.png');

  await browser.close();
  console.log('🎉 Diagram verification complete!');
}

run().catch((err) => {
  console.error('Error during diagram verification:', err);
  process.exit(1);
});

