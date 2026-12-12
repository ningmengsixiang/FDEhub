# FDEhub iOS

Native iOS client scaffold using SwiftUI. This app consumes the same /api/v1 backend as Web and Android.

## Open and build

1. Install Xcode and XcodeGen.
2. From apps/ios, run xcodegen generate.
3. Open FDEhub.xcodeproj in Xcode.
4. Set FDEHUB_API_BASE_URL in the scheme's Run environment to the deployed HTTPS API origin. For the iOS Simulator in Debug, the default is http://localhost:3000.

Build from the command line:

    xcodegen generate
    xcodebuild -project FDEhub.xcodeproj -scheme FDEhub -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build

## Security

- Set FDEHUB_API_BASE_URL in the Xcode scheme Run environment; the app reads this value before the Info.plist fallback.
- Access tokens are stored in Keychain with WhenUnlockedThisDeviceOnly.
- When a member API responds 401, the client tries the server's refresh endpoint once; if refresh fails, it clears the local token and returns to sign-in.
- Native requests use Authorization: JWT access token and do not rely on Web cookies.
- Release builds require an HTTPS API origin. The localhost fallback is Debug-only.
- No database, Payload CMS, SMTP, Redis, or S3 credentials are embedded in the app.

## Current scope

The app opens in guest mode so visitors can browse the public course catalogue, course details, chapter/lesson lists, preview lessons, and public community feed without signing in. Joining a free course prompts for member login. Enrolled members can open My Courses, play HTTPS video lessons with AVPlayer, resume from the last saved position, automatically save playback progress, and mark article/external lessons complete. Learning records are read from the shared server API, so they are common to Web and Android. Registration/email verification/password reset and community recommended/following feeds, post detail, like/unlike, comment submission, pending-comment withdrawal, reporting and author follow are implemented. The My tab now shows enrolled-course count, completed lessons, per-course progress and sign-out. Native member center now supports profile read/edit (display name, job title, bio, focus areas), bookmarks with removal, recent views with clear, followed-member list with unfollow, course/community bookmark actions and automatic recent-view tracking. Offline support, accessibility QA and store release setup remain subsequent implementation items.
