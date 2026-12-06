import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const required = ['ANDROID_KEYSTORE_PATH', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS', 'ANDROID_KEY_PASSWORD'];
for (const key of required) { if (!process.env[key]) throw new Error('Missing required release-signing environment variable: ' + key); }
const path = resolve('android/app/build.gradle');
let gradle = await readFile(path, 'utf8');
if (gradle.includes('SORA_RELEASE_SIGNING_CONFIG')) throw new Error('Release signing configuration already exists; refusing to append it twice.');
gradle += "\n\n// SORA_RELEASE_SIGNING_CONFIG — injected only in the signed-release CI job.\nandroid {\n    signingConfigs {\n        release {\n            storeFile file(System.getenv('ANDROID_KEYSTORE_PATH'))\n            storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')\n            keyAlias System.getenv('ANDROID_KEY_ALIAS')\n            keyPassword System.getenv('ANDROID_KEY_PASSWORD')\n        }\n    }\n    buildTypes {\n        release {\n            signingConfig signingConfigs.release\n            minifyEnabled false\n        }\n    }\n}\n";
await writeFile(path, gradle);
console.log('Configured signed release build without writing credentials into source files.');