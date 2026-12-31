import { chromium } from 'playwright';

async function sampleColors() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const page = await browser.newPage();
  
  // Load the user's uploaded image into a canvas and sample pixels
  const imgPath = 'file:///C:/Users/shanj/.gemini/antigravity/brain/09b65180-7f95-41ed-8964-c737f1bcaca7/.user_uploaded/media_1794640142440_450be9f2.jpg';
  await page.setContent(`
    <html>
      <body>
        <canvas id="c"></canvas>
        <script>
          const img = new Image();
          img.onload = () => {
            const canvas = document.getElementById('c');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            window.__imgLoaded = true;
          };
          img.src = "${imgPath}";
        </script>
      </body>
    </html>
  `);

  await page.waitForFunction(() => (window as any).__imgLoaded === true);

  const samples = await page.evaluate(() => {
    const canvas = document.getElementById('c') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    
    // Sample a few points:
    // 1. Taskbar at bottom (e.g. x: 500, y: height - 15)
    // 2. Browser tab at top (e.g. x: 200, y: 15)
    // 3. Web page background (e.g. x: 300, y: 100)
    // 4. Center of chart card (e.g. x: 300, y: 350)
    // 5. White part of donut center (e.g. x: 280, y: 460)
    const getPixel = (x: number, y: number) => {
      const p = ctx.getImageData(x, y, 1, 1).data;
      return { x, y, r: p[0], g: p[1], b: p[2], a: p[3], hex: `#${((1 << 24) + (p[0] << 16) + (p[1] << 8) + p[2]).toString(16).slice(1)}` };
    };

    return {
      width: canvas.width,
      height: canvas.height,
      taskbar: getPixel(500, canvas.height - 15),
      tab: getPixel(200, 15),
      pageBg: getPixel(500, 100),
      chartCard: getPixel(300, 350),
      chartCenter: getPixel(275, 465),
    };
  });

  console.log(JSON.stringify(samples, null, 2));
  await browser.close();
}

sampleColors().catch(console.error);
