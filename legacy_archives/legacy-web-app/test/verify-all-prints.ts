import { chromium } from 'playwright';

async function verifyAllPrints() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║       VERIFYING PRINT OUTPUT & NON-BLANK SHEETS ACROSS ALL MODALS║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // 1. Quotations Print
  console.log('▶ 1. Testing /quotations Rate Agreement Print...');
  await page.goto('http://localhost:3000/quotations', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Print")');
  await page.waitForTimeout(600);

  // A4 Test
  await page.emulateMedia({ media: 'print' });
  let pdf = await page.pdf({ format: 'A4', printBackground: true });
  console.log(`  ✓ Quotations A4 PDF generated: ${pdf.length} bytes (>= 20KB required)`);
  if (pdf.length < 20000) throw new Error(`Quotations A4 print is blank! (${pdf.length} bytes)`);

  // Thermal Test
  await page.emulateMedia({ media: 'screen' });
  await page.click('button:has-text("80mm Thermal Slip")');
  await page.waitForTimeout(300);
  await page.emulateMedia({ media: 'print' });
  pdf = await page.pdf({ width: '80mm', printBackground: true });
  console.log(`  ✓ Quotations Thermal Slip PDF generated: ${pdf.length} bytes`);
  if (pdf.length < 10000) throw new Error(`Quotations Thermal print is blank! (${pdf.length} bytes)`);

  // Close Quotations modal
  await page.emulateMedia({ media: 'screen' });
  await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
  await page.waitForTimeout(400);

  // 2. Challans Print
  console.log('\n▶ 2. Testing /challans Delivery Challan (Rule 55) Print...');
  await page.goto('http://localhost:3000/challans', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Print")');
  await page.waitForTimeout(600);

  // A4 Test
  await page.emulateMedia({ media: 'print' });
  pdf = await page.pdf({ format: 'A4', printBackground: true });
  console.log(`  ✓ Challans A4 PDF generated: ${pdf.length} bytes`);
  if (pdf.length < 20000) throw new Error(`Challans A4 print is blank! (${pdf.length} bytes)`);

  // Thermal Test
  await page.emulateMedia({ media: 'screen' });
  await page.click('button:has-text("80mm Thermal Slip")');
  await page.waitForTimeout(300);
  await page.emulateMedia({ media: 'print' });
  pdf = await page.pdf({ width: '80mm', printBackground: true });
  console.log(`  ✓ Challans Thermal Slip PDF generated: ${pdf.length} bytes`);
  if (pdf.length < 10000) throw new Error(`Challans Thermal print is blank! (${pdf.length} bytes)`);

  // Close Challans modal
  await page.emulateMedia({ media: 'screen' });
  await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
  await page.waitForTimeout(400);

  // 3. Invoices Print
  console.log('\n▶ 3. Testing /invoices Tax Invoice Print...');
  await page.goto('http://localhost:3000/invoices', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Print")');
  await page.waitForTimeout(600);

  // A4 Test
  await page.emulateMedia({ media: 'print' });
  pdf = await page.pdf({ format: 'A4', printBackground: true });
  console.log(`  ✓ Invoices A4 PDF generated: ${pdf.length} bytes`);
  if (pdf.length < 20000) throw new Error(`Invoices A4 print is blank! (${pdf.length} bytes)`);

  // Thermal Test
  await page.emulateMedia({ media: 'screen' });
  await page.click('button:has-text("80mm Thermal Slip")');
  await page.waitForTimeout(300);
  await page.emulateMedia({ media: 'print' });
  pdf = await page.pdf({ width: '80mm', printBackground: true });
  console.log(`  ✓ Invoices Thermal Slip PDF generated: ${pdf.length} bytes`);
  if (pdf.length < 10000) throw new Error(`Invoices Thermal print is blank! (${pdf.length} bytes)`);

  // Close Invoices modal
  await page.emulateMedia({ media: 'screen' });
  await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
  await page.waitForTimeout(400);

  // 4. Ledgers Statement of Account Print
  console.log('\n▶ 4. Testing /ledgers Statement of Account Print...');
  await page.goto('http://localhost:3000/ledgers', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Party Statement & Ledger")');
  await page.waitForTimeout(400);
  await page.click('button:has-text("Print Statement")');
  await page.waitForTimeout(600);

  // A4 Statement Test
  await page.emulateMedia({ media: 'print' });
  pdf = await page.pdf({ format: 'A4', printBackground: true });
  console.log(`  ✓ Statement of Account A4 PDF generated: ${pdf.length} bytes`);
  if (pdf.length < 20000) throw new Error(`Statement of Account A4 print is blank! (${pdf.length} bytes)`);

  // Close Ledgers modal
  await page.emulateMedia({ media: 'screen' });
  await page.click('button:has(svg.lucide-x), button[class*="absolute"]:has(svg)');
  await page.waitForTimeout(400);

  await browser.close();

  console.log('\n══════════════════════════════════════════════════════════════════');
  console.log('🎉 ALL PRINT DIALOGS RENDER 100% NON-BLANK CRISP OUTPUTS IN PRINT MODE!');
  console.log('══════════════════════════════════════════════════════════════════\n');
}

verifyAllPrints().catch((e) => {
  console.error('Print audit failed:', e);
  process.exit(1);
});
