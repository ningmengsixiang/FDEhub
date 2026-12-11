import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { buildConfig } from 'payload'
import { zh } from '@payloadcms/translations/languages/zh'
import { getPayloadTrustedOrigins } from './src/server/payload-origins'

import { Users } from './src/collections/Users'
import { Members } from './src/collections/Members'
import { Content } from './src/collections/Content'
import { Playbooks } from './src/collections/Playbooks'
import { Cases } from './src/collections/Cases'
import { Resources } from './src/collections/Resources'
import { Categories } from './src/collections/Categories'
import { Tags } from './src/collections/Tags'
import { Media } from './src/collections/Media'
import { Inquiries } from './src/collections/Inquiries'
import { InquiryNotes } from './src/collections/InquiryNotes'
import { CommunityPosts } from './src/collections/CommunityPosts'
import { Subscribers } from './src/collections/Subscribers'
import { AuditLogs } from './src/collections/AuditLogs'
import { Courses } from './src/collections/Courses'
import { CourseSections } from './src/collections/CourseSections'
import { Lessons } from './src/collections/Lessons'
import { CourseEnrollments } from './src/collections/CourseEnrollments'
import { LessonProgress } from './src/collections/LessonProgress'
import { MemberBookmarks } from './src/collections/MemberBookmarks'
import { MemberRecentViews } from './src/collections/MemberRecentViews'
import { CommunityPostLikes } from './src/collections/CommunityPostLikes'
import { CommunityComments } from './src/collections/CommunityComments'
import { CommunityReports } from './src/collections/CommunityReports'
import { MemberFollows } from './src/collections/MemberFollows'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isProduction = process.env.NODE_ENV === 'production'
const payloadSecret = process.env.PAYLOAD_SECRET
if (isProduction && (!payloadSecret || payloadSecret.length < 32)) {
  throw new Error('PAYLOAD_SECRET must be set to at least 32 characters in production.')
}

const serverURL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const trustedOrigins = getPayloadTrustedOrigins(serverURL, process.env.PAYLOAD_CSRF_ORIGINS)

const smtpHost = process.env.SMTP_HOST
const s3Bucket = process.env.S3_BUCKET
const s3Endpoint = process.env.S3_ENDPOINT

export default buildConfig({
  secret: payloadSecret || 'local-development-only-secret-change-before-deploy-00000000',
  serverURL,
  cors: trustedOrigins,
  csrf: trustedOrigins,
  i18n: {
    fallbackLanguage: 'zh',
    supportedLanguages: { zh },
  },
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname, 'src'),
      importMapFile: path.resolve(dirname, 'src/app/(payload)/admin/importMap.js'),
    },
  },
  editor: lexicalEditor(),
  db: postgresAdapter({
    migrationDir: path.resolve(dirname, 'src/migrations'),
    pool: {
      connectionString:
        process.env.DATABASE_URL ||
        'postgres://fdehub:fdehub_dev_password@localhost:5432/fdehub',
    },
  }),
  email: smtpHost
    ? nodemailerAdapter({
        defaultFromAddress: process.env.EMAIL_FROM_ADDRESS || 'noreply@example.com',
        defaultFromName: process.env.EMAIL_FROM_NAME || 'FDEhub',
        transportOptions: {
          host: smtpHost,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          ...(process.env.SMTP_USER && process.env.SMTP_PASS
            ? {
                auth: {
                  user: process.env.SMTP_USER,
                  pass: process.env.SMTP_PASS,
                },
              }
            : {}),
        },
      })
    : undefined,
  collections: [
    Users,
    Members,
    Content,
    Playbooks,
    Cases,
    Resources,
    Categories,
    Tags,
    Media,
    Inquiries,
    InquiryNotes,
    CommunityPosts,
    Subscribers,
    AuditLogs,
    Courses,
    CourseSections,
    Lessons,
    CourseEnrollments,
    LessonProgress,
    MemberBookmarks,
    MemberRecentViews,
    CommunityPostLikes,
    CommunityComments,
    CommunityReports,
    MemberFollows,
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'src/payload-types.ts'),
  },
  plugins: [
    ...(s3Bucket && s3Endpoint
      ? [
          s3Storage({
            collections: {
              media: {
                prefix: 'media',
                signedDownloads: true,
              },
            },
            bucket: s3Bucket,
            config: {
              region: process.env.S3_REGION || 'auto',
              endpoint: s3Endpoint,
              forcePathStyle: true,
              credentials:
                process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
                  ? {
                      accessKeyId: process.env.S3_ACCESS_KEY_ID,
                      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
                    }
                  : undefined,
            },
          }),
        ]
      : []),
  ],
})
