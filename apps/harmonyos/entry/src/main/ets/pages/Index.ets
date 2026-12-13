import { common } from '@kit.AbilityKit';
import { Course, CourseDetail, CourseLesson, CommunityPost, CommunityPostDetail, CommunityComment, MyCourse, MemberProfile, MemberContentRecord, MemberCommunitySubmission, MemberContentType, CommunityFollowState, CommunityFollowMember, CreateCommunityPostInput } from '../model/Models';
import { ApiClient, ApiClientError } from '../data/ApiClient';
import { SecureTokenStore } from '../security/SecureTokenStore';
import { articlePlainText } from '../utils/ArticleText';

const BG: string = '#090A0D';
const PANEL: string = '#15171C';
const ALT: string = '#20232A';
const GOLD: string = '#D8B66D';
const MUTED: string = '#A5A8B0';
const WHITE: string = '#F5F2EA';

@Component
struct CourseCard {
  @Prop course: Course;
  onSelect: (course: Course) => void = () => {};
  build() {
    Column({ space: 9 }) {
      Row() {
        Text('FDE LEARNING').fontSize(10).fontWeight(FontWeight.Bold).fontColor(GOLD).letterSpacing(1.2);
        Blank();
        Text('免费').fontSize(10).fontColor(GOLD).padding(8).backgroundColor('#332B1D').borderRadius(12);
      }
      Text(this.course.title).fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE).maxLines(2);
      Text(this.course.summary ?? '面向 FDE 工程师的实战课程与工程经验。').fontSize(13).fontColor(MUTED).maxLines(2);
      Row() {
        Text(this.course.instructorName ?? 'FDEhub 讲师').fontSize(12).fontColor(MUTED);
        Blank();
        Text((this.course.durationMinutes ?? 0).toString() + ' 分钟').fontSize(12).fontColor(MUTED);
      }
      Button('查看课程').width('100%').height(40).backgroundColor(ALT).fontColor(GOLD)
        .onClick(() => this.onSelect(this.course));
    }.width('100%').padding(16).backgroundColor(PANEL).borderRadius(18)
      .border({ width: 1, color: '#292B31' });
  }
}

@Entry
@Component
struct Index {
  @State tab: number = 0;
  @State courseMode: number = 0;
  @State courses: Course[] = [];
  @State communityFeedType: 'recommended' | 'following' = 'recommended';
  @State pendingCommunityFeed: 'recommended' | 'following' | null = null;
  @State selectedAuthorFollowState: CommunityFollowState | null = null;
  @State followingMembers: CommunityFollowMember[] = [];
  @State posts: CommunityPost[] = [];
  @State myCourses: MyCourse[] = [];
  @State memberProfile: MemberProfile | null = null;
  @State editingProfile: boolean = false;
  @State profileDisplayName: string = '';
  @State profileJobTitle: string = '';
  @State profileBio: string = '';
  @State profileFocusAreas: string[] = [];
  @State savedBookmarks: MemberContentRecord[] = [];
  @State recentViews: MemberContentRecord[] = [];
  @State myCommunitySubmissions: MemberCommunitySubmission[] = [];
  @State selectedCourseBookmarked: boolean = false;
  @State selectedPostBookmarked: boolean = false;
  @State newPostVisible: boolean = false;
  @State editingCommunitySubmissionId: number = 0;
  @State newPostType: 'practice' | 'discussion' | 'case' | 'resource' = 'practice';
  @State newPostTitle: string = '';
  @State newPostTopic: string = '';
  @State newPostSummary: string = '';
  @State newPostBody: string = '';
  @State newPostBlocks: CommunityDraftBlock[] = [{ id: 1, type: 'paragraph', text: '' }];
  @State nextPostBlockId: number = 2;
  @State originalPostBodyText: string = '';
  @State originalPostBody: Object | null = null;
  @State newPostBlockType: 'paragraph' | 'heading' | 'quote' | 'list' | 'code' = 'paragraph';
  @State selectedPost: CommunityPost | null = null;
  @State selectedPostDetail: CommunityPostDetail | null = null;
  @State communityLikeCount: number = 0;
  @State communityLiked: boolean = false;
  @State communityComments: CommunityComment[] = [];
  @State commentDraft: string = '';
  @State reportVisible: boolean = false;
  @State reportDescription: string = '';
  @State reportReason: string = 'spam';
  @State reportTargetType: 'post' | 'comment' = 'post';
  @State reportTargetId: number = 0;
  @State lessonProgressLoaded: boolean = true;
  @State token: string = '';
  @State displayName: string = 'FDEhub 访客';
  @State email: string = '';
  @State password: string = '';
  @State displayNameInput: string = '';
  @State authMode: 'login' | 'register' | 'verify' | 'forgot' | 'reset' = 'login';
  @State acceptedTerms: boolean = false;
  @State authToken: string = '';
  @State passwordConfirm: string = '';
  @State loading: boolean = false;
  @State loginVisible: boolean = false;
  @State selectedCourse: Course | null = null;
  @State detail: CourseDetail | null = null;
  @State selectedLesson: CourseLesson | null = null;
  @State currentPosition: number = 0;
  @State lastSavedPosition: number = 0;
  @State savedPosition: number = 0;
  @State errorMessage: string = '';
  @State infoMessage: string = '';

  private api: ApiClient = new ApiClient();
  private tokenStore: SecureTokenStore = new SecureTokenStore();
  private videoController: VideoController = new VideoController();

  aboutToAppear(): void { this.bootstrap(); }
  aboutToDisappear(): void { this.saveCurrentVideoProgress(); }

  private messageOf(error: Object, fallback: string): string {
    return error instanceof Error && error.message.length > 0 ? error.message : fallback;
  }

  private async bootstrap(): Promise<void> {
    this.loading = true;
    try {
      this.token = await this.tokenStore.read();
      if (this.token.length > 0) this.displayName = 'FDEhub 会员';
      await this.loadContent();
    } catch (error) {
      this.errorMessage = this.messageOf(error, '应用初始化失败。');
    } finally { this.loading = false; }
  }

  private clearMemberState(): void {
    this.token = '';
    this.displayName = 'FDEhub 访客';
    this.myCourses = [];
    this.memberProfile = null;
    this.profileDisplayName = '';
    this.profileJobTitle = '';
    this.profileBio = '';
    this.profileFocusAreas = [];
    this.savedBookmarks = [];
    this.recentViews = [];
    this.myCommunitySubmissions = [];
    this.followingMembers = [];
    this.selectedAuthorFollowState = null;
    this.selectedCourseBookmarked = false;
    this.selectedPostBookmarked = false;
    this.communityLiked = false;
    this.communityLikeCount = 0;
    this.communityComments = [];
    this.commentDraft = '';
    this.pendingCommunityFeed = null;
    this.communityFeedType = 'recommended';
    this.editingProfile = false;
    if (this.selectedPostDetail !== null && this.selectedPostDetail.status !== 'published') {
      this.selectedPost = null;
      this.selectedPostDetail = null;
    }
  }

  private async withSession<T>(operation: (accessToken: string) => Promise<T>): Promise<T> {
    if (this.token.length === 0) throw new Error('请先登录 FDEhub 账号。');
    try {
      return await operation(this.token);
    } catch (error) {
      if (error instanceof ApiClientError && error.statusCode === 401) {
        try {
          const refreshed = await this.api.refresh(this.token);
          this.token = refreshed.accessToken;
          this.displayName = refreshed.user.displayName ?? 'FDEhub 会员';
          await this.tokenStore.write(this.token);
          return await operation(this.token);
        } catch (refreshError) {
          await this.tokenStore.clear();
          this.clearMemberState();
          try {
            this.posts = await this.api.communityPosts('recommended');
          } catch (_feedError) {}
          throw refreshError;
        }
      }
      throw error;
    }
  }

  private async loadContent(): Promise<void> {
    this.loading = true;
    try {
      const postsPromise = this.communityFeedType === 'following' && this.token.length > 0
        ? this.withSession((token: string) => this.api.communityPosts('following', token))
        : this.api.communityPosts('recommended', this.token.length > 0 ? this.token : undefined);
      const publicData = await Promise.all([this.api.courses(), postsPromise]);
      this.courses = publicData[0];
      this.posts = publicData[1];
      this.myCourses = this.token.length > 0
        ? await this.withSession((token: string) => this.api.myCourses(token)) : [];
      this.errorMessage = '';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '暂时无法加载内容，请稍后重试。');
    } finally { this.loading = false; }
  }

  private async submitRegistration(): Promise<void> {
    const email = this.email.trim().toLowerCase();
    const displayName = this.displayNameInput.trim();
    if (email.length === 0 || !email.includes('@') || email.length > 254) {
      this.errorMessage = '请输入有效的邮箱地址。';
      return;
    }
    if (displayName.length < 2 || displayName.length > 80) {
      this.errorMessage = '显示名称需要 2–80 个字符。';
      return;
    }
    if (this.password.length < 12 || this.password.length > 128) {
      this.errorMessage = '密码长度需要 12–128 个字符。';
      return;
    }
    if (this.password !== this.passwordConfirm) {
      this.errorMessage = '两次输入的密码不一致。';
      return;
    }
    if (!this.acceptedTerms) {
      this.errorMessage = '请先阅读并同意服务条款与隐私政策。';
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    try {
      const result = await this.api.registerMember({
        email: email,
        password: this.password,
        displayName: displayName,
        acceptedTerms: true
      });
      this.password = '';
      this.passwordConfirm = '';
      this.authToken = '';
      this.authMode = 'verify';
      this.acceptedTerms = false;
      this.infoMessage = result.message || '注册申请已受理。如邮箱符合注册条件，系统会发送验证邮件。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '注册暂时不可用，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private async submitEmailVerification(): Promise<void> {
    const token = this.authToken.trim();
    if (token.length < 32 || token.length > 256) {
      this.errorMessage = '验证令牌长度无效，请从验证邮件中复制完整令牌。';
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    try {
      const result = await this.api.verifyMemberEmail(token);
      if (!result.verified) throw new Error('邮箱验证未完成，请检查验证链接。');
      this.authToken = '';
      this.authMode = 'login';
      this.infoMessage = '邮箱验证成功，请使用注册邮箱和密码登录。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '验证链接无效或已过期。');
    } finally {
      this.loading = false;
    }
  }

  private async requestPasswordReset(): Promise<void> {
    const email = this.email.trim().toLowerCase();
    if (email.length === 0 || !email.includes('@') || email.length > 254) {
      this.errorMessage = '请输入注册时使用的有效邮箱。';
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    try {
      const result = await this.api.requestPasswordReset(email);
      this.authToken = '';
      this.password = '';
      this.passwordConfirm = '';
      this.authMode = 'reset';
      this.infoMessage = result.message || '如该邮箱已注册且符合条件，系统会发送密码重置邮件。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '暂时无法发送重置邮件，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private async submitPasswordReset(): Promise<void> {
    const token = this.authToken.trim();
    if (token.length < 20 || token.length > 4096) {
      this.errorMessage = '重置令牌无效，请从密码重置邮件中复制完整令牌。';
      return;
    }
    if (this.password.length < 12 || this.password.length > 128) {
      this.errorMessage = '新密码长度需要 12–128 个字符。';
      return;
    }
    if (this.password !== this.passwordConfirm) {
      this.errorMessage = '两次输入的新密码不一致。';
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    try {
      await this.api.resetMemberPassword(token, this.password);
      this.authToken = '';
      this.password = '';
      this.passwordConfirm = '';
      this.authMode = 'login';
      this.infoMessage = '密码已重置，请使用新密码重新登录。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '重置链接无效或已过期，请重新申请。');
    } finally {
      this.loading = false;
    }
  }

  private async submitLogin(): Promise<void> {
    if (this.email.trim().length === 0 || this.password.length === 0) {
      this.errorMessage = '请输入邮箱和密码.';
      return;
    }
    this.loading = true;
    try {
      const result = await this.api.login(this.email.trim(), this.password);
      await this.tokenStore.write(result.accessToken);
      this.token = result.accessToken;
      this.displayName = result.user.displayName ?? 'FDEhub 会员';
      this.password = '';
      this.loginVisible = false;
      await this.loadContent();
      if (this.tab === 3) await this.loadPersonalCenter();
      if (this.pendingCommunityFeed !== null) {
        const nextFeed = this.pendingCommunityFeed;
        this.pendingCommunityFeed = null;
        await this.loadCommunityFeed(nextFeed);
      }
    } catch (error) {
      this.errorMessage = this.messageOf(error, '登录失败，请检查邮箱和密码。');
    } finally { this.loading = false; }
  }

  private async signOut(): Promise<void> {
    try { if (this.token.length > 0) await this.api.logout(this.token); } catch (_error) {}
    await this.tokenStore.clear();
    this.clearMemberState();
    this.infoMessage = '已安全退出登录。';
    this.loadCommunityFeed('recommended');
  }

  private async loadPersonalCenter(): Promise<void> {
    if (this.token.length === 0) return;
    try {
      // Run all personal endpoints inside one authenticated-session retry so a
      // single expired token does not trigger parallel refresh races.
      const result = await this.withSession(async (token: string) => {
        const profile = await this.api.memberProfile(token);
        const bookmarks = await this.api.memberBookmarks(token);
        const recent = await this.api.memberRecentViews(token);
        const submissions = await this.api.myCommunityPosts(token);
        const follows = await this.api.myFollows(token, 'following');
        return { profile: profile, bookmarks: bookmarks, recent: recent, submissions: submissions, follows: follows };
      });
      this.memberProfile = result.profile;
      this.profileDisplayName = result.profile.displayName ?? '';
      this.profileJobTitle = result.profile.jobTitle ?? '';
      this.profileBio = result.profile.bio ?? '';
      this.profileFocusAreas = result.profile.focusAreas ?? [];
      this.savedBookmarks = result.bookmarks.items;
      this.recentViews = result.recent.items;
      this.myCommunitySubmissions = result.submissions.items;
      this.followingMembers = result.follows.items;
      this.displayName = result.profile.displayName ?? 'FDEhub 会员';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '无法加载个人中心数据。');
    }
  }

  private toggleProfileFocus(value: string): void {
    if (this.profileFocusAreas.includes(value)) {
      this.profileFocusAreas = this.profileFocusAreas.filter((item: string) => item !== value);
    } else if (this.profileFocusAreas.length < 5) {
      this.profileFocusAreas = [...this.profileFocusAreas, value];
    } else {
      this.errorMessage = '最多选择 5 个关注方向。';
    }
  }

  private async saveMemberProfile(): Promise<void> {
    if (this.profileDisplayName.trim().length < 2 || this.profileDisplayName.trim().length > 80) {
      this.errorMessage = '显示名称需要填写 2–80 个字符。';
      return;
    }
    if (this.profileJobTitle.trim().length > 120 || this.profileBio.trim().length > 600) {
      this.errorMessage = '职位最多 120 字，个人简介最多 600 字。';
      return;
    }
    this.loading = true;
    try {
      const profile = await this.withSession((token: string) => this.api.updateMemberProfile({
        displayName: this.profileDisplayName.trim(),
        jobTitle: this.profileJobTitle.trim(),
        bio: this.profileBio.trim(),
        focusAreas: this.profileFocusAreas
      }, token));
      this.memberProfile = profile;
      this.displayName = profile.displayName ?? 'FDEhub 会员';
      this.editingProfile = false;
      this.infoMessage = '个人资料已保存。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '保存个人资料失败。');
    } finally {
      this.loading = false;
    }
  }

  private async refreshSavedBookmarks(): Promise<void> {
    if (this.token.length === 0) {
      this.savedBookmarks = [];
      return;
    }
    const result = await this.withSession((token: string) => this.api.memberBookmarks(token));
    this.savedBookmarks = result.items;
  }

  private async toggleBookmark(targetType: MemberContentType, targetId: number, current: boolean): Promise<void> {
    if (!Number.isSafeInteger(targetId) || targetId <= 0) {
      this.errorMessage = '收藏目标无效，请刷新内容后重试。';
      return;
    }
    if (this.token.length === 0) {
      this.loginVisible = true;
      this.errorMessage = '登录后可以收藏内容。';
      return;
    }
    this.loading = true;
    try {
      await this.withSession(async (token: string) => {
        if (current) {
          await this.api.removeBookmark(targetType, targetId, token);
        } else {
          await this.api.addBookmark(targetType, targetId, token);
        }
      });
      if (targetType === 'courses') this.selectedCourseBookmarked = !current;
      if (targetType === 'community-posts') this.selectedPostBookmarked = !current;
      await this.refreshSavedBookmarks();
      this.infoMessage = current ? '已取消收藏。' : '已加入收藏。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '收藏操作失败。');
    } finally {
      this.loading = false;
    }
  }

  private async clearRecentHistory(): Promise<void> {
    if (this.token.length === 0) return;
    this.loading = true;
    try {
      await this.withSession((token: string) => this.api.clearRecentViews(token));
      this.recentViews = [];
      this.infoMessage = '最近浏览记录已清除。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '清除最近浏览失败。');
    } finally {
      this.loading = false;
    }
  }

  private async openMemberContent(item: MemberContentRecord): Promise<void> {
    if (item.targetType === 'courses') {
      const course = this.courses.find((value: Course) => value.id.toString() === item.targetId);
      if (course !== undefined) {
        await this.openCourse(course);
      } else {
        this.errorMessage = '当前课程列表中找不到这条收藏，请刷新后重试。';
      }
    } else if (item.targetType === 'community-posts') {
      const postId = Number(item.targetId);
      if (Number.isSafeInteger(postId) && postId > 0) {
        await this.openPost({ id: postId, title: item.title, summary: item.summary, status: 'published' });
      }
    } else {
      this.errorMessage = '此内容类型暂未接入鸿蒙原生阅读页。';
    }
  }

  private async openEditCommunitySubmission(item: MemberCommunitySubmission): Promise<void> {
    if (item.status !== 'draft' && item.status !== 'revision_requested') return;
    this.loading = true;
    this.errorMessage = '';
    try {
      const editable = await this.withSession((token: string) => this.api.editableCommunityPost(item.id, token));
      this.editingCommunitySubmissionId = editable.id;
      this.newPostType = editable.postType;
      this.newPostTitle = editable.title;
      this.newPostTopic = editable.topic;
      this.newPostSummary = editable.summary;
      this.newPostBody = editable.bodyText;
      this.newPostBlocks = [{ id: 1, type: 'paragraph', text: editable.bodyText }];
      this.nextPostBlockId = 2;
      this.originalPostBodyText = editable.bodyText;
      this.originalPostBody = editable.body;
      this.newPostVisible = true;
    } catch (error) {
      this.errorMessage = this.messageOf(error, '无法读取这篇投稿的可编辑内容。');
    } finally {
      this.loading = false;
    }
  }

  private openNewCommunityPost(): void {
    if (this.token.length === 0) {
      this.loginVisible = true;
      this.errorMessage = '登录后可以发布工程实践与社区讨论。';
      return;
    }
    this.newPostVisible = true;
    this.editingCommunitySubmissionId = 0;
    this.newPostType = 'practice';
    this.newPostTitle = '';
    this.newPostTopic = '';
    this.newPostSummary = '';
    this.newPostBody = '';
    this.newPostBlocks = [{ id: 1, type: 'paragraph', text: '' }];
    this.nextPostBlockId = 2;
    this.originalPostBodyText = '';
    this.originalPostBody = null;
    this.newPostBlockType = 'paragraph';
    this.errorMessage = '';
  }

  private buildLexicalBody(blocks: CommunityDraftBlock[]): Object {
    const children: Object[] = [];
    blocks.forEach((block: CommunityDraftBlock) => {
      const textNode = {
        type: 'text', version: 1, text: block.text, detail: 0, format: 0, mode: 'normal', style: ''
      };
      const paragraph = {
        type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0,
        children: [textNode]
      };
      let content: Object = paragraph;
      if (block.type === 'heading') {
        content = { type: 'heading', version: 1, tag: 'h2', direction: 'ltr', format: '', indent: 0, children: [textNode] };
      } else if (block.type === 'quote') {
        content = { type: 'quote', version: 1, children: [paragraph] };
      } else if (block.type === 'list') {
        content = { type: 'list', version: 1, listType: 'bullet', start: 1,
          children: [{ type: 'listitem', version: 1, value: 1, children: [paragraph] }] };
      } else if (block.type === 'code') {
        content = { type: 'code', version: 1, language: 'text',
          children: [{ type: 'code-highlight', version: 1, text: block.text }] };
      }
      children.push(content);
    });
    return {
      root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: children }
    };
  }

  private async saveCommunityDraft(): Promise<void> {
    if (this.token.length === 0) {
      this.newPostVisible = false;
      this.loginVisible = true;
      return;
    }
    const title = this.newPostTitle.trim();
    const topic = this.newPostTopic.trim();
    const summary = this.newPostSummary.trim();
    const bodyText = this.newPostBlocks.map((block: CommunityDraftBlock) => block.text.trim()).join('');
    if (title.length < 8 || title.length > 120 || topic.length < 2 || topic.length > 80 ||
        summary.length < 20 || summary.length > 500 || bodyText.length < 20 || bodyText.length > 12000) {
      this.errorMessage = '请检查标题、话题、摘要和正文长度后再保存草稿。';
      return;
    }
    const input: CreateCommunityPostInput = {
      postType: this.newPostType,
      title: title,
      topic: topic,
      summary: summary,
      body: this.buildLexicalBody(this.newPostBlocks)
    };
    this.loading = true;
    try {
      await this.withSession((token: string) => this.api.createCommunityDraft(input, token));
      this.newPostVisible = false;
      this.infoMessage = '草稿已保存。你可以在“我的社区投稿”中继续编辑并提交审核。';
      this.editingCommunitySubmissionId = 0;
      await this.loadPersonalCenter();
    } catch (error) {
      this.errorMessage = this.messageOf(error, '草稿保存失败，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private async submitNewCommunityPost(): Promise<void> {
    if (this.token.length === 0) {
      this.newPostVisible = false;
      this.loginVisible = true;
      return;
    }
    const title = this.newPostTitle.trim();
    const topic = this.newPostTopic.trim();
    const summary = this.newPostSummary.trim();
    const bodyText = this.newPostBlocks.map((block: CommunityDraftBlock) => block.text.trim()).join('');
    if (title.length < 8 || title.length > 120) {
      this.errorMessage = '标题需要 8–120 个字符。';
      return;
    }
    if (topic.length < 2 || topic.length > 80) {
      this.errorMessage = '话题需要 2–80 个字符。';
      return;
    }
    if (summary.length < 20 || summary.length > 500) {
      this.errorMessage = '摘要需要 20–500 个字符。';
      return;
    }
    if (bodyText.length < 20 || bodyText.length > 12000) {
      this.errorMessage = '正文需要 20–12000 个字符。';
      return;
    }

    const body: Object = this.editingCommunitySubmissionId > 0 &&
      this.newPostBlocks.map((block: CommunityDraftBlock) => block.text).join('') === this.originalPostBodyText && this.originalPostBody !== null
      ? this.originalPostBody : this.buildLexicalBody(this.newPostBlocks);
    this.loading = true;
    try {
      const input: CreateCommunityPostInput = {
        postType: this.newPostType,
        title: title,
        topic: topic,
        summary: summary,
        body: body
      };
      const result = this.editingCommunitySubmissionId > 0
        ? await this.withSession((token: string) => this.api.resubmitCommunityPost(this.editingCommunitySubmissionId, input, token))
        : await this.withSession((token: string) => this.api.createCommunityPost(input, token));
      this.editingCommunitySubmissionId = 0;
      this.originalPostBody = null;
      this.originalPostBodyText = '';
      this.newPostVisible = false;
      this.infoMessage = '投稿已提交，当前状态：' + this.submissionStatusLabel(result.status) + '。平台审核后将公开显示。';
      await this.loadContent();
      await this.loadPersonalCenter();
    } catch (error) {
      this.errorMessage = this.messageOf(error, '投稿提交失败，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private async loadCommunityFeed(feed: 'recommended' | 'following'): Promise<void> {
    if (feed === 'following' && this.token.length === 0) {
      this.pendingCommunityFeed = feed;
      this.loginVisible = true;
      this.errorMessage = '登录后可以查看关注成员的动态。';
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    try {
      this.posts = feed === 'following'
        ? await this.withSession((token: string) => this.api.communityPosts('following', token))
        : await this.api.communityPosts('recommended', this.token.length > 0 ? this.token : undefined);
      this.communityFeedType = feed;
    } catch (error) {
      this.errorMessage = this.messageOf(error, '暂时无法加载社区动态。');
    } finally {
      this.loading = false;
    }
  }

  private async toggleAuthorFollow(): Promise<void> {
    const followState = this.selectedAuthorFollowState;
    if (followState === null || followState.isSelf) return;
    if (this.token.length === 0) {
      this.loginVisible = true;
      this.errorMessage = '登录后可以关注社区工程师。';
      return;
    }
    this.loading = true;
    try {
      const memberId = followState.member.id;
      await this.withSession(async (token: string) => {
        if (followState.following) {
          await this.api.unfollowCommunityMember(memberId, token);
        } else {
          await this.api.followCommunityMember(memberId, token);
        }
        this.selectedAuthorFollowState = await this.api.communityMemberFollowState(memberId, token);
      });
      if (this.communityFeedType === 'following' && !this.selectedAuthorFollowState?.following) {
        await this.loadCommunityFeed('following');
      }
      this.infoMessage = this.selectedAuthorFollowState?.following ? '已关注这位工程师。' : '已取消关注。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '关注操作失败，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private async unfollowFromList(memberId: number): Promise<void> {
    if (this.token.length === 0) return;
    this.loading = true;
    try {
      await this.withSession((token: string) => this.api.unfollowCommunityMember(memberId, token));
      this.followingMembers = this.followingMembers.filter((item: CommunityFollowMember) => item.id !== memberId);
      if (this.communityFeedType === 'following') await this.loadCommunityFeed('following');
      this.infoMessage = '已取消关注。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '取消关注失败。');
    } finally {
      this.loading = false;
    }
  }

  private async reloadCommunityPost(postId: number): Promise<void> {
    const token = this.token.length > 0 ? this.token : undefined;
    const post = await this.api.communityPostDetail(postId, token);
    this.selectedPostDetail = post;

    // Drafts and moderation states are visible only to their author. The like,
    // comment and report endpoints intentionally accept published posts only.
    if (post.status !== 'published') {
      this.communityLiked = false;
      this.communityLikeCount = 0;
      this.communityComments = [];
      this.selectedPostBookmarked = false;
      this.selectedAuthorFollowState = null;
      return;
    }

    const results = await Promise.all([
      this.api.communityLikeState(postId, token),
      this.api.communityComments(postId, token)
    ]);
    this.communityLiked = results[0].liked;
    this.communityLikeCount = results[0].likeCount;
    this.communityComments = results[1].items;
    const authorId = post.author?.id;
    if (authorId !== undefined && Number.isSafeInteger(authorId) && authorId > 0) {
      try {
        this.selectedAuthorFollowState = await this.api.communityMemberFollowState(authorId, token);
      } catch (_error) {
        this.selectedAuthorFollowState = null;
      }
    } else {
      this.selectedAuthorFollowState = null;
    }
    if (this.token.length > 0) {
      try {
        const bookmarks = await this.withSession((accessToken: string) =>
          this.api.memberBookmarks(accessToken, 'community-posts', postId)
        );
        this.selectedPostBookmarked = bookmarks.bookmarked;
      } catch (_error) {
        this.selectedPostBookmarked = false;
      }
    } else {
      this.selectedPostBookmarked = false;
    }
  }

  private async openPost(post: CommunityPost): Promise<void> {
    this.selectedPost = post;
    this.selectedPostDetail = null;
    this.communityComments = [];
    this.commentDraft = '';
    this.reportVisible = false;
    this.loading = true;
    this.errorMessage = '';
    try {
      await this.reloadCommunityPost(post.id);
      if (post.status === 'published' && this.token.length > 0) {
        try {
          await this.withSession((token: string) => this.api.recordRecentView('community-posts', post.id, token));
        } catch (_error) {}
      }
    } catch (error) {
      this.errorMessage = this.messageOf(error, '暂时无法加载社区动态。');
    } finally {
      this.loading = false;
    }
  }

  private async toggleCommunityLike(): Promise<void> {
    if (this.selectedPost === null) return;
    if (this.token.length === 0) {
      this.loginVisible = true;
      this.errorMessage = '登录后可以为社区动态点赞。';
      return;
    }
    const postId = this.selectedPost.id;
    this.loading = true;
    try {
      await this.withSession(async (token: string) => {
        if (this.communityLiked) {
          await this.api.unlikeCommunityPost(postId, token);
        } else {
          await this.api.likeCommunityPost(postId, token);
        }
      });
      await this.reloadCommunityPost(postId);
    } catch (error) {
      this.errorMessage = this.messageOf(error, '点赞操作失败，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private async submitCommunityComment(): Promise<void> {
    if (this.selectedPost === null) return;
    if (this.token.length === 0) {
      this.loginVisible = true;
      this.errorMessage = '登录后可以参与评论。';
      return;
    }
    const body = this.commentDraft.trim();
    if (body.length < 2 || body.length > 2000) {
      this.errorMessage = '评论需要填写 2–2000 个字符。';
      return;
    }
    const postId = this.selectedPost.id;
    this.loading = true;
    try {
      const result = await this.withSession((token: string) =>
        this.api.createCommunityComment(postId, body, token)
      );
      this.commentDraft = '';
      await this.reloadCommunityPost(postId);
      this.infoMessage = result.status === 'pending'
        ? '评论已提交，审核通过后将公开显示；你可以先在此查看自己的待审核评论。'
        : '评论已提交。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '评论提交失败，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private openCommunityReport(targetType: 'post' | 'comment', targetId: number): void {
    if (this.token.length === 0) {
      this.loginVisible = true;
      this.errorMessage = '登录后可以提交内容举报。';
      return;
    }
    this.reportTargetType = targetType;
    this.reportTargetId = targetId;
    this.reportReason = 'spam';
    this.reportDescription = '';
    this.reportVisible = true;
  }

  private openPostReport(): void {
    if (this.selectedPost !== null) this.openCommunityReport('post', this.selectedPost.id);
  }

  private openCommentReport(commentId: number): void {
    this.openCommunityReport('comment', commentId);
  }

  private async retractPendingComment(commentId: number): Promise<void> {
    if (this.selectedPost === null || this.token.length === 0) {
      this.loginVisible = true;
      return;
    }
    const postId = this.selectedPost.id;
    this.loading = true;
    try {
      await this.withSession((token: string) =>
        this.api.removePendingCommunityComment(commentId, token)
      );
      await this.reloadCommunityPost(postId);
      this.infoMessage = '待审核评论已撤回。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '撤回失败；只有本人待审核评论可以撤回。');
    } finally {
      this.loading = false;
    }
  }

  private async submitCommunityReport(): Promise<void> {
    if (this.token.length === 0 || this.reportTargetId <= 0) {
      this.reportVisible = false;
      this.loginVisible = true;
      return;
    }
    if (this.reportDescription.trim().length > 1000) {
      this.errorMessage = '举报说明不能超过 1000 个字符。';
      return;
    }
    this.loading = true;
    try {
      const result = await this.withSession((token: string) =>
        this.api.reportCommunityTarget(
          this.reportTargetType,
          this.reportTargetId,
          this.reportReason,
          this.reportDescription,
          token
        )
      );
      this.reportVisible = false;
      this.infoMessage = result.alreadySubmitted
        ? '你已举报过该内容。'
        : '举报已提交，平台审核人员将进行处理。';
    } catch (error) {
      this.errorMessage = this.messageOf(error, '举报提交失败，请稍后重试。');
    } finally {
      this.loading = false;
    }
  }

  private closeCommunityPost(): void {
    this.selectedPost = null;
    this.selectedPostDetail = null;
    this.communityComments = [];
    this.reportVisible = false;
    this.errorMessage = '';
  }

  private async openCourse(course: Course): Promise<void> {
    this.selectedCourse = course;
    this.detail = null;
    this.loading = true;
    try {
      this.detail = await this.api.courseDetail(course.id, this.token);
    } catch (error) {
      if (error instanceof ApiClientError && error.statusCode === 401 && this.token.length > 0) {
        try {
          this.detail = await this.withSession((token: string) => this.api.courseDetail(course.id, token));
        } catch (retryError) { this.errorMessage = this.messageOf(retryError, '加载课程详情失败。'); }
      } else { this.errorMessage = this.messageOf(error, '加载课程详情失败。'); }
    } finally {
      this.loading = false;
      if (this.token.length > 0) {
        try {
          const saved = await this.withSession((token: string) =>
            this.api.memberBookmarks(token, 'courses', course.id)
          );
          this.selectedCourseBookmarked = saved.bookmarked;
          await this.withSession((token: string) => this.api.recordRecentView('courses', course.id, token));
        } catch (_error) {
          this.selectedCourseBookmarked = false;
        }
      } else {
        this.selectedCourseBookmarked = false;
      }
    }
  }

  private async joinCourse(): Promise<void> {
    if (this.selectedCourse === null) return;
    if (this.token.length === 0) { this.loginVisible = true; return; }
    this.loading = true;
    try {
      const id = this.selectedCourse.id;
      await this.withSession((token: string) => this.api.enroll(id, token));
      this.detail = await this.api.courseDetail(id, this.token);
      await this.loadContent();
      this.infoMessage = '已加入免费课程。';
    } catch (error) { this.errorMessage = this.messageOf(error, '加入课程失败。'); }
    finally { this.loading = false; }
  }

  private async openLesson(lesson: CourseLesson): Promise<void> {
    if (this.detail === null) return;
    if (!lesson.isPreview && !this.detail.enrolled) {
      this.loginVisible = true;
      this.errorMessage = '登录并加入免费课程后即可学习完整内容。';
      return;
    }
    this.selectedLesson = lesson;
    this.currentPosition = 0;
    this.savedPosition = 0;
    this.lastSavedPosition = 0;
    this.lessonProgressLoaded = !(lesson.lessonType.toLowerCase() === 'video' && this.detail.enrolled && this.token.length > 0);
    if (lesson.lessonType.toLowerCase() === 'video' && this.detail.enrolled && this.token.length > 0) {
      const courseId = this.detail.course.id;
      try {
        const progress = await this.withSession((token: string) => this.api.lessonProgress(courseId, lesson.id, token));
        this.savedPosition = progress.positionSeconds;
        this.lastSavedPosition = progress.positionSeconds;
      } catch (_error) { this.savedPosition = 0; }
      finally { this.lessonProgressLoaded = true; }
    }
  }

  private async saveCurrentVideoProgress(): Promise<void> {
    if (this.selectedLesson === null || this.detail === null || !this.detail.enrolled ||
      this.selectedLesson.lessonType.toLowerCase() !== 'video' || this.token.length === 0 ||
      this.currentPosition - this.lastSavedPosition < 1) return;
    const lessonId = this.selectedLesson.id;
    const courseId = this.detail.course.id;
    const position = this.currentPosition;
    try {
      await this.withSession((token: string) => this.api.saveVideoProgress(courseId, lessonId, position, token));
      this.lastSavedPosition = position;
    } catch (_error) {}
  }

  private async onVideoUpdate(seconds: number): Promise<void> {
    this.currentPosition = Math.max(0, seconds);
    if (this.currentPosition - this.lastSavedPosition >= 15) await this.saveCurrentVideoProgress();
  }

  private async finishLesson(): Promise<void> {
    if (this.selectedLesson === null || this.detail === null) return;
    if (this.token.length === 0) { this.loginVisible = true; return; }
    if (!this.detail.enrolled) {
      this.infoMessage = '试看内容不写入会员学习记录。加入课程后可同步进度。';
      this.selectedLesson = null;
      return;
    }
    this.loading = true;
    try {
      await this.saveCurrentVideoProgress();
      const lessonId = this.selectedLesson.id;
      const courseId = this.detail.course.id;
      await this.withSession((token: string) => this.api.completeLesson(courseId, lessonId, token));
      this.selectedLesson = null;
      await this.loadContent();
      this.infoMessage = '本节课程已完成，进度已同步。';
    } catch (error) { this.errorMessage = this.messageOf(error, '同步学习进度失败。'); }
    finally { this.loading = false; }
  }

  private openExternal(url: string): void {
    if (!url.startsWith('https://')) { this.errorMessage = '仅允许打开 HTTPS 外部课程链接。'; return; }
    const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
    context.startAbility({ action: 'ohos.want.action.viewData', uri: url })
      .catch((_error: Object) => this.errorMessage = '暂时无法打开外部课程链接。');
  }

  @Builder
  private EmptyState(title: string, subtitle: string) {
    Column({ space: 7 }) {
      Text(title).fontSize(15).fontWeight(FontWeight.Bold).fontColor(WHITE);
      Text(subtitle).fontSize(12).fontColor(MUTED).textAlign(TextAlign.Center);
    }.width('100%').padding(24).backgroundColor(PANEL).borderRadius(16);
  }

  @Builder
  private Header() {
    Row() {
      Column({ space: 2 }) {
        Text('FDEhub').fontSize(23).fontWeight(FontWeight.Bold).fontColor(GOLD);
        Text('前端部署工程师中心').fontSize(10).fontColor(MUTED);
      }
      Blank();
      Button('刷新').height(34).backgroundColor(ALT).fontColor(GOLD).onClick(() => this.loadContent());
    }.width('100%').padding({ left: 20, right: 20, top: 18, bottom: 12 });
  }

  @Builder
  private PostCard(post: CommunityPost) {
    Column({ space: 8 }) {
      Row() {
        Text(post.topic ?? '工程实践').fontSize(10).fontColor(GOLD);
        Blank();
        Text(post.author?.displayName ?? 'FDEhub 会员').fontSize(11).fontColor(MUTED);
      }
      Text(post.title).fontSize(16).fontWeight(FontWeight.Bold).fontColor(WHITE);
      Text(post.summary ?? '查看社区动态，了解更多工程实践。').fontSize(13).fontColor(MUTED).maxLines(3);
      Text('查看详情 ›').fontSize(11).fontColor(GOLD).width('100%').textAlign(TextAlign.End);
    }.width('100%').padding(16).backgroundColor(PANEL).borderRadius(16)
      .onClick(() => this.openPost(post));
  }

  @Builder
  private HomePage() {
    Scroll() {
      Column({ space: 18 }) {
        Column({ space: 10 }) {
          Text('ENGINEER YOUR FUTURE').fontSize(10).fontWeight(FontWeight.Bold).letterSpacing(2).fontColor(GOLD);
          Text('让部署交付\\n成为工程能力。').fontSize(29).fontWeight(FontWeight.Bold).fontColor(WHITE);
          Text('学习 FDE 方法论，连接工程师社区，沉淀可复用的交付经验。')
            .fontSize(13).lineHeight(21).fontColor(MUTED);
          Row() {
            Text('课程全部免费').fontSize(12).fontColor(GOLD);
            Blank();
            Text('统一账号 · 多端同步').fontSize(12).fontColor(MUTED);
          }
        }.width('100%').padding(20).backgroundColor('#201D18').borderRadius(22)
          .border({ width: 1, color: '#5A4930' });
        Row() {
          Text('精选课程').fontSize(19).fontWeight(FontWeight.Bold).fontColor(WHITE);
          Blank();
          Text('查看全部').fontSize(12).fontColor(GOLD).onClick(() => this.tab = 2);
        }.width('100%');
        if (this.courses.length === 0) {
          this.EmptyState('暂时没有公开课程', '课程发布后会在这里展示。');
        } else {
          ForEach(this.courses.slice(0, 4), (course: Course) => {
            CourseCard({ course: course, onSelect: (item: Course) => this.openCourse(item) });
          }, (course: Course) => course.id.toString());
        }
        Row() {
          Text('社区动态').fontSize(19).fontWeight(FontWeight.Bold).fontColor(WHITE);
          Blank();
          Text('进入社区').fontSize(12).fontColor(GOLD).onClick(() => this.tab = 1);
        }.width('100%');
        ForEach(this.posts.slice(0, 3), (post: CommunityPost) => this.PostCard(post),
          (post: CommunityPost) => post.id.toString());
      }.padding({ left: 20, right: 20, bottom: 20 });
    }.layoutWeight(1).scrollBar(BarState.Off);
  }

  @Builder
  private CommunityPage() {
    Scroll() {
      Column({ space: 14 }) {
        Row() {
          Column({ space: 4 }) {
            Text('工程师社区').fontSize(23).fontWeight(FontWeight.Bold).fontColor(WHITE);
            Text('分享工程实践、经验与技术讨论。').fontSize(12).fontColor(MUTED);
          }.layoutWeight(1);
          Button('发布投稿').height(38).backgroundColor(GOLD).fontColor('#17130C')
            .onClick(() => this.openNewCommunityPost());
        }.width('100%');
        Row({ space: 8 }) {
          Button('推荐动态').layoutWeight(1).height(36)
            .backgroundColor(this.communityFeedType === 'recommended' ? '#3A3020' : ALT)
            .fontColor(this.communityFeedType === 'recommended' ? GOLD : MUTED)
            .onClick(() => this.loadCommunityFeed('recommended'));
          Button('关注动态').layoutWeight(1).height(36)
            .backgroundColor(this.communityFeedType === 'following' ? '#3A3020' : ALT)
            .fontColor(this.communityFeedType === 'following' ? GOLD : MUTED)
            .onClick(() => this.loadCommunityFeed('following'));
        }.width('100%');
        if (this.posts.length === 0) {
          this.EmptyState(
            this.communityFeedType === 'following' ? '关注的人还没有发布动态' : '还没有公开动态',
            this.communityFeedType === 'following' ? '关注更多 FDE 工程师，发现他们的实践分享。' : '欢迎成为第一位分享工程经验的成员。'
          );
        }
        else ForEach(this.posts, (post: CommunityPost) => this.PostCard(post),
          (post: CommunityPost) => post.id.toString());
      }.padding({ left: 20, right: 20, bottom: 20 });
    }.layoutWeight(1).scrollBar(BarState.Off);
  }

  @Builder
  private CoursesPage() {
    Scroll() {
      Column({ space: 14 }) {
        Text('课程中心').fontSize(23).fontWeight(FontWeight.Bold).fontColor(WHITE);
        Row({ space: 8 }) {
          Button('发现课程').layoutWeight(1).backgroundColor(this.courseMode === 0 ? GOLD : ALT)
            .fontColor(this.courseMode === 0 ? '#17130C' : MUTED).onClick(() => this.courseMode = 0);
          Button('我的课程').layoutWeight(1).backgroundColor(this.courseMode === 1 ? GOLD : ALT)
            .fontColor(this.courseMode === 1 ? '#17130C' : MUTED).onClick(() => {
              if (this.token.length === 0) this.loginVisible = true;
              else { this.courseMode = 1; this.loadContent(); }
            });
        }
        if (this.courseMode === 0) {
          ForEach(this.courses, (course: Course) => {
            CourseCard({ course: course, onSelect: (item: Course) => this.openCourse(item) });
          }, (course: Course) => course.id.toString());
        } else if (this.myCourses.length === 0) {
          this.EmptyState('还没有加入课程', 'V1.0 所有课程免费，加入后即可同步学习进度。');
        } else {
          ForEach(this.myCourses, (item: MyCourse) => {
            Column({ space: 8 }) {
              Text(item.course.title).fontSize(16).fontWeight(FontWeight.Bold).fontColor(WHITE);
              Row() {
                Text(item.completedLessons.toString() + ' / ' + item.totalLessons.toString() + ' 节已完成')
                  .fontSize(12).fontColor(MUTED);
                Blank();
                Text(item.progressPercent.toString() + '%').fontSize(13).fontWeight(FontWeight.Bold).fontColor(GOLD);
              }
              Progress({ value: item.progressPercent, total: 100, type: ProgressType.Linear }).color(GOLD).backgroundColor(ALT);
              Button('继续学习').width('100%').backgroundColor(ALT).fontColor(GOLD)
                .onClick(() => this.openCourse(item.course));
            }.width('100%').padding(16).backgroundColor(PANEL).borderRadius(16);
          }, (item: MyCourse) => item.enrollmentId.toString());
        }
      }.padding({ left: 20, right: 20, bottom: 20 });
    }.layoutWeight(1).scrollBar(BarState.Off);
  }

  @Builder
  private ProfileFocusOption(label: string, value: string) {
    Button(label)
      .height(34)
      .backgroundColor(this.profileFocusAreas.includes(value) ? '#3A3020' : ALT)
      .fontColor(this.profileFocusAreas.includes(value) ? GOLD : MUTED)
      .onClick(() => this.toggleProfileFocus(value));
  }

  @Builder
  private PersonalContentCard(item: MemberContentRecord, kind: string) {
    Column({ space: 6 }) {
      Row() {
        Text(item.targetType === 'courses' ? '课程' : (item.targetType === 'community-posts' ? '社区' : '内容'))
          .fontSize(10).fontColor(GOLD);
        Blank();
        Text(kind).fontSize(10).fontColor(MUTED);
      }.width('100%');
      Text(item.title).fontSize(14).fontWeight(FontWeight.Medium).fontColor(WHITE).maxLines(2);
      Text(item.summary ?? '').fontSize(11).fontColor(MUTED).maxLines(2);
      Button('打开').height(32).width('100%').backgroundColor(ALT).fontColor(GOLD)
        .onClick(() => this.openMemberContent(item));
    }.width('100%').padding(12).backgroundColor(PANEL).borderRadius(14);
  }

  private submissionStatusLabel(status: string): string {
    if (status === 'published') return '已发布';
    if (status === 'in_review') return '审核中';
    if (status === 'revision_requested') return '需要修改';
    if (status === 'rejected') return '未通过';
    if (status === 'draft') return '草稿';
    return status;
  }

  @Builder
  private ProfilePage() {
    Scroll() {
      Column({ space: 16 }) {
        Text('我的 FDEhub').fontSize(23).fontWeight(FontWeight.Bold).fontColor(WHITE);
        Column({ space: 8 }) {
          Text(this.displayName).fontSize(19).fontWeight(FontWeight.Bold).fontColor(WHITE);
          Text(this.token.length > 0 ? '已登录 · 学习记录多端同步' : '访客模式 · 可浏览公开课程与社区')
            .fontSize(12).fontColor(MUTED);
          if (this.memberProfile?.email !== undefined) {
            Text(this.memberProfile.email).fontSize(11).fontColor(MUTED);
          }
        }.width('100%').padding(18).backgroundColor(PANEL).borderRadius(18);

        Row() {
          Column({ space: 4 }) {
            Text(this.myCourses.length.toString()).fontSize(24).fontWeight(FontWeight.Bold).fontColor(GOLD);
            Text('已加入课程').fontSize(11).fontColor(MUTED);
          }.layoutWeight(1);
          Column({ space: 4 }) {
            Text(this.myCourses.reduce((sum: number, item: MyCourse) => sum + item.completedLessons, 0).toString())
              .fontSize(24).fontWeight(FontWeight.Bold).fontColor(GOLD);
            Text('完成课时').fontSize(11).fontColor(MUTED);
          }.layoutWeight(1);
        }.width('100%').padding(18).backgroundColor(PANEL).borderRadius(18);

        if (this.token.length === 0) {
          Button('邮箱登录').width('100%').height(48).backgroundColor(GOLD).fontColor('#17130C')
            .onClick(() => this.loginVisible = true);
        } else {
          Row() {
            Text('个人资料').fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE);
            Blank();
            Button(this.editingProfile ? '取消编辑' : '编辑资料')
              .height(34).backgroundColor(ALT).fontColor(GOLD)
              .onClick(() => {
                if (this.editingProfile) {
                  this.editingProfile = false;
                } else {
                  this.profileDisplayName = this.memberProfile?.displayName ?? '';
                  this.profileJobTitle = this.memberProfile?.jobTitle ?? '';
                  this.profileBio = this.memberProfile?.bio ?? '';
                  this.profileFocusAreas = this.memberProfile?.focusAreas ?? [];
                  this.editingProfile = true;
                }
              });
          }.width('100%');

          if (this.editingProfile) {
            Column({ space: 10 }) {
              TextInput({ placeholder: '显示名称（2–80 字）', text: this.profileDisplayName })
                .height(44).backgroundColor(ALT).onChange((value: string) => this.profileDisplayName = value);
              TextInput({ placeholder: '职位（最多 120 字）', text: this.profileJobTitle })
                .height(44).backgroundColor(ALT).onChange((value: string) => this.profileJobTitle = value);
              TextArea({ placeholder: '个人简介（最多 600 字）', text: this.profileBio })
                .height(92).backgroundColor(ALT).onChange((value: string) => this.profileBio = value);
              Text('关注方向（最多选择 5 项）').fontSize(12).fontColor(MUTED);
              Row({ space: 6 }) {
                this.ProfileFocusOption('智能体', 'agent');
                this.ProfileFocusOption('系统集成', 'integration');
                this.ProfileFocusOption('RAG', 'rag');
              }.width('100%');
              Row({ space: 6 }) {
                this.ProfileFocusOption('生产部署', 'production');
                this.ProfileFocusOption('职业发展', 'career');
              }.width('100%');
              Button(this.loading ? '保存中…' : '保存资料').width('100%').height(44)
                .backgroundColor(GOLD).fontColor('#17130C').enabled(!this.loading)
                .onClick(() => this.saveMemberProfile());
            }.width('100%').padding(14).backgroundColor(PANEL).borderRadius(16);
          } else if (this.memberProfile !== null) {
            Column({ space: 6 }) {
              Text(this.memberProfile.jobTitle ?? '尚未填写职位').fontSize(13).fontColor(MUTED);
              Text(this.memberProfile.bio ?? '添加个人简介，让社区成员更了解你。')
                .fontSize(12).lineHeight(20).fontColor(MUTED);
              Text('关注方向：' + ((this.memberProfile.focusAreas ?? []).join('、') || '尚未选择'))
                .fontSize(11).fontColor(MUTED);
            }.width('100%').padding(14).backgroundColor(PANEL).borderRadius(16);
          }

          Row() {
            Text('我关注的工程师').fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE);
            Blank();
            Text(this.followingMembers.length.toString() + ' 人').fontSize(11).fontColor(MUTED);
          }.width('100%');
          if (this.followingMembers.length === 0) {
            this.EmptyState('还没有关注工程师', '在社区动态中关注作者后，会在这里集中管理。');
          } else {
            ForEach(this.followingMembers.slice(0, 30), (member: CommunityFollowMember) => {
              Row() {
                Column({ space: 4 }) {
                  Text(member.displayName).fontSize(13).fontWeight(FontWeight.Bold).fontColor(WHITE);
                  Text(member.jobTitle ?? 'FDE 工程师').fontSize(11).fontColor(MUTED);
                }.layoutWeight(1);
                Button('取消关注').height(32).backgroundColor(ALT).fontColor(MUTED)
                  .onClick(() => this.unfollowFromList(member.id));
              }.width('100%').padding(12).backgroundColor(PANEL).borderRadius(12);
            }, (member: CommunityFollowMember) => member.id.toString());
          }

          Row() {
            Text('我的收藏').fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE);
            Blank();
            Text(this.savedBookmarks.length.toString() + ' 条').fontSize(11).fontColor(MUTED);
          }.width('100%');
          if (this.savedBookmarks.length === 0) {
            this.EmptyState('还没有收藏', '在课程或社区动态中收藏内容后，会显示在这里。');
          } else {
            ForEach(this.savedBookmarks.slice(0, 20), (item: MemberContentRecord) => {
              this.PersonalContentCard(item, '已收藏');
            }, (item: MemberContentRecord) => item.id.toString());
          }

          Row() {
            Text('最近浏览').fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE);
            Blank();
            Button('清除').height(30).backgroundColor(ALT).fontColor(MUTED)
              .onClick(() => this.clearRecentHistory());
          }.width('100%');
          if (this.recentViews.length === 0) {
            this.EmptyState('暂无浏览记录', '你打开的课程和社区动态会同步到这里。');
          } else {
            ForEach(this.recentViews.slice(0, 15), (item: MemberContentRecord) => {
              this.PersonalContentCard(item, '最近浏览');
            }, (item: MemberContentRecord) => item.id.toString());
          }

          Row() {
            Text('我的社区投稿').fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE);
            Blank();
            Text(this.myCommunitySubmissions.length.toString() + ' 篇').fontSize(11).fontColor(MUTED);
          }.width('100%');
          if (this.myCommunitySubmissions.length === 0) {
            this.EmptyState('还没有社区投稿', '你的投稿与审核状态会在这里显示。');
          } else {
            ForEach(this.myCommunitySubmissions, (item: MemberCommunitySubmission) => {
              Column({ space: 7 }) {
                Text(item.title).fontSize(14).fontWeight(FontWeight.Bold).fontColor(WHITE);
                Row() {
                  Text(item.topic).fontSize(11).fontColor(MUTED);
                  Blank();
                  Text(this.submissionStatusLabel(item.status)).fontSize(11).fontColor(GOLD);
                }.width('100%');
                if (item.moderationNote !== undefined && item.moderationNote !== null && item.moderationNote.length > 0) {
                  Text('审核意见：' + item.moderationNote).fontSize(11).lineHeight(18).fontColor(MUTED);
                }
                if (item.status === 'draft' || item.status === 'revision_requested') {
                  Button('编辑并提交审核').height(36).width('100%').backgroundColor(GOLD).fontColor('#17130C')
                    .onClick(() => this.openEditCommunitySubmission(item));
                } else {
                  Button('查看投稿状态').height(32).width('100%').backgroundColor(ALT).fontColor(GOLD)
                    .onClick(() => this.openPost({
                      id: item.id,
                      title: item.title,
                      summary: item.summary,
                      status: item.status
                    }));
                }
              }.width('100%').padding(14).backgroundColor(PANEL).borderRadius(14);
            }, (item: MemberCommunitySubmission) => item.id.toString());
          }

          Button('退出登录').width('100%').height(48).backgroundColor(ALT).fontColor(WHITE)
            .onClick(() => this.signOut());
        }
      }.padding({ left: 20, right: 20, bottom: 20 });
    }.layoutWeight(1).scrollBar(BarState.Off);
  }

  @Builder
  private CourseDetailPage() {
    Column() {
      Row() {
        Button('返回').backgroundColor(ALT).fontColor(GOLD)
          .onClick(() => { this.selectedCourse = null; this.detail = null; });
        Blank();
        Text('课程详情').fontSize(14).fontColor(MUTED);
      }.width('100%').padding(16);
      if (this.detail === null) {
        Column({ space: 10 }) {
          LoadingProgress().color(GOLD);
          Text('正在加载课程详情…').fontSize(12).fontColor(MUTED);
        }.layoutWeight(1).justifyContent(FlexAlign.Center);
      } else {
        Scroll() {
          Column({ space: 14 }) {
            Text(this.detail.course.title).fontSize(25).fontWeight(FontWeight.Bold).fontColor(WHITE);
            Text(this.detail.course.summary ?? 'FDEhub 工程实践课程').fontSize(13).lineHeight(21).fontColor(MUTED);
            Row() {
              Text(this.detail.course.instructorName ?? 'FDEhub 讲师').fontSize(12).fontColor(MUTED);
              Blank();
              Text('免费课程').fontSize(12).fontColor(GOLD);
            }.width('100%');
            Button(this.selectedCourseBookmarked ? '已收藏课程 · 点击取消' : '收藏课程')
              .width('100%').height(38).backgroundColor(ALT).fontColor(GOLD)
              .onClick(() => this.toggleBookmark('courses', this.detail?.course.id ?? 0, this.selectedCourseBookmarked));
            if (!this.detail.enrolled) {
              Button('加入免费课程').width('100%').height(46).backgroundColor(GOLD).fontColor('#17130C')
                .onClick(() => this.joinCourse());
            } else {
              Text('已加入课程 · 学习进度自动同步').fontSize(12).fontColor(GOLD);
            }
            Text('课程目录').fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE).width('100%');
            ForEach(this.detail.lessons, (lesson: CourseLesson) => {
              Row({ space: 10 }) {
                Column({ space: 5 }) {
                  Text(lesson.title).fontSize(14).fontWeight(FontWeight.Medium).fontColor(WHITE);
                  Text(lesson.lessonType.toLowerCase() === 'video' ? '视频课程' :
                    (lesson.lessonType.toLowerCase() === 'article' ? '图文课程' : '外部课程'))
                    .fontSize(11).fontColor(MUTED);
                }.layoutWeight(1);
                if (lesson.isPreview) Text('试看').fontSize(10).fontColor(GOLD);
                Text('›').fontSize(22).fontColor(GOLD);
              }.width('100%').padding(14).backgroundColor(PANEL).borderRadius(12)
                .onClick(() => this.openLesson(lesson));
            }, (lesson: CourseLesson) => lesson.id.toString());
          }.padding({ left: 20, right: 20, bottom: 24 });
        }.layoutWeight(1).scrollBar(BarState.Off);
      }
    }.width('100%').height('100%').backgroundColor(BG);
  }

  @Builder
  private CommunityPostDetailPage() {
    Column({ space: 10 }) {
      Row() {
        Button('返回社区').backgroundColor(ALT).fontColor(GOLD)
          .onClick(() => this.closeCommunityPost());
        Blank();
        Text('动态详情').fontSize(14).fontColor(MUTED);
      }.width('100%').padding({ left: 16, right: 16, top: 16 });

      if (this.selectedPostDetail === null) {
        Column({ space: 10 }) {
          LoadingProgress().color(GOLD);
          Text('正在加载动态…').fontSize(12).fontColor(MUTED);
        }.layoutWeight(1).justifyContent(FlexAlign.Center);
      } else {
        Scroll() {
          Column({ space: 14 }) {
            Row() {
              Text(this.selectedPostDetail.topic ?? '工程实践').fontSize(11).fontColor(GOLD);
              Blank();
              Text(this.selectedPostDetail.author?.displayName ?? 'FDEhub 会员')
                .fontSize(11).fontColor(MUTED);
            }.width('100%');
            Text(this.selectedPostDetail.title).fontSize(23).fontWeight(FontWeight.Bold)
              .fontColor(WHITE).width('100%');
            Text(this.selectedPostDetail.summary ?? '')
              .fontSize(14).lineHeight(22).fontColor(MUTED).width('100%');
            Divider().color('#30333A');
            Text(articlePlainText(this.selectedPostDetail.body ?? null))
              .fontSize(15).lineHeight(25).fontColor(WHITE).width('100%');

            if (this.selectedPostDetail.status === 'published') {
              Row({ space: 8 }) {
                Button((this.communityLiked ? '已点赞 · ' : '点赞 · ') + this.communityLikeCount.toString())
                  .layoutWeight(1).backgroundColor(this.communityLiked ? '#3A3020' : ALT)
                  .fontColor(GOLD).onClick(() => this.toggleCommunityLike());
                Button(this.selectedPostBookmarked ? '已收藏' : '收藏')
                  .layoutWeight(1).backgroundColor(ALT).fontColor(GOLD)
                  .onClick(() => this.toggleBookmark('community-posts', this.selectedPostDetail?.id ?? 0, this.selectedPostBookmarked));
                Button('举报')
                  .layoutWeight(1).backgroundColor(ALT).fontColor(MUTED)
                  .onClick(() => this.openPostReport());
              }.width('100%');
              if (this.selectedAuthorFollowState !== null && !this.selectedAuthorFollowState.isSelf) {
                Row() {
                  Column({ space: 4 }) {
                    Text(this.selectedAuthorFollowState.member.displayName)
                      .fontSize(13).fontWeight(FontWeight.Bold).fontColor(WHITE);
                    Text(this.selectedAuthorFollowState.followerCount.toString() + ' 位关注者')
                      .fontSize(10).fontColor(MUTED);
                  }.layoutWeight(1);
                  Button(this.selectedAuthorFollowState.following ? '已关注 · 取消' : '关注作者')
                    .height(36)
                    .backgroundColor(this.selectedAuthorFollowState.following ? ALT : '#3A3020')
                    .fontColor(GOLD)
                    .onClick(() => this.toggleAuthorFollow());
                }.width('100%').padding(12).backgroundColor(PANEL).borderRadius(12);
              }

              Text('评论').fontSize(18).fontWeight(FontWeight.Bold).fontColor(WHITE).width('100%');
              TextInput({ placeholder: '写下你的评论（2–2000 字）', text: this.commentDraft })
                .height(48).backgroundColor(ALT)
                .onChange((value: string) => this.commentDraft = value);
              Button(this.loading ? '正在提交…' : '发表评论')
                .width('100%').height(42).backgroundColor(GOLD).fontColor('#17130C')
                .enabled(!this.loading).onClick(() => this.submitCommunityComment());

              if (this.communityComments.length === 0) {
                this.EmptyState('还没有评论', '成为第一个参与讨论的工程师。');
              } else {
                ForEach(this.communityComments, (comment: CommunityComment) => {
                  Column({ space: 7 }) {
                    Row() {
                      Text(comment.member?.displayName ?? 'FDEhub 会员')
                        .fontSize(12).fontWeight(FontWeight.Bold).fontColor(WHITE);
                      Blank();
                      if (comment.status === 'pending') {
                        Text('待审核').fontSize(10).fontColor(GOLD);
                      }
                    }.width('100%');
                    Text(comment.body).fontSize(13).lineHeight(21).fontColor(MUTED).width('100%');
                    Row() {
                      if (comment.status === 'pending') {
                        Button('撤回待审核评论')
                          .height(30).backgroundColor(ALT).fontColor(GOLD)
                          .onClick(() => this.retractPendingComment(comment.id));
                      } else {
                        Button('举报此评论')
                          .height(30).backgroundColor(ALT).fontColor(MUTED)
                          .onClick(() => this.openCommentReport(comment.id));
                      }
                    }.width('100%').justifyContent(FlexAlign.End);
                  }.width('100%').padding(14).backgroundColor(PANEL).borderRadius(12);
                }, (comment: CommunityComment) => comment.id.toString());
              }
            } else {
              Text('这条投稿尚未公开，只有作者本人可以查看审核状态。')
                .fontSize(12).fontColor(GOLD).width('100%');
            }
          }.padding({ left: 20, right: 20, bottom: 24 });
        }.layoutWeight(1).scrollBar(BarState.Off);
      }
    }.width('100%').height('100%').backgroundColor(BG);
  }

  @Builder
  private NewCommunityPostOverlay() {
    Stack({ alignContent: Alignment.Center }) {
      Column().width('100%').height('100%').backgroundColor('#CC000000')
        .onClick(() => this.newPostVisible = false);
      Scroll() {
        Column({ space: 12 }) {
          Text(this.editingCommunitySubmissionId > 0 ? '编辑社区投稿' : '发布社区投稿')
            .fontSize(20).fontWeight(FontWeight.Bold).fontColor(WHITE);
          Text(this.editingCommunitySubmissionId > 0
            ? '修改内容提交后将重新进入平台审核；审核中的内容不可编辑。'
            : '可以先保存为仅自己可见的草稿，也可以直接提交平台审核。')
            .fontSize(12).lineHeight(18).fontColor(MUTED);
          Row({ space: 6 }) {
            Button('实践分享').layoutWeight(1).height(34)
              .backgroundColor(this.newPostType === 'practice' ? '#3A3020' : ALT)
              .fontColor(this.newPostType === 'practice' ? GOLD : MUTED)
              .onClick(() => this.newPostType = 'practice');
            Button('技术讨论').layoutWeight(1).height(34)
              .backgroundColor(this.newPostType === 'discussion' ? '#3A3020' : ALT)
              .fontColor(this.newPostType === 'discussion' ? GOLD : MUTED)
              .onClick(() => this.newPostType = 'discussion');
          }.width('100%');
          Row({ space: 6 }) {
            Button('案例复盘').layoutWeight(1).height(34)
              .backgroundColor(this.newPostType === 'case' ? '#3A3020' : ALT)
              .fontColor(this.newPostType === 'case' ? GOLD : MUTED)
              .onClick(() => this.newPostType = 'case');
            Button('资源分享').layoutWeight(1).height(34)
              .backgroundColor(this.newPostType === 'resource' ? '#3A3020' : ALT)
              .fontColor(this.newPostType === 'resource' ? GOLD : MUTED)
              .onClick(() => this.newPostType = 'resource');
          }.width('100%');
          TextInput({ placeholder: '标题（8–120 字）', text: this.newPostTitle })
            .height(44).backgroundColor(ALT).onChange((value: string) => this.newPostTitle = value);
          TextInput({ placeholder: '所属话题（2–80 字）', text: this.newPostTopic })
            .height(44).backgroundColor(ALT).onChange((value: string) => this.newPostTopic = value);
          TextArea({ placeholder: '摘要（20–500 字）', text: this.newPostSummary })
            .height(76).backgroundColor(ALT).onChange((value: string) => this.newPostSummary = value);
          ForEach(this.newPostBlocks, (block: CommunityDraftBlock, index: number) => {
            Column({ space: 6 }) {
              Row() {
                Text('内容块 ' + (index + 1).toString()).fontSize(11).fontColor(MUTED);
                Blank();
                if (this.newPostBlocks.length > 1) {
                  Button('删除').height(28).backgroundColor(ALT).fontColor(MUTED)
                    .onClick(() => this.newPostBlocks = this.newPostBlocks.filter((item: CommunityDraftBlock) => item.id !== block.id));
                }
              }.width('100%');
              Row({ space: 4 }) {
                ForEach([
                  { value: 'paragraph', label: '段落' }, { value: 'heading', label: '标题' },
                  { value: 'quote', label: '引用' }, { value: 'list', label: '列表' },
                  { value: 'code', label: '代码' }
                ], (item: { value: string; label: string }) => {
                  Button(item.label).height(30)
                    .backgroundColor(block.type === item.value ? '#3A3020' : ALT)
                    .fontColor(block.type === item.value ? GOLD : MUTED)
                    .onClick(() => this.newPostBlocks = this.newPostBlocks.map((current: CommunityDraftBlock) =>
                      current.id === block.id ? { id: current.id, type: item.value as CommunityDraftBlockType, text: current.text } : current));
                });
              }.width('100%');
              TextArea({ placeholder: '输入此内容块', text: block.text })
                .height(120).backgroundColor(ALT)
                .onChange((value: string) => this.newPostBlocks = this.newPostBlocks.map((current: CommunityDraftBlock) =>
                  current.id === block.id ? { id: current.id, type: current.type, text: value } : current));
            }.width('100%').padding(10).backgroundColor('#1C1D22').borderRadius(12);
          }, (block: CommunityDraftBlock) => block.id.toString());
          Button('＋ 添加内容块').width('100%').height(38).backgroundColor(ALT).fontColor(GOLD)
            .enabled(this.newPostBlocks.length < 30)
            .onClick(() => {
              this.newPostBlocks = this.newPostBlocks.concat([{ id: this.nextPostBlockId, type: 'paragraph', text: '' }]);
              this.nextPostBlockId += 1;
            });
          Text('支持一篇投稿包含多个段落、标题、引用、列表和代码块；图片/附件上传仍保持关闭。')
            .fontSize(10).lineHeight(16).fontColor(MUTED);
          if (this.editingCommunitySubmissionId === 0) {
            Button(this.loading ? '正在保存…' : '保存为草稿')
              .width('100%').height(42).backgroundColor(ALT).fontColor(GOLD)
              .enabled(!this.loading).onClick(() => this.saveCommunityDraft());
          }
          Button(this.loading ? '正在提交…' : (this.editingCommunitySubmissionId > 0 ? '重新提交审核' : '直接提交审核'))
            .width('100%').height(46).backgroundColor(GOLD).fontColor('#17130C')
            .enabled(!this.loading).onClick(() => this.submitNewCommunityPost());
          Button('暂不发布').width('100%').backgroundColor(ALT).fontColor(MUTED)
            .onClick(() => this.newPostVisible = false);
        }.width('100%').padding(20);
      }.width('90%').height('86%').backgroundColor(PANEL).borderRadius(20)
        .border({ width: 1, color: '#4A4131' });
    }.width('100%').height('100%');
  }

  @Builder
  private ReportReasonButton(label: string, value: string) {
    Button(label)
      .layoutWeight(1)
      .height(36)
      .backgroundColor(this.reportReason === value ? '#3A3020' : ALT)
      .fontColor(this.reportReason === value ? GOLD : MUTED)
      .onClick(() => this.reportReason = value);
  }

  @Builder
  private ReportOverlay() {
    Stack({ alignContent: Alignment.Center }) {
      Column().width('100%').height('100%').backgroundColor('#CC000000')
        .onClick(() => this.reportVisible = false);
      Column({ space: 12 }) {
        Text(this.reportTargetType === 'post' ? '举报社区动态' : '举报评论')
          .fontSize(20).fontWeight(FontWeight.Bold).fontColor(WHITE);
        Text('请选择举报原因').fontSize(12).fontColor(MUTED);
        Row({ space: 6 }) {
          this.ReportReasonButton('垃圾信息', 'spam');
          this.ReportReasonButton('骚扰攻击', 'harassment');
        }.width('100%');
        Row({ space: 6 }) {
          this.ReportReasonButton('隐私泄露', 'privacy');
          this.ReportReasonButton('版权问题', 'copyright');
        }.width('100%');
        Row({ space: 6 }) {
          this.ReportReasonButton('错误信息', 'misinformation');
          this.ReportReasonButton('其他', 'other');
        }.width('100%');
        TextArea({ placeholder: '举报说明（可选，最多 1000 字）', text: this.reportDescription })
          .height(96).backgroundColor(ALT)
          .onChange((value: string) => this.reportDescription = value);
        Button(this.loading ? '正在提交…' : '提交举报')
          .width('100%').height(44).backgroundColor(GOLD).fontColor('#17130C')
          .enabled(!this.loading).onClick(() => this.submitCommunityReport());
        Button('取消').width('100%').backgroundColor(ALT).fontColor(MUTED)
          .onClick(() => this.reportVisible = false);
      }.width('88%').padding(20).backgroundColor(PANEL).borderRadius(20)
        .border({ width: 1, color: '#4A4131' });
    }.width('100%').height('100%');
  }

  @Builder
  private LessonPage() {
    Column({ space: 12 }) {
      Row() {
        Button('返回目录').backgroundColor(ALT).fontColor(GOLD).onClick(() => {
          this.saveCurrentVideoProgress();
          this.selectedLesson = null;
        });
        Blank();
        Text('课程学习').fontSize(14).fontColor(MUTED);
      }.width('100%').padding({ left: 16, right: 16, top: 16 });
      if (this.selectedLesson !== null) {
        Scroll() {
          Column({ space: 14 }) {
            Text(this.selectedLesson.title).fontSize(21).fontWeight(FontWeight.Bold).fontColor(WHITE).width('100%');
            if (this.selectedLesson.lessonType.toLowerCase() === 'video') {
              if (!this.lessonProgressLoaded) {
                LoadingProgress().color(GOLD);
                Text('正在读取上次学习进度…').fontSize(12).fontColor(MUTED);
              } else if (this.selectedLesson.videoAsset?.url !== undefined) {
                Video({ src: this.selectedLesson.videoAsset.url, controller: this.videoController })
                  .width('100%').height(230).controls(true).autoPlay(false)
                  .onPrepared(() => {
                    // Huawei's Video guidance requires seeking after preparation completes.
                    if (this.savedPosition > 0) this.videoController.setCurrentTime(this.savedPosition);
                  })
                  .onUpdate((event) => this.onVideoUpdate(event.time))
                  .onFinish(() => this.finishLesson());
                Text('播放进度每 15 秒自动保存，退出时也会尝试同步。').fontSize(11).fontColor(MUTED);
              } else {
                this.EmptyState('视频暂不可播放', '该课程尚未配置可用的视频资源。');
              }
            } else if (this.selectedLesson.lessonType.toLowerCase() === 'article') {
              Text(articlePlainText(this.selectedLesson.articleBody ?? null))
                .fontSize(14).lineHeight(24).fontColor(WHITE).width('100%');
            } else {
              Text(this.selectedLesson.summary ?? '本节通过外部课程链接学习。').fontSize(14).fontColor(MUTED);
              if (this.selectedLesson.externalUrl !== undefined) {
                Button('打开外部课程').width('100%').backgroundColor(ALT).fontColor(GOLD)
                  .onClick(() => this.openExternal(this.selectedLesson?.externalUrl ?? ''));
              }
            }
            if (this.selectedLesson.summary !== undefined) {
              Text(this.selectedLesson.summary).fontSize(13).lineHeight(20).fontColor(MUTED);
            }
            if (this.detail?.enrolled === true) {
              Button('标记本节已完成').width('100%').height(46).backgroundColor(GOLD).fontColor('#17130C')
                .onClick(() => this.finishLesson());
            } else if (this.selectedLesson.isPreview) {
              Text('试看内容 · 加入免费课程后可同步学习记录').fontSize(12).fontColor(GOLD).width('100%');
            }
          }.padding({ left: 18, right: 18, bottom: 24 });
        }.layoutWeight(1).scrollBar(BarState.Off);
      }
    }.width('100%').height('100%').backgroundColor(BG);
  }

  @Builder
  private LoginOverlay() {
    Stack({ alignContent: Alignment.Center }) {
      Column().width('100%').height('100%').backgroundColor('#CC000000')
        .onClick(() => { this.loginVisible = false; this.pendingCommunityFeed = null; });
      Scroll() {
        Column({ space: 12 }) {
          Text(
            this.authMode === 'register' ? '创建 FDEhub 账号' :
            (this.authMode === 'verify' ? '验证邮箱地址' :
            (this.authMode === 'forgot' ? '找回登录密码' :
            (this.authMode === 'reset' ? '重置登录密码' : '欢迎回到 FDEhub')))
          ).fontSize(21).fontWeight(FontWeight.Bold).fontColor(WHITE);
          Text(
            this.authMode === 'register' ? '注册后需要验证邮箱，验证通过后才能登录。' :
            (this.authMode === 'verify' ? '请打开验证邮件，将邮件链接中的令牌复制到下方。' :
            (this.authMode === 'forgot' ? '输入注册邮箱，我们会在符合条件时发送密码重置邮件。' :
            (this.authMode === 'reset' ? '请从密码重置邮件中复制令牌，并设置至少 12 位的新密码。' :
            '使用现有 FDEhub 邮箱账号登录，多端共用学习记录。')))
          ).fontSize(12).lineHeight(18).fontColor(MUTED);

          if (this.authMode === 'login') {
            TextInput({ placeholder: '邮箱地址', text: this.email }).type(InputType.Email).height(48)
              .backgroundColor(ALT).onChange((value: string) => this.email = value);
            TextInput({ placeholder: '登录密码', text: this.password }).type(InputType.Password).height(48)
              .backgroundColor(ALT).onChange((value: string) => this.password = value);
            Button(this.loading ? '正在登录…' : '邮箱登录').width('100%').height(46)
              .backgroundColor(GOLD).fontColor('#17130C').enabled(!this.loading).onClick(() => this.submitLogin());
            Row({ space: 10 }) {
              Text('创建账号').fontSize(12).fontColor(GOLD)
                .onClick(() => { this.authMode = 'register'; this.errorMessage = ''; this.infoMessage = ''; });
              Blank();
              Text('验证邮箱').fontSize(12).fontColor(GOLD)
                .onClick(() => { this.authMode = 'verify'; this.errorMessage = ''; this.infoMessage = ''; });
              Blank();
              Text('忘记密码？').fontSize(12).fontColor(GOLD)
                .onClick(() => { this.authMode = 'forgot'; this.errorMessage = ''; this.infoMessage = ''; });
            }.width('100%');
          } else if (this.authMode === 'register') {
            TextInput({ placeholder: '显示名称（2–80 字）', text: this.displayNameInput })
              .height(44).backgroundColor(ALT).onChange((value: string) => this.displayNameInput = value);
            TextInput({ placeholder: '邮箱地址', text: this.email }).type(InputType.Email).height(44)
              .backgroundColor(ALT).onChange((value: string) => this.email = value);
            TextInput({ placeholder: '设置密码（12–128 位）', text: this.password }).type(InputType.Password).height(44)
              .backgroundColor(ALT).onChange((value: string) => this.password = value);
            TextInput({ placeholder: '再次输入密码', text: this.passwordConfirm }).type(InputType.Password).height(44)
              .backgroundColor(ALT).onChange((value: string) => this.passwordConfirm = value);
            Row({ space: 8 }) {
              Text(this.acceptedTerms ? '☑' : '□').fontSize(18).fontColor(GOLD);
              Text('我已阅读并同意服务条款与隐私政策').fontSize(11).fontColor(MUTED);
            }.width('100%').onClick(() => this.acceptedTerms = !this.acceptedTerms);
            Text('正式上线前需配置可阅读的官方协议正文与链接。')
              .fontSize(10).lineHeight(16).fontColor(MUTED);
            Button(this.loading ? '正在提交…' : '注册并发送验证邮件').width('100%').height(46)
              .backgroundColor(GOLD).fontColor('#17130C')
              .enabled(!this.loading && this.acceptedTerms)
              .onClick(() => this.submitRegistration());
          } else if (this.authMode === 'verify') {
            TextInput({ placeholder: '邮箱地址', text: this.email }).type(InputType.Email).height(44)
              .backgroundColor(ALT).onChange((value: string) => this.email = value);
            TextInput({ placeholder: '粘贴邮箱验证令牌', text: this.authToken }).height(48)
              .backgroundColor(ALT).onChange((value: string) => this.authToken = value);
            Button(this.loading ? '正在验证…' : '验证邮箱').width('100%').height(44)
              .backgroundColor(GOLD).fontColor('#17130C').enabled(!this.loading)
              .onClick(() => this.submitEmailVerification());
          } else if (this.authMode === 'forgot') {
            TextInput({ placeholder: '注册邮箱地址', text: this.email }).type(InputType.Email).height(48)
              .backgroundColor(ALT).onChange((value: string) => this.email = value);
            Button(this.loading ? '正在发送…' : '发送密码重置邮件').width('100%').height(44)
              .backgroundColor(GOLD).fontColor('#17130C').enabled(!this.loading)
              .onClick(() => this.requestPasswordReset());
          } else {
            TextInput({ placeholder: '粘贴密码重置令牌', text: this.authToken }).height(48)
              .backgroundColor(ALT).onChange((value: string) => this.authToken = value);
            TextInput({ placeholder: '新密码（12–128 位）', text: this.password }).type(InputType.Password).height(44)
              .backgroundColor(ALT).onChange((value: string) => this.password = value);
            TextInput({ placeholder: '再次输入新密码', text: this.passwordConfirm }).type(InputType.Password).height(44)
              .backgroundColor(ALT).onChange((value: string) => this.passwordConfirm = value);
            Button(this.loading ? '正在重置…' : '重置密码').width('100%').height(44)
              .backgroundColor(GOLD).fontColor('#17130C').enabled(!this.loading)
              .onClick(() => this.submitPasswordReset());
          }

          if (this.infoMessage.length > 0) {
            Text(this.infoMessage).fontSize(11).lineHeight(17).fontColor(GOLD).width('100%');
          }
          if (this.errorMessage.length > 0) {
            Text(this.errorMessage).fontSize(11).lineHeight(17).fontColor('#FF8A80').width('100%');
          }
          if (this.authMode !== 'login') {
            Button('返回登录').width('100%').height(36).backgroundColor(ALT).fontColor(MUTED)
              .onClick(() => { this.authMode = 'login'; this.errorMessage = ''; });
          }
          Button('暂不登录').width('100%').backgroundColor(ALT).fontColor(MUTED)
            .onClick(() => { this.loginVisible = false; this.pendingCommunityFeed = null; });
        }.width('100%').padding(20);
      }.width('90%').height('88%').backgroundColor(PANEL).borderRadius(20)
        .border({ width: 1, color: '#4A4131' });
    }.width('100%').height('100%');
  }

  @Builder
  private NavItem(label: string, symbol: string, index: number) {
    Column({ space: 4 }) {
      Text(symbol).fontSize(19).fontColor(this.tab === index ? GOLD : MUTED);
      Text(label).fontSize(11).fontColor(this.tab === index ? GOLD : MUTED);
    }.layoutWeight(1).height('100%').justifyContent(FlexAlign.Center)
      .onClick(() => {
        this.tab = index;
        this.errorMessage = '';
        this.infoMessage = '';
        if (index === 3 && this.token.length > 0) this.loadPersonalCenter();
      });
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      if (this.selectedLesson !== null) {
        this.LessonPage();
      } else if (this.selectedPost !== null) {
        this.CommunityPostDetailPage();
      } else if (this.selectedCourse !== null) {
        this.CourseDetailPage();
      } else {
        Column() {
          this.Header();
          if (this.errorMessage.length > 0) Text(this.errorMessage).fontSize(12).fontColor('#FF8A80')
            .padding({ left: 20, right: 20, bottom: 8 }).width('100%');
          if (this.infoMessage.length > 0) Text(this.infoMessage).fontSize(12).fontColor(GOLD)
            .padding({ left: 20, right: 20, bottom: 8 }).width('100%');
          if (this.tab === 0) this.HomePage();
          else if (this.tab === 1) this.CommunityPage();
          else if (this.tab === 2) this.CoursesPage();
          else this.ProfilePage();
          Row() {
            this.NavItem('首页', '⌂', 0);
            this.NavItem('社区', '◎', 1);
            this.NavItem('课程', '▤', 2);
            this.NavItem('我的', '○', 3);
          }.height(62).width('100%').backgroundColor('#111318')
            .border({ width: { top: 1 }, color: '#282B32' });
        }.width('100%').height('100%').backgroundColor(BG);
      }
      if (this.loginVisible) this.LoginOverlay();
      if (this.reportVisible) this.ReportOverlay();
      if (this.newPostVisible) this.NewCommunityPostOverlay();
    }.width('100%').height('100%').backgroundColor(BG);
  }
}
