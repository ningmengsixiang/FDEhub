# FDEhub Android

Native Android client scaffold using Kotlin and Jetpack Compose. It shares the /api/v1 service with Web and iOS.

## Build

Requirements: JDK 17, Android Gradle Plugin 9.5.0, Compose compiler plugin 2.4.10 (AGP built-in Kotlin), Gradle 9.8.2, and Android SDK Platform 37.2.

    gradle :app:assembleDebug

The Android Emulator uses http://10.0.2.2:3000 in Debug. For another environment:

    gradle -PfdehubApiBaseUrl=https://your-api-origin.example :app:assembleDebug

Release builds require the HTTPS API origin to be set explicitly:

    gradle -PfdehubApiBaseUrl=https://your-production-api-origin :app:assembleRelease

## Security

- Member access tokens are encrypted with an AES/GCM key held by Android Keystore.
- Requests use Authorization: JWT access token and do not rely on Web cookies.
- Cleartext traffic is enabled only in the Debug manifest; release requests require HTTPS.
- No Payload, database, SMTP, Redis, or object-storage credentials are embedded in the app.

## Current scope

The app opens in guest mode so visitors can browse the public course catalogue, course details, chapter/lesson lists, preview lessons, and public community feed without signing in. Joining a free course prompts for member login. Enrolled members can open My Courses, play HTTPS video lessons with the system VideoView, resume from the last saved position, automatically save playback progress, and mark article/external lessons complete. Learning records are read from the shared server API, so they are common to Web and iOS. Registration/email verification/password reset, profile editing, post interactions, bookmarks, offline support, accessibility QA, and store release setup remain subsequent implementation items.
