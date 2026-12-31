import fs from 'fs';
import { chromium } from 'playwright';

async function checkColors() {
  const buf = fs.readFileSync('C:/Users/shanj/.gemini/antigravity/brain/09b65180-7f95-41ed-8964-c737f1bcaca7/.user_uploaded/media_1794640142440_450be9f2.jpg');
  const base64 = buf.toString('base64');
  const dataUri = `data:image/jpeg;base64,${base64}`;

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage();
  await page.setContent(`
    <html>
      <body style="margin:0">
        <canvas id="c"></canvas>
      </body>
    </html>
  `);

  const result = await page.evaluate(async (uri) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.getElementById('c') as HTMLCanvasElement;
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0);

        const getPixel = (x: number, y: number) => {
          const p = ctx.getImageData(x, y, 1, 1).data;
          return { x, y, r: p[0], g: p[1], b: p[2], hex: `#${((1 << 24) + (p[0] << 16) + (p[1] << 8) + p[2]).toString(16).slice(1)}` };
        };

        resolve({
          width: img.width,
          height: img.height,
          // Header bg
          header: getPixel(200, 120),
          // Page main canvas bg
          mainBg: getPixel(600, 250),
          // Card bg
          cardBg: getPixel(200, 400),
          // Donut center text
          donutCenterBg: getPixel(275, 465),
          // Taskbar
          taskbar: getPixel(500, img.height - 20),
        });
      };
      img.src = uri;
    });
  }, dataUri);

  console.log('Sampled colors:', JSON.stringify(result, null, 2));
  await browser.close();
}

checkColors().catch(console.error);
