# FDEhub Android

Native Android client scaffold using Kotlin and Jetpack Compose. It shares the /api/v1 service with Web and iOS.

## Build

Requirements: JDK 17, Android Gradle Plugin 9.5.0, Kotlin 2.4.10, Gradle 9.8.2, and Android SDK Platform 36.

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

The scaffold includes email/password sign-in, encrypted token storage, a shared API client, and Home, Community, Courses, and My navigation areas. Profile editing, lesson playback/progress, author follow, comments, reporting, bookmarks, offline support, and store release setup remain subsequent implementation items.
