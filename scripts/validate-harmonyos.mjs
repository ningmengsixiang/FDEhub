import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const requiredFiles = [
  'apps/harmonyos/build-profile.json5',
  'apps/harmonyos/AppScope/app.json5',
  'apps/harmonyos/entry/src/main/module.json5',
  'apps/harmonyos/entry/src/main/ets/entryability/EntryAbility.ets',
  'apps/harmonyos/entry/src/main/ets/pages/Index.ets',
  'apps/harmonyos/entry/src/main/ets/data/ApiClient.ets',
  'apps/harmonyos/entry/src/main/ets/security/SecureTokenStore.ets',
  'apps/harmonyos/entry/src/main/ets/model/Models.ets'
];
const missing = requiredFiles.filter((file) => !fs.existsSync(path.join(root, file)));
if (missing.length > 0) {
  console.error('Missing HarmonyOS project files:');
  for (const file of missing) console.error(' - ' + file);
  process.exit(1);
}
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const moduleConfig = read('apps/harmonyos/entry/src/main/module.json5');
const page = read('apps/harmonyos/entry/src/main/ets/pages/Index.ets');
const api = read('apps/harmonyos/entry/src/main/ets/data/ApiClient.ets');
const secure = read('apps/harmonyos/entry/src/main/ets/security/SecureTokenStore.ets');
const ability = read('apps/harmonyos/entry/src/main/ets/entryability/EntryAbility.ets');
const checks = [
  ['Stage entry module', /"type"\s*:\s*"entry"/.test(moduleConfig)],
  ['Internet permission', /ohos\.permission\.INTERNET/.test(moduleConfig)],
  ['Native ArkUI page', /@Entry[\s\S]*@Component/.test(page)],
  ['Native Video component', /\bVideo\s*\(/.test(page)],
  ['No WebView shell', !/@ohos\.web\.webview|WebviewController|\bWeb\s*\(/.test(page)],
  ['JWT authorization header', /Authorization/.test(api) && /JWT /.test(api)],
  ['Course catalogue endpoint', /\/api\/v1\/courses/.test(api)],
  ['My Courses endpoint', /\/api\/v1\/me\/courses/.test(api)],
  ['Learning progress endpoints', /\/progress/.test(api) && /\/complete/.test(api)],
  ['Asset Store Kit secret storage', /@kit\.AssetStoreKit/.test(secure) && /asset\.Tag\.SECRET/.test(secure)]
];
const failed = checks.filter(([, passed]) => !passed);
for (const [label, passed] of checks) console.log((passed ? 'PASS ' : 'FAIL ') + label);
if (failed.length > 0) process.exit(1);
console.log('Static contract checks passed. This is not a substitute for Hvigor HAP compilation or emulator/device QA.');
