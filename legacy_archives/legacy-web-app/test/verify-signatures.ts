import { chromium } from 'playwright';
import { prisma } from '../src/lib/db';
import { processOutwardChallan } from '../src/lib/engines/rental-engine';

const SAMPLE_BASE64_SIG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

async function verifySignatures() {
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║       AUDITING DRIVER DIGITAL SIGNATURE PAD & RULE 55 GATE PASS  ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  // 1. Database Creation Test with Digital Signature
  console.log('▶ 1. Testing database persistence of digital signature on Outward DC...');
  const party = await prisma.party.findFirstOrThrow({ include: { sites: true } });
  const item = await prisma.equipmentItem.findFirstOrThrow();

  const dc = await prisma.$transaction(async (tx) => {
    return processOutwardChallan(tx, {
      partyId: party.id,
      toSiteId: party.sites[0]!.id,
      challanDate: new Date(),
      vehicleNo: 'TN 38 BR 9901',
      driverName: 'S. Shanmugam',
      driverPhone: '+91 98422 55555',
      receiverSignature: SAMPLE_BASE64_SIG,
      receiverName: 'S. Shanmugam',
      receiverPhone: '+91 98422 55555',
      items: [{ itemId: item.id, qty: 5 }],
      notes: 'Test dispatch with digital signature verification',
    });
  });

  const savedDc = await prisma.challan.findUniqueOrThrow({ where: { id: dc.id } });
  if (!savedDc.receiverSignature) throw new Error('receiverSignature was not persisted in database');
  if (savedDc.receiverName !== 'S. Shanmugam') throw new Error('receiverName mismatch');
  if (!savedDc.signedAt) throw new Error('signedAt timestamp was not generated');

  console.log(`  ✓ DC ${savedDc.dcNumber} created with digital signature!`);
  console.log(`  ✓ Receiver: ${savedDc.receiverName} | Signed At: ${savedDc.signedAt.toISOString()}`);

  // 2. Playwright Headless Chrome Verification
  console.log('\n▶ 2. Auditing UI, Modals & Print Dialogs in Headless Chrome...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:3000/challans', { waitUntil: 'networkidle' });

  // Verify Challans Table has Signed badge
  const signedBadge = page.locator('text=Signed').first();
  await signedBadge.waitFor({ state: 'visible', timeout: 5000 });
  console.log('  ✓ Table row displays "✓ Signed" badge for digitally signed challan');

  // Open Print Preview for the signed challan
  const printBtn = page.locator('button:has-text("Print")').first();
  await printBtn.click();
  await page.waitForTimeout(600);

  // Assert A4 Print layout has the signature image rendered
  const sigImg = page.locator('img[alt="Receiver Signature"]').first();
  await sigImg.waitFor({ state: 'visible', timeout: 5000 });
  const isSigVisible = await sigImg.isVisible();
  if (!isSigVisible) throw new Error('Signature image not visible in A4 print layout');
  console.log('  ✓ A4 Delivery Challan (.a4-print-document) renders receiver signature image');

  // Verify Dual-Box Signatory Section
  const rule55Text = page.locator('text=Transporter / Driver Sign-Off (Rule 55)').first();
  if (!(await rule55Text.isVisible())) throw new Error('Rule 55 Transporter Sign-Off header not visible');
  console.log('  ✓ A4 Document renders Dual-Box Rule 55 Transporter & Consignor Signatory block');

  // Check 16px Clearance from modal close button
  const printNowBtn = page.locator('button:has-text("Print Now")');
  const closeBtn = page.locator('button[class*="absolute"]:has(svg), button:has(svg.lucide-x)').first();
  const printBox = await printNowBtn.boundingBox();
  const closeBox = await closeBtn.boundingBox();

  if (printBox && closeBox) {
    const gap = closeBox.x - (printBox.x + printBox.width);
    console.log(`  ✓ Print Now to Close Button clearance: ${gap.toFixed(0)}px (>= 16px required)`);
    if (gap < 16) throw new Error(`Modal clearance violation: gap is ${gap}px`);
  }

  // Switch to Thermal Slip mode
  const thermalBtn = page.locator('button:has-text("80mm Thermal Slip")');
  await thermalBtn.click();
  await page.waitForTimeout(400);

  const thermalSigImg = page.locator('.thermal-receipt-container img[alt="Receiver Signature"]');
  if (!(await thermalSigImg.isVisible())) throw new Error('Signature image not rendered in 80mm thermal slip');
  console.log('  ✓ 80mm Thermal Slip (.thermal-receipt-container) renders driver signature block');

  // Close print dialog
  await closeBtn.click();
  await page.waitForTimeout(300);

  // Check Quick Gate Sign-Off Modal
  const signGateBtn = page.locator('button:has-text("Sign Gate Pass")').first();
  if (await signGateBtn.isVisible()) {
    await signGateBtn.click();
    await page.waitForTimeout(500);

    const padTitle = page.locator('text=Driver Acknowledgment on Gate Pass');
    if (!(await padTitle.isVisible())) throw new Error('Quick Gate Sign-Off modal did not open');
    console.log('  ✓ Standalone Gate Sign-Off Modal with SignaturePad opens cleanly');

    const canvas = page.locator('canvas');
    if (!(await canvas.isVisible())) throw new Error('Touch signature canvas not visible in modal');
    console.log('  ✓ HTML5 Touch Signature Canvas ready for on-glass driver signing');

    // Close quick sign modal
    const cancelBtn = page.locator('button:has-text("Cancel")').first();
    await cancelBtn.click();
  }

  await browser.close();

  console.log('\n══════════════════════════════════════════════════════════════════');
  console.log('🎉 ALL DRIVER SIGNATURE PAD & RULE 55 TESTS PASSED WITH 100% SUCCESS!');
  console.log('══════════════════════════════════════════════════════════════════\n');
}

verifySignatures()
  .catch((e) => {
    console.error('Signature verification failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
