// Run with node web/scripts/build-app-icons.cjs from the repository root.
const fs = require('node:fs');
const sharp = require('sharp');
const res = 'mobile/android/app/src/main/res';
const paper = '#faf9f6';
const logo = fs.readFileSync('web/public/makan-logo.svg', 'utf8');
// Use the architectural mark to the left of the wordmark divider.
const mark = logo.slice(logo.indexOf('<style'), logo.indexOf('<rect x="290.82"')) + '</g></g></g>';
function icon(kind) {
  const extent = kind === 'foreground' ? 800 : 590;
  const background = kind === 'foreground' ? '' : kind === 'round'
    ? '<circle cx="132" cy="540" r="295" fill="'+paper+'"/>'
    : '<rect x="-163" y="245" width="590" height="590" fill="'+paper+'"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${132-extent/2} ${540-extent/2} ${extent} ${extent}">${background}${mark}</svg>`;
}
async function render(file, size, kind) {
  const raster = sharp(Buffer.from(icon(kind)), {density:288}).resize(size,size);
  if (!kind) raster.removeAlpha();
  await raster.png().toFile(file);
}
async function build() {
  fs.writeFileSync('web/public/icon.svg',icon().replace(/[ \t]+$/gm,'')+'\n');
  await render('web/public/apple-touch-icon.png',180);
  for (const n of [192,512]) await render('web/public/makan-'+n+'.png',n);
  await render('mobile/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',1024);
  for (const [name,scale] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})) {
    const path = res+'/mipmap-'+name+'/ic_launcher';
    await render(path+'.png',48*scale);
    await render(path+'_round.png',48*scale,'round');
    await render(path+'_foreground.png',108*scale,'foreground');
  }
}
build().catch(error=>{console.error(error);process.exitCode=1});
