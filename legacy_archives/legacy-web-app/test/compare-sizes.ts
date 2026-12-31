import fs from 'fs';

// Compare file sizes
const userImg = fs.statSync('C:/Users/shanj/.gemini/antigravity/brain/09b65180-7f95-41ed-8964-c737f1bcaca7/.user_uploaded/media_1794640142440_450be9f2.jpg');
const testImg = fs.statSync('test/donut-hover.png');
console.log('User img size:', userImg.size, 'Test img size:', testImg.size);
