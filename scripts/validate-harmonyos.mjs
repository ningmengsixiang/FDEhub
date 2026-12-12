const checks = [
  { label: 'Hvigor project and module modelVersion align', passed: hvigorConfig.modelVersion === '6.0.0' && rootPackage.modelVersion === '6.0.0' },
  { label: 'Hvigor required dependencies object exists', passed: typeof hvigorConfig.dependencies === 'object' && hvigorConfig.dependencies !== null },
  { label: 'Hvigor plugin declared at project scope', passed: rootPackage.devDependencies?.['@ohos/hvigor-ohos-plugin'] === '6.0.0' },
  { label: 'Root and module Hvigor task types', passed: rootHvigorfile.includes('system: appTasks') && moduleHvigorfile.includes('system: hapTasks') },
  { label: 'Stage entry module', passed: /"type"\s*:\s*"entry"/.test(moduleConfig) },
  { label: 'Internet permission', passed: /ohos\.permission\.INTERNET/.test(moduleConfig) },
  { label: 'Native ArkUI page', passed: /@Entry[\s\S]*@Component/.test(page) },
  { label: 'Native Video component', passed: /\bVideo\s*\(/.test(page) },
  { label: 'No WebView shell', passed: !/@ohos\.web\.webview|WebviewController|\bWeb\s*\(/.test(page) },
  { label: 'WindowStage API imported from ArkUI', passed: /import \{ window \} from '@kit\.ArkUI'/.test(ability) },
  { label: 'JWT authorization header', passed: /Authorization/.test(api) && /JWT /.test(api) },
  { label: 'Course catalogue and detail endpoints', passed: /\/api\/v1\/courses/.test(api) },
  { label: 'My Courses endpoint', passed: /\/api\/v1\/me\/courses/.test(api) },
  { label: 'Lesson progress and completion endpoints', passed: /\/progress/.test(api) && /\/complete/.test(api) },
  { label: 'Asset Store Kit secret storage', passed: /@kit\.AssetStoreKit/.test(secure) && /asset\.Tag\.SECRET/.test(secure) },
  { label: 'Community post detail endpoint', passed: /communityPostDetail/.test(api) && api.includes('/api/v1/community/posts/')  },
  { label: 'Community like and unlike endpoints', passed: /likeCommunityPost/.test(api) && /unlikeCommunityPost/.test(api) },
  { label: 'Community comments endpoints', passed: /communityComments/.test(api) && /createCommunityComment/.test(api) },
  { label: 'Session cleanup clears member-only state on logout and refresh failure', passed: /private clearMemberState/.test(page) && /private async signOut/.test(page) && /this\.clearMemberState\(\)/.test(page) && /followingMembers = \[\]/.test(page) && /communityFeedType = 'recommended'/.test(page) },
  { label: 'Pending comment withdrawal endpoint', passed: /removePendingCommunityComment/.test(api) && api.includes('/api/v1/community/comments/') },
  { label: 'Comment reports support', passed: /reportCommunityTarget/.test(api) && /targetType/.test(api) },
  { label: 'Report reason and target UI', passed: /ReportReasonButton/.test(page) && /reportTargetType/.test(page) },
  { label: 'Pending comment withdrawal and comment reporting UI', passed: /retractPendingComment/.test(page) && /openCommentReport/.test(page) },
  { label: 'Community report endpoint', passed: /reportCommunityPost/.test(api) && api.includes('/api/v1/community/reports') },
  { label: 'Community DTO includes moderation status', passed: /status\?: string/.test(models) && /CommunityPostDetail/.test(models) },
  { label: 'Community detail, like and comment UI', passed: /CommunityPostDetailPage/.test(page) && /toggleCommunityLike/.test(page) && /submitCommunityComment/.test(page) },
  { label: 'Unpublished posts skip interaction requests', passed: /post\.status !== 'published'/.test(page) },
  { label: 'Member profile endpoints', passed: /memberProfile/.test(api) && /updateMemberProfile/.test(api) && api.includes('/api/v1/members/me') },
  { label: 'Bookmark read and write endpoints', passed: /memberBookmarks/.test(api) && /addBookmark/.test(api) && /removeBookmark/.test(api) && api.includes('/api/v1/me/bookmarks') },
  { label: 'Recent view read, write and clear endpoints', passed: /memberRecentViews/.test(api) && /recordRecentView/.test(api) && /clearRecentViews/.test(api) && api.includes('/api/v1/me/recent-views') },
  { label: 'Own community submissions endpoint', passed: /myCommunityPosts/.test(api) && api.includes('/api/v1/me/community-posts') },
  { label: 'Community submission endpoint', passed: /createCommunityPost/.test(api) && api.includes('/api/v1/community/posts') },
  { label: 'Community recommended and following feeds', passed: /communityPosts/.test(api) && /following/.test(api) && /communityFeedType/.test(page) },
  { label: 'Member follow state, follow and unfollow endpoints', passed: /communityMemberFollowState/.test(api) && /followCommunityMember/.test(api) && /unfollowCommunityMember/.test(api) },
  { label: 'Current member following list endpoint', passed: /myFollows/.test(api) && api.includes('/api/v1/me/follows') },
  { label: 'Native follow author controls and following feed UI', passed: /toggleAuthorFollow/.test(page) && /selectedAuthorFollowState/.test(page) && /loadCommunityFeed/.test(page) },
  { label: 'Personal center lists followed members', passed: /followingMembers/.test(page) && /unfollowFromList/.test(page) },
  { label: 'Profile editing UI', passed: /ProfilePage/.test(page) && /saveMemberProfile/.test(page) && /ProfileFocusOption/.test(page) },
  { label: 'Bookmark controls on course and post details', passed: /selectedCourseBookmarked/.test(page) && /selectedPostBookmarked/.test(page) && /toggleBookmark/.test(page) },
  { label: 'Recent view tracking and clearing UI', passed: /recordRecentView/.test(page) && /clearRecentHistory/.test(page) },
  { label: 'Saved and recent content in personal center', passed: /PersonalContentCard/.test(page) && /savedBookmarks/.test(page) && /recentViews/.test(page) },
  { label: 'Own community moderation states in personal center', passed: /myCommunitySubmissions/.test(page) && /moderationNote/.test(page) },
  { label: 'Native community contribution composer', passed: /NewCommunityPostOverlay/.test(page) && /submitNewCommunityPost/.test(page) },
  { label: 'Video waits for progress before mounting', passed: /lessonProgressLoaded/.test(page) },
  { label: 'Video restores position after prepared event', passed: /\.onPrepared/.test(page) && /setCurrentTime\(this\.savedPosition\)/.test(page) },
  { label: 'Native member registration uses shared API', passed: /registerMember\(/.test(api) && /submitRegistration\(/.test(page) && /acceptedTerms: true/.test(page) },
  { label: 'Native registration requires explicit terms consent', passed: /this\.acceptedTerms/.test(page) && /!this\.acceptedTerms/.test(page) },
  { label: 'Native password recovery uses shared API', passed: /requestPasswordReset\(/.test(api) && /forgot-password/.test(api) && /requestPasswordReset\(/.test(page) },
  { label: 'Native email verification and reset API contracts', passed: /verifyMemberEmail\(/.test(api) && /verify-email/.test(api) && /resetMemberPassword\(/.test(api) && /reset-password/.test(api) },
  { label: 'Native registration requires matching password confirmation', passed: /passwordConfirm/.test(page) && /this\.password !== this\.passwordConfirm/.test(page) },
  { label: 'Email verification form and submit handler', passed: /authMode === 'verify'/.test(page) && /submitEmailVerification/.test(page) && /粘贴邮箱验证令牌/.test(page) },
  { label: 'Password reset form and submit handler', passed: /authMode === 'reset'/.test(page) && /submitPasswordReset/.test(page) && /粘贴密码重置令牌/.test(page) },
  { label: 'Password reset returns user to sign-in', passed: /密码已重置，请使用新密码重新登录/.test(page) },
];

const malformed = checks
  .map((check, index) => ({ check, index }))
  .filter(({ check }) => !check || typeof check.label !== 'string' || typeof check.passed !== 'boolean');
if (malformed.length > 0) {
  console.error('Malformed HarmonyOS validator entries: ' +
    malformed.map(({ check, index }) => index + ':' + JSON.stringify(check)).join('; '));
  process.exit(1);
}
const failed = checks.filter((check) => check.passed !== true);
for (const check of checks) {
  console.log((check.passed ? 'PASS ' : 'FAIL ') + check.label);
}
if (failed.length > 0) {
  console.error('Failed checks: ' + failed.map((check) => check.label).join(', '));
  process.exit(1);
}
console.log('HarmonyOS static contract checks passed. This is not a substitute for Hvigor HAP compilation or emulator/device QA.');
