import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const root = process.cwd();
const manifestPath = resolve(root, 'android/app/src/main/AndroidManifest.xml');
const sourceIcon = resolve(root, 'assets/sora/sora-normal.png');
const iconDir = resolve(root, 'android/app/src/main/res/mipmap-nodpi');
const iconPath = resolve(iconDir, 'sora_launcher.webp');
await mkdir(iconDir, { recursive: true });
await copyFile(sourceIcon, iconPath);

const oldVector = resolve(root, 'android/app/src/main/res/drawable/sora_icon.xml');
await rm(oldVector, { force: true });

let manifest = await readFile(manifestPath, 'utf8');
manifest = manifest.replace(/android:icon="@(?:mipmap\/ic_launcher|drawable\/sora_icon)"/, 'android:icon="@mipmap/sora_launcher"');
manifest = manifest.replace(/android:roundIcon="@(?:mipmap\/ic_launcher_round|drawable\/sora_icon)"/, 'android:roundIcon="@mipmap/sora_launcher"');
if (!manifest.includes('android:icon="@mipmap/sora_launcher"')) {
  throw new Error('Could not find launcher icon declaration in AndroidManifest.xml');
}
await writeFile(manifestPath, manifest);
console.log('Installed the exact SORA artwork as the Android launcher icon');
