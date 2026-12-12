import { http } from '@kit.NetworkKit';
import { FDEHUB_API_BASE_URL } from '../config/ApiConfig';
import { AuthPayload, CommunityPost, CommunityPostDetail, CommunityLikeState, CommunityCommentsPayload, CommunityCommentCreateResult, CommunityReportResult, Course, CourseDetail, LessonProgress, MyCourse, MemberProfile, MemberProfileUpdate, MemberContentType, MemberBookmarksPayload, MemberRecentViewsPayload, MemberCommunitySubmissionsPayload, CreateCommunityPostInput, CreateCommunityPostResult, CommunityFollowState, CommunityFollowListPayload, CommunityFollowMutationResult, MemberRegistrationInput, AuthAcceptedResult, EmailVerificationResult } from '../model/Models';

interface ApiEnvelope<T> { data: T; }
interface ApiErrorEnvelope { error?: { code?: string; message?: string }; }

export class ApiClientError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export class ApiClient {
  private baseUrl: string = FDEHUB_API_BASE_URL.replace(/\/+$/, '');

  private ensureBaseUrl(): void {
    if (!this.baseUrl.startsWith('https://') || this.baseUrl.includes('replace-with-')) {
      throw new Error('请先在 ApiConfig.ets 中配置 FDEhub 正式 HTTPS API 地址。');
    }
  }

  async login(email: string, password: string): Promise<AuthPayload> {
    return this.send<AuthPayload>('/api/v1/auth/login', http.RequestMethod.POST, { email: email, password: password });
  }
  async registerMember(input: { email: string; password: string; displayName: string; acceptedTerms: true }): Promise<{ accepted: boolean; message: string }> {
    return this.send<{ accepted: boolean; message: string }>('/api/v1/members/register', http.RequestMethod.POST, input as Object);
  }
  async requestPasswordReset(email: string): Promise<{ accepted: boolean; message: string }> {
    return this.send<{ accepted: boolean; message: string }>('/api/v1/auth/forgot-password', http.RequestMethod.POST, { email: email });
  }
  async verifyMemberEmail(token: string): Promise<{ verified: boolean }> {
    return this.send<{ verified: boolean }>('/api/v1/auth/verify-email', http.RequestMethod.POST, { token: token });
  }
  async resetMemberPassword(token: string, password: string): Promise<{ accepted: boolean; message: string; user?: Object }> {
    return this.send<{ accepted: boolean; message: string; user?: Object }>('/api/v1/auth/reset-password', http.RequestMethod.POST, { token: token, password: password });
  }
  async registerMember(input: MemberRegistrationInput): Promise<AuthAcceptedResult> {
    return this.send<AuthAcceptedResult>(
      '/api/v1/members/register',
      http.RequestMethod.POST,
      input as Object
    );
  }
  async verifyMemberEmail(token: string): Promise<EmailVerificationResult> {
    return this.send<EmailVerificationResult>(
      '/api/v1/auth/verify-email',
      http.RequestMethod.POST,
      { token: token }
    );
  }
  async requestPasswordReset(email: string): Promise<AuthAcceptedResult> {
    return this.send<AuthAcceptedResult>(
      '/api/v1/auth/forgot-password',
      http.RequestMethod.POST,
      { email: email }
    );
  }
  async resetMemberPassword(token: string, password: string): Promise<AuthAcceptedResult> {
    return this.send<AuthAcceptedResult>(
      '/api/v1/auth/reset-password',
      http.RequestMethod.POST,
      { token: token, password: password }
    );
  }
  async refresh(token: string): Promise<AuthPayload> {
    return this.send<AuthPayload>('/api/v1/auth/refresh', http.RequestMethod.POST, {}, token);
  }
  async logout(token: string): Promise<void> {
    await this.send<Object>('/api/v1/auth/logout', http.RequestMethod.POST, {}, token);
  }
  async courses(): Promise<Course[]> {
    const result = await this.send<{ items: Course[] }>('/api/v1/courses', http.RequestMethod.GET);
    return result.items;
  }
  async courseDetail(id: number, token: string): Promise<CourseDetail> {
    return this.send<CourseDetail>('/api/v1/courses/' + id.toString(), http.RequestMethod.GET, undefined, token);
  }
  async enroll(id: number, token: string): Promise<Object> {
    return this.send<Object>('/api/v1/courses/' + id.toString() + '/enroll', http.RequestMethod.POST, {}, token);
  }
  async myCourses(token: string): Promise<MyCourse[]> {
    const result = await this.send<{ items: MyCourse[] }>('/api/v1/me/courses', http.RequestMethod.GET, undefined, token);
    return result.items;
  }
  async lessonProgress(courseId: number, lessonId: number, token: string): Promise<LessonProgress> {
    return this.send<LessonProgress>('/api/v1/courses/' + courseId.toString() + '/lessons/' +
      lessonId.toString() + '/progress', http.RequestMethod.GET, undefined, token);
  }
  async saveVideoProgress(courseId: number, lessonId: number, seconds: number, token: string): Promise<LessonProgress> {
    return this.send<LessonProgress>('/api/v1/courses/' + courseId.toString() + '/lessons/' +
      lessonId.toString() + '/progress', http.RequestMethod.PUT, { positionSeconds: Math.max(0, seconds) }, token);
  }
  async completeLesson(courseId: number, lessonId: number, token: string): Promise<LessonProgress> {
    return this.send<LessonProgress>('/api/v1/courses/' + courseId.toString() + '/lessons/' +
      lessonId.toString() + '/complete', http.RequestMethod.POST, {}, token);
  }
  async communityPosts(
    feed: 'recommended' | 'following' = 'recommended',
    token?: string
  ): Promise<CommunityPost[]> {
    const result = await this.send<{ items: CommunityPost[] }>(
      '/api/v1/community/posts?feed=' + feed + '&page=1&pageSize=12',
      http.RequestMethod.GET,
      undefined,
      token
    );
    return result.items;
  }
  async communityMemberFollowState(memberId: number, token?: string): Promise<CommunityFollowState> {
    return this.send<CommunityFollowState>(
      '/api/v1/community/members/' + memberId.toString() + '/follow',
      http.RequestMethod.GET,
      undefined,
      token
    );
  }
  async followCommunityMember(memberId: number, token: string): Promise<CommunityFollowMutationResult> {
    return this.send<CommunityFollowMutationResult>(
      '/api/v1/community/members/' + memberId.toString() + '/follow',
      http.RequestMethod.POST,
      {},
      token
    );
  }
  async unfollowCommunityMember(memberId: number, token: string): Promise<CommunityFollowMutationResult> {
    return this.send<CommunityFollowMutationResult>(
      '/api/v1/community/members/' + memberId.toString() + '/follow',
      http.RequestMethod.DELETE,
      undefined,
      token
    );
  }
  async myFollows(token: string, type: 'following' | 'followers' = 'following'): Promise<CommunityFollowListPayload> {
    return this.send<CommunityFollowListPayload>(
      '/api/v1/me/follows?type=' + type + '&limit=100',
      http.RequestMethod.GET,
      undefined,
      token
    );
  }


  async communityPostDetail(postId: number, token?: string): Promise<CommunityPostDetail> {
    return this.send<CommunityPostDetail>('/api/v1/community/posts/' + postId.toString(), http.RequestMethod.GET, undefined, token);
  }
  async communityLikeState(postId: number, token?: string): Promise<CommunityLikeState> {
    return this.send<CommunityLikeState>('/api/v1/community/posts/' + postId.toString() + '/like', http.RequestMethod.GET, undefined, token);
  }
  async likeCommunityPost(postId: number, token: string): Promise<{ liked: boolean; likeCount: number }> {
    return this.send<{ liked: boolean; likeCount: number }>(
      '/api/v1/community/posts/' + postId.toString() + '/like', http.RequestMethod.POST, {}, token);
  }
  async unlikeCommunityPost(postId: number, token: string): Promise<{ liked: boolean; likeCount: number }> {
    return this.send<{ liked: boolean; likeCount: number }>(
      '/api/v1/community/posts/' + postId.toString() + '/like', http.RequestMethod.DELETE, undefined, token);
  }
  async communityComments(postId: number, token?: string): Promise<CommunityCommentsPayload> {
    return this.send<CommunityCommentsPayload>(
      '/api/v1/community/posts/' + postId.toString() + '/comments', http.RequestMethod.GET, undefined, token);
  }
  async createCommunityComment(postId: number, body: string, token: string): Promise<CommunityCommentCreateResult> {
    return this.send<CommunityCommentCreateResult>(
      '/api/v1/community/posts/' + postId.toString() + '/comments',
      http.RequestMethod.POST, { body: body }, token);
  }
  async removePendingCommunityComment(commentId: number, token: string): Promise<{ deleted: boolean }> {
    return this.send<{ deleted: boolean }>(
      '/api/v1/community/comments/' + commentId.toString(),
      http.RequestMethod.DELETE,
      undefined,
      token
    );
  }
  async reportCommunityTarget(
    targetType: 'post' | 'comment',
    targetId: number,
    reason: string,
    description: string,
    token: string
  ): Promise<CommunityReportResult> {
    return this.send<CommunityReportResult>(
      '/api/v1/community/reports',
      http.RequestMethod.POST,
      {
        targetType: targetType,
        targetId: targetId.toString(),
        reason: reason,
        ...(description.trim().length > 0 ? { description: description.trim() } : {})
      },
      token
    );
  }
  async reportCommunityPost(
    postId: number,
    reason: string,
    description: string,
    token: string
  ): Promise<CommunityReportResult> {
    return this.reportCommunityTarget('post', postId, reason, description, token);
  }

  async memberProfile(token: string): Promise<MemberProfile> {
    return this.send<MemberProfile>('/api/v1/members/me', http.RequestMethod.GET, undefined, token);
  }
  async updateMemberProfile(profile: MemberProfileUpdate, token: string): Promise<MemberProfile> {
    return this.send<MemberProfile>('/api/v1/members/me', http.RequestMethod.PATCH, profile as Object, token);
  }
  async memberBookmarks(token: string, targetType?: MemberContentType, targetId?: number): Promise<MemberBookmarksPayload> {
    let path = '/api/v1/me/bookmarks';
    if (targetType !== undefined && targetId !== undefined) {
      path += '?targetType=' + targetType + '&targetId=' + targetId.toString();
    }
    return this.send<MemberBookmarksPayload>(path, http.RequestMethod.GET, undefined, token);
  }
  async addBookmark(targetType: MemberContentType, targetId: number, token: string): Promise<{ id: number; saved: boolean; alreadySaved: boolean }> {
    return this.send<{ id: number; saved: boolean; alreadySaved: boolean }>(
      '/api/v1/me/bookmarks',
      http.RequestMethod.POST,
      { targetType: targetType, targetId: targetId.toString() },
      token
    );
  }
  async removeBookmark(targetType: MemberContentType, targetId: number, token: string): Promise<{ deleted: boolean }> {
    return this.send<{ deleted: boolean }>(
      '/api/v1/me/bookmarks',
      http.RequestMethod.DELETE,
      { targetType: targetType, targetId: targetId.toString() },
      token
    );
  }
  async memberRecentViews(token: string): Promise<MemberRecentViewsPayload> {
    return this.send<MemberRecentViewsPayload>('/api/v1/me/recent-views', http.RequestMethod.GET, undefined, token);
  }
  async recordRecentView(targetType: MemberContentType, targetId: number, token: string): Promise<{ recorded: boolean; viewedAt: string }> {
    return this.send<{ recorded: boolean; viewedAt: string }>(
      '/api/v1/me/recent-views',
      http.RequestMethod.POST,
      { targetType: targetType, targetId: targetId.toString() },
      token
    );
  }
  async clearRecentViews(token: string): Promise<{ deleted: number }> {
    return this.send<{ deleted: number }>('/api/v1/me/recent-views', http.RequestMethod.DELETE, undefined, token);
  }
  async myCommunityPosts(token: string): Promise<MemberCommunitySubmissionsPayload> {
    return this.send<MemberCommunitySubmissionsPayload>(
      '/api/v1/me/community-posts',
      http.RequestMethod.GET,
      undefined,
      token
    );
  }
  async createCommunityPost(input: CreateCommunityPostInput, token: string): Promise<CreateCommunityPostResult> {
    return this.send<CreateCommunityPostResult>(
      '/api/v1/community/posts',
      http.RequestMethod.POST,
      input as Object,
      token
    );
  }

  private async send<T>(path: string, method: http.RequestMethod, body?: Object, token?: string): Promise<T> {
    this.ensureBaseUrl();
    const client = http.createHttp();
    const headers: Record<string, string> = { 'Accept': 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token !== undefined && token.length > 0) headers['Authorization'] = 'JWT ' + token;
    const options: http.HttpRequestOptions = {
      method: method, header: headers, connectTimeout: 10000, readTimeout: 20000
    };
    if (body !== undefined) options.extraData = JSON.stringify(body);
    try {
      const response = await client.request(this.baseUrl + path, options);
      const raw = response.result.toString();
      if (response.responseCode < 200 || response.responseCode >= 300) {
        if (response.responseCode === 401) throw new ApiClientError(401, '登录状态已失效。');
        let message = '请求失败（HTTP ' + response.responseCode.toString() + '）。';
        try {
          const payload = JSON.parse(raw) as ApiErrorEnvelope;
          if (payload.error?.message !== undefined) message = payload.error.message;
        } catch (_error) {}
        throw new ApiClientError(response.responseCode, message);
      }
      return (JSON.parse(raw) as ApiEnvelope<T>).data;
    } finally {
      client.destroy();
    }
  }
}
