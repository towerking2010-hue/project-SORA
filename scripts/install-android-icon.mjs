import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const root = process.cwd();
const manifestPath = resolve(root, 'android/app/src/main/AndroidManifest.xml');
const iconPath = resolve(root, 'android/app/src/main/res/drawable/sora_icon.xml');
await mkdir(dirname(iconPath), { recursive: true });
await writeFile(iconPath, "<vector xmlns:android=\"http://schemas.android.com/apk/res/android\" android:width=\"108dp\" android:height=\"108dp\" android:viewportWidth=\"108\" android:viewportHeight=\"108\">\n <path android:fillColor=\"#111936\" android:pathData=\"M0,0h108v108h-108z\"/>\n <path android:fillColor=\"#292052\" android:pathData=\"M54,7a47,47 0,1 0,0 94a47,47 0,1 0,0 -94\"/>\n <path android:fillColor=\"#c9c7f3\" android:pathData=\"M23,91c-6,-28 0,-61 17,-75 20,-17 48,-5 49,27 2,22 -5,39 -15,48z\"/>\n <path android:fillColor=\"#ffe2d9\" android:pathData=\"M54,24c-18,0 -28,16 -27,34 1,20 11,31 27,31 18,0 28,-13 28,-33 0,-18 -10,-32 -28,-32z\"/>\n <path android:fillColor=\"#edf0ff\" android:pathData=\"M26,49c2,-27 20,-38 34,-34 15,3 25,14 28,31 -18,-12 -41,-8 -62,3z\"/>\n <path android:fillColor=\"#8e8af1\" android:pathData=\"M38,58a5,8 0,1 0,10 0a5,8 0,1 0,-10 0M60,58a5,8 0,1 0,10 0a5,8 0,1 0,-10 0\"/>\n <path android:fillColor=\"#42c8e8\" android:pathData=\"M40,58a3,5 0,1 0,6 0a3,5 0,1 0,-6 0M62,58a3,5 0,1 0,6 0a3,5 0,1 0,-6 0\"/>\n <path android:fillColor=\"#24234f\" android:pathData=\"M18,36l10,-14 18,10 -19,16z\"/>\n <path android:fillColor=\"#ffd18a\" android:pathData=\"M31,22l3,8 8,3 -8,3 -3,8 -3,-8 -8,-3 8,-3z\"/>\n <path android:fillColor=\"#20264b\" android:pathData=\"M25,88c16,-12 40,-12 58,0l5,13h-68z\"/>\n <path android:fillColor=\"#514a9a\" android:pathData=\"M43,87l11,8 12,-8 8,14h-39z\"/>\n <path android:fillColor=\"#ffd18a\" android:pathData=\"M80,15l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2z\"/>\n</vector>" + '\n');
let manifest = await readFile(manifestPath, 'utf8');
manifest = manifest.replace(/android:icon="@mipmap\\/ic_launcher"/g, 'android:icon="@drawable/sora_icon"');
manifest = manifest.replace(/android:roundIcon="@mipmap\\/ic_launcher_round"/g, 'android:roundIcon="@drawable/sora_icon"');
if (!manifest.includes('@drawable/sora_icon')) throw new Error('Could not find launcher icon declarations in AndroidManifest.xml');
await writeFile(manifestPath, manifest);
console.log('Installed SORA celestial vector launcher icon');
