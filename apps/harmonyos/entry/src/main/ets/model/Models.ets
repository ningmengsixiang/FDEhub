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
  title: string;
  summary?: string;
  topic?: string;
  author?: { displayName?: string; jobTitle?: string };
}
