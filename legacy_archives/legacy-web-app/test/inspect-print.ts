import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:3000/quotations');
  await page.click('button:has-text("Print")');
  await page.waitForTimeout(500);

  // Emulate print media
  await page.emulateMedia({ media: 'print' });

  const info = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null;
    const a4 = document.querySelector('.a4-print-document');

    // Find all matching CSS rules in style sheets
    const matchedRules: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) {
          if (rule instanceof CSSMediaRule && (rule.conditionText === 'print' || rule.media.mediaText === 'print')) {
            for (const subRule of Array.from(rule.cssRules)) {
              if (subRule instanceof CSSStyleRule && dialog && dialog.matches(subRule.selectorText)) {
                matchedRules.push(subRule.cssText);
              }
            }
          } else if (rule instanceof CSSStyleRule && dialog && dialog.matches(rule.selectorText)) {
            matchedRules.push(rule.cssText);
          }
        }
      } catch (e) {}
    }

    return {
      hasDialog: !!dialog,
      dialogDisplay: dialog ? window.getComputedStyle(dialog).display : null,
      matchedRules,
    };
  });

  console.log(JSON.stringify(info, null, 2));

  // Also take a screenshot or print to PDF buffer to verify page count and content
  const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
  console.log(`PDF Buffer size: ${pdfBuffer.length} bytes`);

  await browser.close();
}

test().catch(console.error);
