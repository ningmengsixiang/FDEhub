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
  ['Hvigor project and module modelVersion align', hvigorConfig.modelVersion === '6.0.0' && rootPackage.modelVersion === '6.0.0'],
  ['Hvigor required dependencies object exists', typeof hvigorConfig.dependencies === 'object' && hvigorConfig.dependencies !== null],
  ['Hvigor plugin declared at project scope', rootPackage.devDependencies?.['@ohos/hvigor-ohos-plugin'] === '6.0.0'],
  ['Root and module Hvigor task types', rootHvigorfile.includes('system: appTasks') && moduleHvigorfile.includes('system: hapTasks')],
  ['Stage entry module', /"type"\s*:\s*"entry"/.test(moduleConfig)],
  ['Internet permission', /ohos\.permission\.INTERNET/.test(moduleConfig)],
  ['Native ArkUI page', /@Entry[\s\S]*@Component/.test(page)],
  ['Native Video component', /\bVideo\s*\(/.test(page)],
  ['No WebView shell', !/@ohos\.web\.webview|WebviewController|\bWeb\s*\(/.test(page)],
  ['WindowStage API imported from ArkUI', /import \{ window \} from '@kit\.ArkUI'/.test(ability)],
  ['JWT authorization header', /Authorization/.test(api) && /JWT /.test(api)],
  ['Course catalogue and detail endpoints', /\/api\/v1\/courses/.test(api)],
  ['My Courses endpoint', /\/api\/v1\/me\/courses/.test(api)],
  ['Lesson progress and completion endpoints', /\/progress/.test(api) && /\/complete/.test(api)],
  ['Asset Store Kit secret storage', /@kit\.AssetStoreKit/.test(secure) && /asset\.Tag\.SECRET/.test(secure)],
  ['Community post detail endpoint', /communityPostDetail/.test(api) && api.includes('/api/v1/community/posts/') ],
  ['Community like and unlike endpoints', /likeCommunityPost/.test(api) && /unlikeCommunityPost/.test(api)],
  ['Community comments endpoints', /communityComments/.test(api) && /createCommunityComment/.test(api)],
  ['Session cleanup clears member-only state on logout and refresh failure', /private clearMemberState/.test(page) && /private async signOut/.test(page) && /this\.clearMemberState\(\)/.test(page) && /followingMembers = \[\]/.test(page) && /communityFeedType = 'recommended'/.test(page)],
  ['Pending comment withdrawal endpoint', /removePendingCommunityComment/.test(api) && api.includes('/api/v1/community/comments/')],
  ['Comment reports support', /reportCommunityTarget/.test(api) && /targetType/.test(api)],
  ['Report reason and target UI', /ReportReasonButton/.test(page) && /reportTargetType/.test(page)],
  ['Pending comment withdrawal and comment reporting UI', /retractPendingComment/.test(page) && /openCommentReport/.test(page)],
  ['Community report endpoint', /reportCommunityPost/.test(api) && api.includes('/api/v1/community/reports')],
  ['Community DTO includes moderation status', /status\?: string/.test(models) && /CommunityPostDetail/.test(models)],
  ['Community detail, like and comment UI', /CommunityPostDetailPage/.test(page) && /toggleCommunityLike/.test(page) && /submitCommunityComment/.test(page)],
  ['Unpublished posts skip interaction requests', /post\.status !== 'published'/.test(page)],
  ['Member profile endpoints', /memberProfile/.test(api) && /updateMemberProfile/.test(api) && api.includes('/api/v1/members/me')],
  ['Bookmark read and write endpoints', /memberBookmarks/.test(api) && /addBookmark/.test(api) && /removeBookmark/.test(api) && api.includes('/api/v1/me/bookmarks')],
  ['Recent view read, write and clear endpoints', /memberRecentViews/.test(api) && /recordRecentView/.test(api) && /clearRecentViews/.test(api) && api.includes('/api/v1/me/recent-views')],
  ['Own community submissions endpoint', /myCommunityPosts/.test(api) && api.includes('/api/v1/me/community-posts')],
  ['Community draft create endpoint', /createCommunityDraft/.test(api) && api.includes('/api/v1/me/community-posts')],
  ['Editable community draft read endpoint', /editableCommunityPost/.test(api) && /RequestMethod.GET/.test(api)],
  ['Community draft resubmission endpoint', /resubmitCommunityPost/.test(api) && /RequestMethod.PATCH/.test(api)],
  ['Community draft editor and save UI', /openEditCommunitySubmission/.test(page) && /saveCommunityDraft/.test(page) && /编辑并提交审核/.test(page)],
  ['Community submission endpoint', /createCommunityPost/.test(api) && api.includes('/api/v1/community/posts')],
  ['Community recommended and following feeds', /communityPosts/.test(api) && /following/.test(api) && /communityFeedType/.test(page)],
  ['Member follow state, follow and unfollow endpoints', /communityMemberFollowState/.test(api) && /followCommunityMember/.test(api) && /unfollowCommunityMember/.test(api)],
  ['Current member following list endpoint', /myFollows/.test(api) && api.includes('/api/v1/me/follows')],
  ['Native follow author controls and following feed UI', /toggleAuthorFollow/.test(page) && /selectedAuthorFollowState/.test(page) && /loadCommunityFeed/.test(page)],
  ['Personal center lists followed members', /followingMembers/.test(page) && /unfollowFromList/.test(page)],
  ['Profile editing UI', /ProfilePage/.test(page) && /saveMemberProfile/.test(page) && /ProfileFocusOption/.test(page)],
  ['Bookmark controls on course and post details', /selectedCourseBookmarked/.test(page) && /selectedPostBookmarked/.test(page) && /toggleBookmark/.test(page)],
  ['Recent view tracking and clearing UI', /recordRecentView/.test(page) && /clearRecentHistory/.test(page)],
  ['Saved and recent content in personal center', /PersonalContentCard/.test(page) && /savedBookmarks/.test(page) && /recentViews/.test(page)],
  ['Own community moderation states in personal center', /myCommunitySubmissions/.test(page) && /moderationNote/.test(page)],
  ['Native community contribution composer', /NewCommunityPostOverlay/.test(page) && /submitNewCommunityPost/.test(page)],
  ['Video waits for progress before mounting', /lessonProgressLoaded/.test(page)],
  ['Video restores position after prepared event', /\.onPrepared/.test(page) && /setCurrentTime\(this\.savedPosition\)/.test(page)],
  ['Native member registration uses shared API', /registerMember\(/.test(api) && /submitRegistration\(/.test(page) && /acceptedTerms: true/.test(page)],
  ['Native registration requires explicit terms consent', /this\.acceptedTerms/.test(page) && /!this\.acceptedTerms/.test(page)],
  ['Native password recovery uses shared API', /requestPasswordReset\(/.test(api) && /forgot-password/.test(api) && /requestPasswordReset\(/.test(page)],
  ['Native email verification and reset API contracts', /verifyMemberEmail\(/.test(api) && /verify-email/.test(api) && /resetMemberPassword\(/.test(api) && /reset-password/.test(api)],
  ['Native registration requires matching password confirmation', /passwordConfirm/.test(page) && /this\.password !== this\.passwordConfirm/.test(page)],
  ['Email verification form and submit handler', /authMode === 'verify'/.test(page) && /submitEmailVerification/.test(page) && /粘贴邮箱验证令牌/.test(page)],
  ['Password reset form and submit handler', /authMode === 'reset'/.test(page) && /submitPasswordReset/.test(page) && /粘贴密码重置令牌/.test(page)],
  ['Password reset returns user to sign-in', /密码已重置，请使用新密码重新登录/.test(page)],
  ['Native registration requires matching password confirmation', /passwordConfirm/.test(page) && /this\.password !== this\.passwordConfirm/.test(page)],
  ['Email verification form and submit handler', /authMode === 'verify'/.test(page) && /submitEmailVerification/.test(page) && /粘贴邮箱验证令牌/.test(page)],
  ['Password reset form and submit handler', /authMode === 'reset'/.test(page) && /submitPasswordReset/.test(page) && /粘贴密码重置令牌/.test(page)],
  ['Password reset returns user to sign-in', /密码已重置，请使用新密码重新登录/.test(page)],
];

const malformed = checks
  .map((check, index) => ({ check, index }))
  .filter(({ check }) => !Array.isArray(check) || check.length < 2 || typeof check[0] !== 'string');
if (malformed.length > 0) {
  console.error('Malformed HarmonyOS validator entries: ' + malformed.map(({ index }) => index).join(', '));
  process.exit(1);
}
const failed = checks.filter((check) => check[1] !== true);
for (const check of checks) {
  const label = check[0];
  const passed = check[1] === true;
  console.log((passed ? 'PASS ' : 'FAIL ') + label);
}
if (failed.length > 0) {
  console.error('Failed checks: ' + failed.map((check) => check[0]).join(', '));
  process.exit(1);
}
console.log('HarmonyOS static contract checks passed. This is not a substitute for Hvigor HAP compilation or emulator/device QA.');
