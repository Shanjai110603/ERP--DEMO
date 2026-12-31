import fs from 'fs';

// Let's check image dimensions or if there's any canvas/sharp/etc.
console.log('User image path: C:/Users/shanj/.gemini/antigravity/brain/09b65180-7f95-41ed-8964-c737f1bcaca7/.user_uploaded/media_1794640142440_450be9f2.jpg');
const stats = fs.statSync('C:/Users/shanj/.gemini/antigravity/brain/09b65180-7f95-41ed-8964-c737f1bcaca7/.user_uploaded/media_1794640142440_450be9f2.jpg');
console.log('File size:', stats.size);
