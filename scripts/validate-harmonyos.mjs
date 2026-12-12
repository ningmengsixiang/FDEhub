import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const requiredFiles = [
  'apps/harmonyos/build-profile.json5',
  'apps/harmonyos/oh-package.json5',
  'apps/harmonyos/hvigor/hvigor-config.json5',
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
const models = read('apps/harmonyos/entry/src/main/ets/model/Models.ets');
const rootPackage = JSON.parse(read('apps/harmonyos/oh-package.json5'));
const hvigorConfig = JSON.parse(read('apps/harmonyos/hvigor/hvigor-config.json5'));
const rootHvigorfile = read('apps/harmonyos/hvigorfile.ts');
const moduleHvigorfile = read('apps/harmonyos/entry/hvigorfile.ts');

const checks = [
  ['Project and Hvigor modelVersion align', hvigorConfig.modelVersion === '6.0.0' && rootPackage.modelVersion === '6.0.0'],
  ['Hvigor required dependencies object exists', typeof hvigorConfig.dependencies === 'object' && hvigorConfig.dependencies !== null],
  ['Hvigor build plugin declared at project scope', rootPackage.devDependencies?.['@ohos/hvigor-ohos-plugin'] === '6.0.0'],
  ['Root and module Hvigor task types', rootHvigorfile.includes('system: appTasks') && moduleHvigorfile.includes('system: hapTasks')],
  ['Stage entry module', /"type"\s*:\s*"entry"/.test(moduleConfig)],
  ['Internet permission', /ohos\.permission\.INTERNET/.test(moduleConfig)],
  ['Native ArkUI page', /@Entry[\s\S]*@Component/.test(page)],
  ['Native Video component', /\bVideo\s*\(/.test(page)],
  ['No WebView shell', !/@ohos\.web\.webview|WebviewController|\bWeb\s*\(/.test(page)],
  ['WindowStage API imported from ArkUI', /import \{ window \} from '@kit\.ArkUI'/.test(ability)],
  ['JWT authorization header', /Authorization/.test(api) && /JWT /.test(api)],
  ['Course catalogue endpoint', /\/api\/v1\/courses/.test(api)],
  ['My Courses endpoint', /\/api\/v1\/me\/courses/.test(api)],
  ['Learning progress endpoints', /\/progress/.test(api) && /\/complete/.test(api)],
  ['Asset Store Kit secret storage', /@kit\.AssetStoreKit/.test(secure) && /asset\.Tag\.SECRET/.test(secure)],
  ['Community post detail endpoint', /communityPostDetail/.test(api) && /\/api\/v1\/community\/posts\//.test(api)],
  ['Community like and unlike endpoints', /likeCommunityPost/.test(api) && /unlikeCommunityPost/.test(api)],
  ['Community comments endpoints', /communityComments/.test(api) && /createCommunityComment/.test(api)],
  ['Pending comment withdrawal endpoint', /removePendingCommunityComment/.test(api) && api.includes('/api/v1/community/comments/')],
  ['Comment reports supported', /reportCommunityTarget/.test(api) && /targetType/.test(api)],
  ['Report reason and target selection UI', /ReportReasonButton/.test(page) && /reportTargetType/.test(page)],
  ['Pending comment withdrawal and comment reporting UI', /retractPendingComment/.test(page) && /openCommentReport/.test(page)],
  ['Community reports endpoint', /reportCommunityPost/.test(api) && /\/api\/v1\/community\/reports/.test(api)],
  ['Community DTO includes moderation status', /status\?: string/.test(models) && /CommunityPostDetail/.test(models)],
  ['Community UI exposes detail, like and comment', /CommunityPostDetailPage/.test(page) && /toggleCommunityLike/.test(page) && /submitCommunityComment/.test(page)],
  ['Unpublished posts skip interaction requests', /post\.status !== 'published'/.test(page)],
  ['Video waits for progress before mounting', /lessonProgressLoaded/.test(page)],
  ['Video restores position after prepared event', /\.onPrepared/.test(page) && /setCurrentTime\(this\.savedPosition\)/.test(page)]
];
  ['Member profile endpoints', /memberProfile/.test(api) && /updateMemberProfile/.test(api) && api.includes('/api/v1/members/me')],
  ['Bookmark read and write endpoints', /memberBookmarks/.test(api) && /addBookmark/.test(api) && /removeBookmark/.test(api) && api.includes('/api/v1/me/bookmarks')],
  ['Recent view read, write and clear endpoints', /memberRecentViews/.test(api) && /recordRecentView/.test(api) && /clearRecentViews/.test(api) && api.includes('/api/v1/me/recent-views')],
  ['Own community submissions endpoint', /myCommunityPosts/.test(api) && api.includes('/api/v1/me/community-posts')],
  ['Profile editing UI is rendered', /ProfilePage/.test(page) && /saveMemberProfile/.test(page) && /ProfileFocusOption/.test(page)],
  ['Bookmark controls exist on course and community detail', /selectedCourseBookmarked/.test(page) && /selectedPostBookmarked/.test(page) && /toggleBookmark/.test(page)],
  ['Recent view tracking and clearing UI exists', /recordRecentView/.test(page) && /clearRecentHistory/.test(page)],
  ['Saved and recent content are rendered in personal center', /PersonalContentCard/.test(page) && /savedBookmarks/.test(page) && /recentViews/.test(page)],
  ['Own community moderation states render in personal center', /myCommunitySubmissions/.test(page) && /moderationNote/.test(page)],
  ['Member profile endpoints', /memberProfile/.test(api) && /updateMemberProfile/.test(api) && api.includes('/api/v1/members/me')],
  ['Bookmark read and write endpoints', /memberBookmarks/.test(api) && /addBookmark/.test(api) && /removeBookmark/.test(api) && api.includes('/api/v1/me/bookmarks')],
  ['Recent view read, write and clear endpoints', /memberRecentViews/.test(api) && /recordRecentView/.test(api) && /clearRecentViews/.test(api) && api.includes('/api/v1/me/recent-views')],
  ['Own community submissions endpoint', /myCommunityPosts/.test(api) && api.includes('/api/v1/me/community-posts')],
  ['Community submission endpoint', /createCommunityPost/.test(api) && api.includes('/api/v1/community/posts')],
  ['Profile editing UI is rendered', /ProfilePage/.test(page) && /saveMemberProfile/.test(page) && /ProfileFocusOption/.test(page)],
  ['Bookmark controls exist on course and community detail', /selectedCourseBookmarked/.test(page) && /selectedPostBookmarked/.test(page) && /toggleBookmark/.test(page)],
  ['Recent view tracking and clearing UI exists', /recordRecentView/.test(page) && /clearRecentHistory/.test(page)],
  ['Saved and recent content render in personal center', /PersonalContentCard/.test(page) && /savedBookmarks/.test(page) && /recentViews/.test(page)],
  ['Own community moderation states render in personal center', /myCommunitySubmissions/.test(page) && /moderationNote/.test(page)],
  ['Native community contribution composer exists', /NewCommunityPostOverlay/.test(page) && /submitNewCommunityPost/.test(page)]
const failed = checks.filter(([, passed]) => !passed);
for (const [label, passed] of checks) console.log((passed ? 'PASS ' : 'FAIL ') + label);
if (failed.length > 0) process.exit(1);
console.log('Static contract checks passed. This is not a substitute for Hvigor HAP compilation or emulator/device QA.');
