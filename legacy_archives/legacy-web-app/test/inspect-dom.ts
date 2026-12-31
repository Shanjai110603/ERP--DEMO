import { chromium } from 'playwright';

async function inspectDOM() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000/quotations');
  await page.click('button:has-text("Print")');
  await page.waitForTimeout(600);

  const domInfo = await page.evaluate(() => {
    const children = Array.from(document.body.children).map((el) => ({
      tagName: el.tagName,
      id: el.id,
      className: el.className,
      role: el.getAttribute('role'),
      dataAttrs: Array.from(el.attributes)
        .filter((a) => a.name.startsWith('data-'))
        .map((a) => `${a.name}="${a.value}"`),
    }));

    const dialog = document.querySelector('[role="dialog"]');
    const dialogParent = dialog ? dialog.parentElement : null;
    const dialogParentInfo = dialogParent ? {
      tagName: dialogParent.tagName,
      id: dialogParent.id,
      className: dialogParent.className,
      role: dialogParent.getAttribute('role'),
      dataAttrs: Array.from(dialogParent.attributes)
        .filter((a) => a.name.startsWith('data-'))
        .map((a) => `${a.name}="${a.value}"`),
    } : null;

    return { children, dialogParentInfo };
  });

  console.log(JSON.stringify(domInfo, null, 2));
  await browser.close();
}

inspectDOM().catch(console.error);
