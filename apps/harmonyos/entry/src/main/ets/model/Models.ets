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
