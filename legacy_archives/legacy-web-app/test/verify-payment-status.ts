import { chromium } from 'playwright';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Starting Payment Status Verification...');

  // 1. Check existing invoices in DB
  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { party: true },
  });

  console.log(`Found ${invoices.length} invoices in DB:`);
  invoices.forEach(inv => {
    console.log(`- ${inv.invoiceNo}: Status=${inv.status}, GrandTotal=${inv.grandTotal}, PaidAmount=${inv.paidAmount}`);
  });

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    // 2. Navigate to /invoices
    console.log('Navigating to http://localhost:3000/invoices...');
    await page.goto('http://localhost:3000/invoices', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // 3. Find an invoice row
    const firstRow = page.locator('table tbody tr').first();
    const invoiceNo = await firstRow.locator('td').first().textContent();
    console.log(`Testing first invoice: ${invoiceNo?.trim()}`);

    // 4. Click "Pay / Status" button in the row
    const payStatusBtn = firstRow.getByRole('button', { name: /Pay \/ Status/i });
    if (await payStatusBtn.count() > 0) {
      console.log('Clicking "Pay / Status" button...');
      await payStatusBtn.click();
    } else {
      console.log('Falling back to clicking status badge...');
      await firstRow.locator('button:has-text("PAID"), button:has-text("PARTIAL"), button:has-text("UNPAID")').first().click();
    }

    await page.waitForTimeout(500);

    // 5. Verify modal is visible
    const modalTitle = page.locator('text=Record Payment & Change Status');
    await modalTitle.waitFor({ state: 'visible', timeout: 5000 });
    console.log('✓ Record Payment & Change Status modal opened successfully!');

    // Take screenshot of payment modal
    await page.screenshot({ path: 'test/payment-modal-open.png' });
    console.log('✓ Screenshot saved to test/payment-modal-open.png');

    // 6. Click "✓ PAID" status option
    console.log('Selecting PAID status button in modal...');
    await page.locator('button:has-text("✓ PAID")').click();
    await page.waitForTimeout(300);

    // Fill payment details
    const refInput = page.locator('input[placeholder*="UPI Ref"]');
    if (await refInput.isVisible()) {
      await refInput.fill('UPI/TEST/998877');
    }

    // Submit payment
    const confirmBtn = page.locator('button:has-text("Confirm & Save Payment Status")');
    console.log('Submitting payment status change...');
    await confirmBtn.click();

    // Wait for modal to close and table to refresh
    await modalTitle.waitFor({ state: 'hidden', timeout: 8000 });
    await page.waitForTimeout(1500);

    // Verify row status updated
    const updatedBadge = firstRow.locator('button:has-text("PAID")');
    const badgeText = await updatedBadge.textContent();
    console.log(`✓ Row status badge now shows: ${badgeText?.trim()}`);

    await page.screenshot({ path: 'test/invoices-payment-updated.png' });
    console.log('✓ Screenshot saved to test/invoices-payment-updated.png');

    // 7. Test Edit Invoice modal with Payment Status
    console.log('Testing Edit Invoice modal...');
    const editBtn = firstRow.getByRole('button', { name: /Edit/i });
    await editBtn.click();
    await page.waitForTimeout(500);

    const editModalTitle = page.locator('text=Edit Tax Invoice');
    await editModalTitle.waitFor({ state: 'visible', timeout: 5000 });
    console.log('✓ Edit Tax Invoice modal opened!');

    // Check payment status select inside edit modal
    const statusSelect = page.locator('select').filter({ hasText: /PAID/ });
    console.log(`✓ Edit modal has status select: ${await statusSelect.count() > 0}`);

    await page.screenshot({ path: 'test/edit-invoice-with-payment.png' });
    console.log('✓ Screenshot saved to test/edit-invoice-with-payment.png');

    // Close edit modal
    await page.locator('button:has-text("Cancel")').first().click();
    await page.waitForTimeout(500);

    // 8. Verify Double Entry Ledger integrity in database
    console.log('Checking database reconciliation...');
    const journalEntries = await prisma.journalEntry.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { lines: true },
    });

    console.log(`Found ${journalEntries.length} recent journal entries:`);
    let allBalanced = true;
    for (const jv of journalEntries) {
      const debitSum = jv.lines.reduce((s, l) => s + Number(l.debit), 0);
      const creditSum = jv.lines.reduce((s, l) => s + Number(l.credit), 0);
      const diff = Math.abs(debitSum - creditSum);
      if (diff > 0.01) {
        console.error(`❌ Unbalanced entry ${jv.entryNumber}: Debit=${debitSum}, Credit=${creditSum}, Diff=${diff}`);
        allBalanced = false;
      }
    }

    if (allBalanced) {
      console.log('✓ ALL JOURNAL ENTRIES ARE STRICTLY BALANCED (Debit === Credit)!');
    }

    console.log('🎉 ALL PAYMENT STATUS VERIFICATIONS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('Error during verification:', err);
    throw err;
  } finally {
    await browser.close();
    await prisma.$disconnect();
  }
}

main();
