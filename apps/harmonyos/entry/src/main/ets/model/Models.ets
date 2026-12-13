export interface AuthPayload {
  accessToken: string;
  tokenType: string;
  expiresAt?: string;
  user: { displayName?: string; jobTitle?: string };
}
export interface Course {
  id: number;
  title: string;
  summary?: string;
  instructorName?: string;
  level?: string;
  durationMinutes?: number;
  isFree?: boolean;
}
export interface CourseLesson {
  id: number;
  sectionId?: number;
  title: string;
  summary?: string;
  lessonType: string;
  durationSeconds?: number;
  isPreview: boolean;
  videoAsset?: { url?: string } | null;
  articleBody?: Object | string | null;
  externalUrl?: string;
}
export interface CourseDetail {
  course: Course;
  enrolled: boolean;
  sections: Object[];
  lessons: CourseLesson[];
}
export interface MyCourse {
  enrollmentId: number;
  status: string;
  enrolledAt: string;
  course: Course;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
}
export interface LessonProgress {
  positionSeconds: number;
  durationSeconds: number;
  progressPercent: number;
  completedAt?: string;
  lastViewedAt?: string;
  courseCompleted?: boolean;
}
export interface CommunityPost {
  id: number;
  slug?: string;
  postType?: string;
  title: string;
  summary?: string;
  topic?: string;
  status?: string;
  publishedAt?: string | null;
  author?: { id?: number; displayName?: string; jobTitle?: string };
}

export interface CommunityPostDetail extends CommunityPost {
  body?: Object | string | null;
  createdAt?: string;
  updatedAt?: string;
}
export interface CommunityLikeState {
  postId: number;
  liked: boolean;
  likeCount: number;
}
export interface CommunityComment {
  id: number;
  body: string;
  createdAt: string;
  status?: string;
  member?: { id?: number; displayName?: string; jobTitle?: string };
}
export interface CommunityCommentsPayload {
  items: CommunityComment[];
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
}
export interface CommunityCommentCreateResult {
  id: number;
  status: string;
  createdAt: string;
  message?: string;
}
export interface CommunityReportResult {
  id: number | string;
  submitted: boolean;
  alreadySubmitted: boolean;
}

export type MemberContentType =
  'content' | 'playbooks' | 'cases' | 'resources' | 'community-posts' | 'courses';

export interface MemberProfile {
  id: number;
  email: string;
  displayName?: string;
  jobTitle?: string;
  bio?: string;
  focusAreas?: string[];
  createdAt?: string;
}

export interface MemberProfileUpdate {
  displayName?: string;
  jobTitle?: string;
  bio?: string;
  focusAreas?: string[];
}

export interface MemberContentRecord {
  id: number;
  targetType: MemberContentType;
  targetId: string;
  title: string;
  summary?: string;
  slug?: string;
  savedAt?: string;
  viewedAt?: string;
  href?: string;
}

export interface MemberBookmarksPayload {
  items: MemberContentRecord[];
  total: number;
  bookmarked: boolean;
}

export interface MemberRecentViewsPayload {
  items: MemberContentRecord[];
  total: number;
}

export interface MemberCommunitySubmission {
  id: number;
  slug?: string;
  postType: string;
  title: string;
  topic: string;
  summary: string;
  status: string;
  moderationNote?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface MemberCommunitySubmissionsPayload {
  items: MemberCommunitySubmission[];
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface EditableCommunityPost {
  id: number;
  postType: 'practice' | 'discussion' | 'case' | 'resource';
  title: string;
  topic: string;
  summary: string;
  body: Object;
  bodyText: string;
  status: 'draft' | 'revision_requested';
  moderationNote?: string | null;
}

export interface CreateCommunityPostInput {
  postType: 'practice' | 'discussion' | 'case' | 'resource';
  title: string;
  topic: string;
  summary: string;
  body: Object;
}

export interface CreateCommunityPostResult {
  id: number;
  slug: string;
  status: string;
  message?: string;
}

export interface CommunityMemberSummary {
  id: number;
  displayName: string;
  jobTitle?: string | null;
  bio?: string | null;
}

export interface CommunityFollowState {
  member: CommunityMemberSummary;
  followerCount: number;
  followingCount: number;
  following: boolean;
  isSelf: boolean;
}

export interface CommunityFollowMember extends CommunityMemberSummary {
  followedAt: string;
}

export interface CommunityFollowListPayload {
  type: 'following' | 'followers';
  items: CommunityFollowMember[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CommunityFollowMutationResult {
  following: boolean;
  alreadyFollowing?: boolean;
  deleted?: boolean;
  followerCount: number;
  followingCount: number;
}

export interface MemberRegistrationInput {
  email: string;
  password: string;
  displayName: string;
  jobTitle?: string;
  acceptedTerms: true;
  website?: string;
}

export interface AuthAcceptedResult {
  accepted: boolean;
  message?: string;
}

export interface EmailVerificationResult {
  verified: boolean;
}
