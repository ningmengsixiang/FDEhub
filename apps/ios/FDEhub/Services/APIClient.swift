import Foundation

enum APIClientError: LocalizedError {
    case invalidBaseURL
    case invalidResponse
    case unauthorized
    case server(String)

    var errorDescription: String? {
        switch self {
        case .invalidBaseURL:
            return "尚未配置 FDEhub API 地址。请设置 FDEHUB_API_BASE_URL。"
        case .invalidResponse:
            return "服务器返回了无法识别的响应。"
        case .unauthorized:
            return "登录状态已失效，请重新登录。"
        case .server(let message):
            return message
        }
    }
}

final class APIClient {
    private var baseURL: URL? {
        let environmentValue = ProcessInfo.processInfo.environment["FDEHUB_API_BASE_URL"]
        let infoValue = Bundle.main.object(forInfoDictionaryKey: "FDEHUB_API_BASE_URL") as? String
        let configured = environmentValue ?? infoValue
        if let configured, !configured.isEmpty, !configured.contains("$("), let url = URL(string: configured) {
            return url
        }
        #if DEBUG
        return URL(string: "http://localhost:3000")
        #else
        return nil
        #endif
    }

    func login(email: String, password: String) async throws -> AuthPayload {
        try await send(
            path: "/api/v1/auth/login",
            method: "POST",
            body: LoginRequest(email: email, password: password),
            token: nil
        )
    }

    func register(email: String, password: String, displayName: String) async throws -> AccountActionPayload {
        try await send(path: "/api/v1/members/register", method: "POST",
                       body: RegistrationRequest(email: email, password: password, displayName: displayName, acceptedTerms: true),
                       token: nil)
    }

    func requestPasswordReset(email: String) async throws -> AccountActionPayload {
        try await send(path: "/api/v1/auth/forgot-password", method: "POST",
                       body: EmailRequest(email: email), token: nil)
    }

    func verifyEmail(token: String) async throws -> EmailVerificationPayload {
        try await send(path: "/api/v1/auth/verify-email", method: "POST",
                       body: TokenRequest(token: token), token: nil)
    }

    func resetPassword(token: String, password: String) async throws -> AccountActionPayload {
        try await send(path: "/api/v1/auth/reset-password", method: "POST",
                       body: PasswordResetRequest(token: token, password: password), token: nil)
    }

    func refresh(token: String) async throws -> AuthPayload {
        try await send(path: "/api/v1/auth/refresh", method: "POST", body: EmptyRequest(), token: token)
    }

    func logout(token: String) async throws {
        let _: LogoutPayload = try await send(path: "/api/v1/auth/logout", method: "POST", body: EmptyRequest(), token: token)
    }

    func courses(token: String?) async throws -> [Course] {
        let payload: CourseListPayload = try await send(path: "/api/v1/courses", method: "GET", body: Optional<String>.none, token: token)
        return payload.items
    }

    func courseDetail(courseID: Int, token: String?) async throws -> CourseDetailPayload {
        try await send(path: "/api/v1/courses/\(courseID)", method: "GET", body: Optional<String>.none, token: token)
    }

    func enroll(courseID: Int, token: String) async throws -> EnrollmentPayload {
        try await send(path: "/api/v1/courses/\(courseID)/enroll", method: "POST", body: EmptyRequest(), token: token)
    }

    func myCourses(token: String) async throws -> [MyCourse] {
        let payload: MyCoursesPayload = try await send(
            path: "/api/v1/me/courses",
            method: "GET",
            body: Optional<String>.none,
            token: token
        )
        return payload.items
    }

    func lessonProgress(courseID: Int, lessonID: Int, token: String) async throws -> LessonProgress {
        try await send(
            path: "/api/v1/courses/\(courseID)/lessons/\(lessonID)/progress",
            method: "GET",
            body: Optional<String>.none,
            token: token
        )
    }

    func saveVideoProgress(courseID: Int, lessonID: Int, positionSeconds: Double, token: String) async throws -> LessonProgress {
        try await send(
            path: "/api/v1/courses/\(courseID)/lessons/\(lessonID)/progress",
            method: "PUT",
            body: ProgressRequest(positionSeconds: positionSeconds),
            token: token
        )
    }

    func completeLesson(courseID: Int, lessonID: Int, token: String) async throws -> LessonProgress {
        try await send(
            path: "/api/v1/courses/\(courseID)/lessons/\(lessonID)/complete",
            method: "POST",
            body: EmptyRequest(),
            token: token
        )
    }

    func communityPosts(feed: String = "recommended", token: String?) async throws -> [CommunityPost] {
        let safeFeed = feed == "following" ? "following" : "recommended"
        let payload: CommunityFeedPayload = try await send(
            path: "/api/v1/community/posts?feed=\(safeFeed)&page=1&pageSize=12",
            method: "GET", body: Optional<String>.none, token: token
        )
        return payload.items
    }

    func communityPostDetail(postID: Int, token: String?) async throws -> CommunityPostDetail {
        try await send(path: "/api/v1/community/posts/\(postID)", method: "GET",
                       body: Optional<String>.none, token: token)
    }

    func communityLikeState(postID: Int, token: String?) async throws -> CommunityLikeState {
        try await send(path: "/api/v1/community/posts/\(postID)/like", method: "GET",
                       body: Optional<String>.none, token: token)
    }

    func setCommunityLike(postID: Int, liked: Bool, token: String) async throws -> CommunityLikeMutation {
        try await send(path: "/api/v1/community/posts/\(postID)/like", method: liked ? "POST" : "DELETE",
                       body: EmptyRequest(), token: token)
    }

    func communityComments(postID: Int, token: String?) async throws -> CommunityCommentsPayload {
        try await send(path: "/api/v1/community/posts/\(postID)/comments?limit=50", method: "GET",
                       body: Optional<String>.none, token: token)
    }

    func addCommunityComment(postID: Int, body: String, token: String) async throws -> CommunityCommentMutation {
        try await send(path: "/api/v1/community/posts/\(postID)/comments", method: "POST",
                       body: CommentRequest(body: body), token: token)
    }

    func withdrawCommunityComment(commentID: Int, token: String) async throws -> DeletePayload {
        try await send(path: "/api/v1/community/comments/\(commentID)", method: "DELETE",
                       body: EmptyRequest(), token: token)
    }

    func reportCommunityContent(targetType: String, targetID: Int, reason: String, description: String?, token: String) async throws -> ReportPayload {
        try await send(path: "/api/v1/community/reports", method: "POST",
                       body: ReportRequest(targetType: targetType, targetId: String(targetID), reason: reason, description: description),
                       token: token)
    }

    func setMemberFollow(memberID: Int, following: Bool, token: String) async throws -> FollowPayload {
        try await send(path: "/api/v1/community/members/\(memberID)/follow", method: following ? "POST" : "DELETE",
                       body: EmptyRequest(), token: token)
    }


    func memberProfile(token: String) async throws -> MemberProfile {
        try await send(path: "/api/v1/members/me", method: "GET", body: Optional<String>.none, token: token)
    }

    func updateMemberProfile(displayName: String, jobTitle: String, bio: String, focusAreas: [String], token: String) async throws -> MemberProfileMutation {
        try await send(
            path: "/api/v1/members/me",
            method: "PATCH",
            body: MemberProfileUpdateRequest(displayName: displayName, jobTitle: jobTitle, bio: bio, focusAreas: focusAreas),
            token: token
        )
    }

    func memberBookmarkState(targetType: String, targetID: String, token: String) async throws -> Bool {
        let path = "/api/v1/me/bookmarks?targetType=\(targetType)&targetId=\(targetID)"
        let payload: MemberContentListPayload = try await send(path: path, method: "GET", body: Optional<String>.none, token: token)
        return payload.bookmarked ?? !payload.items.isEmpty
    }

    func memberBookmarks(token: String) async throws -> [MemberContentItem] {
        let payload: MemberContentListPayload = try await send(path: "/api/v1/me/bookmarks", method: "GET", body: Optional<String>.none, token: token)
        return payload.items
    }

    func setMemberBookmark(targetType: String, targetID: String, saved: Bool, token: String) async throws -> MemberBookmarkMutation {
        try await send(
            path: "/api/v1/me/bookmarks",
            method: saved ? "POST" : "DELETE",
            body: MemberContentTargetRequest(targetType: targetType, targetId: targetID),
            token: token
        )
    }

    func memberRecentViews(token: String) async throws -> [MemberContentItem] {
        let payload: MemberContentListPayload = try await send(path: "/api/v1/me/recent-views", method: "GET", body: Optional<String>.none, token: token)
        return payload.items
    }

    func recordMemberRecentView(targetType: String, targetID: String, token: String) async throws {
        let _: AccountActionPayload = try await send(
            path: "/api/v1/me/recent-views",
            method: "POST",
            body: MemberContentTargetRequest(targetType: targetType, targetId: targetID),
            token: token
        )
    }

    func clearMemberRecentViews(token: String) async throws -> AccountActionPayload {
        try await send(path: "/api/v1/me/recent-views", method: "DELETE", body: EmptyRequest(), token: token)
    }

    func memberFollows(token: String) async throws -> [MemberFollow] {
        let payload: MemberFollowListPayload = try await send(path: "/api/v1/me/follows?type=following&limit=100", method: "GET", body: Optional<String>.none, token: token)
        return payload.items
    }

    func myCommunityPosts(token: String) async throws -> [MemberCommunitySubmission] {
        let payload: MemberCommunitySubmissionsPayload = try await send(
            path: "/api/v1/me/community-posts", method: "GET",
            body: Optional<String>.none, token: token
        )
        return payload.items
    }

    func createCommunityDraft(input: CommunityPostSubmissionInput, token: String) async throws -> CommunityPostSubmissionResult {
        try await send(path: "/api/v1/me/community-posts", method: "POST", body: input, token: token)
    }

    func createCommunityPost(input: CommunityPostSubmissionInput, token: String) async throws -> CommunityPostSubmissionResult {
        try await send(path: "/api/v1/community/posts", method: "POST", body: input, token: token)
    }

    func editableCommunityPost(postID: Int, token: String) async throws -> EditableCommunityPost {
        try await send(path: "/api/v1/me/community-posts/\(postID)", method: "GET",
                       body: Optional<String>.none, token: token)
    }

    func resubmitCommunityPost(postID: Int, input: CommunityPostSubmissionInput, token: String) async throws -> CommunityPostSubmissionResult {
        try await send(path: "/api/v1/me/community-posts/\(postID)", method: "PATCH", body: input, token: token)
    }

    private func send<Value: Decodable, Body: Encodable>(
        path: String,
        method: String,
        body: Body?,
        token: String?
    ) async throws -> Value {
        guard let baseURL, let url = URL(string: path, relativeTo: baseURL) else {
            throw APIClientError.invalidBaseURL
        }
        if !url.schemeEqualToHTTPS && !isLocalDevelopmentURL(url) {
            throw APIClientError.invalidBaseURL
        }

        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 20
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder().encode(body)
        }
        if let token {
            request.setValue("JWT " + token, forHTTPHeaderField: "Authorization")
        }

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw APIClientError.invalidResponse
        }
        guard (200..<300).contains(http.statusCode) else {
            if http.statusCode == 401 {
                throw APIClientError.unauthorized
            }
            let envelope = try? JSONDecoder().decode(APIErrorEnvelope.self, from: data)
            throw APIClientError.server(envelope?.error.message ?? "请求失败（HTTP \(http.statusCode)）。")
        }
        guard let envelope = try? JSONDecoder().decode(APIEnvelope<Value>.self, from: data) else {
            throw APIClientError.invalidResponse
        }
        return envelope.data
    }

    private func isLocalDevelopmentURL(_ url: URL) -> Bool {
        #if DEBUG
        return url.host == "localhost" || url.host == "127.0.0.1"
        #else
        return false
        #endif
    }
}

private extension URL {
    var schemeEqualToHTTPS: Bool { scheme?.lowercased() == "https" }
}

private struct LoginRequest: Encodable {
    let email: String
    let password: String
}

private struct ProgressRequest: Encodable {
    let positionSeconds: Double
}

private struct EmptyRequest: Encodable {}
private struct LogoutPayload: Decodable {
    let loggedOut: Bool?
}
