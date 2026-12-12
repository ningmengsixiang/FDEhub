import Foundation
import SwiftUI

@MainActor
final class AppModel: ObservableObject {
    @Published private(set) var accessToken: String?
    @Published private(set) var displayName = "FDEhub 会员"
    @Published private(set) var courses: [Course] = []
    @Published private(set) var posts: [CommunityPost] = []
    @Published private(set) var myCourses: [MyCourse] = []
    @Published private(set) var isLoading = false
    @Published var errorMessage: String?
    @Published var infoMessage: String?
    @Published var isShowingLogin = false

    private let api = APIClient()
    private let sessionStore = SessionStore()

    init() {
        accessToken = sessionStore.loadToken()
    }

    var isAuthenticated: Bool { accessToken != nil }

    func requestLogin() {
        isShowingLogin = true
    }

    func signIn(email: String, password: String) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        do {
            let result = try await api.login(email: email, password: password)
            try sessionStore.saveToken(result.accessToken)
            accessToken = result.accessToken
            displayName = result.user.displayName ?? "FDEhub 会员"
            isShowingLogin = false
            await loadInitialData()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func register(email: String, password: String, displayName: String) async {
        isLoading = true
        errorMessage = nil
        infoMessage = nil
        defer { isLoading = false }
        do {
            let result = try await api.register(email: email, password: password, displayName: displayName)
            infoMessage = result.message ?? "如果邮箱符合注册条件，系统会发送验证邮件。"
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func requestPasswordReset(email: String) async {
        isLoading = true
        errorMessage = nil
        infoMessage = nil
        defer { isLoading = false }
        do {
            let result = try await api.requestPasswordReset(email: email)
            infoMessage = result.message ?? "如果邮箱符合条件，系统会发送密码重置邮件。"
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func verifyEmail(token: String) async {
        isLoading = true
        errorMessage = nil
        infoMessage = nil
        defer { isLoading = false }
        do {
            _ = try await api.verifyEmail(token: token)
            infoMessage = "邮箱验证成功，可以使用邮箱和密码登录。"
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func resetPassword(token: String, password: String) async {
        isLoading = true
        errorMessage = nil
        infoMessage = nil
        defer { isLoading = false }
        do {
            let result = try await api.resetPassword(token: token, password: password)
            infoMessage = result.message ?? "密码已重置，请使用新密码重新登录。"
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func signOut() async {
        if let token = accessToken {
            try? await api.logout(token: token)
        }
        clearLocalSession()
        errorMessage = nil
    }

    func courseDetail(courseID: Int) async throws -> CourseDetailPayload {
        try await api.courseDetail(courseID: courseID, token: accessToken)
    }

    func enroll(courseID: Int) async throws -> CourseDetailPayload {
        guard let token = accessToken else {
            requestLogin()
            throw APIClientError.unauthorized
        }
        _ = try await api.enroll(courseID: courseID, token: token)
        return try await api.courseDetail(courseID: courseID, token: token)
    }

    func lessonProgress(courseID: Int, lessonID: Int) async throws -> LessonProgress {
        try await withAuthenticatedSession { token in
            try await api.lessonProgress(courseID: courseID, lessonID: lessonID, token: token)
        }
    }

    func saveVideoProgress(courseID: Int, lessonID: Int, positionSeconds: Double) async throws -> LessonProgress {
        let result = try await withAuthenticatedSession { token in
            try await api.saveVideoProgress(courseID: courseID, lessonID: lessonID, positionSeconds: positionSeconds, token: token)
        }
        if result.completedAt != nil || result.courseCompleted == true {
            await refreshMyCourses()
        }
        return result
    }

    func completeLesson(courseID: Int, lessonID: Int) async throws -> LessonProgress {
        let result = try await withAuthenticatedSession { token in
            try await api.completeLesson(courseID: courseID, lessonID: lessonID, token: token)
        }
        await refreshMyCourses()
        return result
    }

    func refreshMyCourses() async {
        guard let token = accessToken else {
            myCourses = []
            return
        }
        do {
            myCourses = try await api.myCourses(token: token)
        } catch {
            errorMessage = error.localizedDescription
        }
    }


    func loadCommunityPosts(feed: String = "recommended") async {
        if feed == "following" && !isAuthenticated {
            requestLogin()
            posts = []
            return
        }
        do {
            posts = try await api.communityPosts(feed: feed, token: accessToken)
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func communityPostDetail(postID: Int) async throws -> CommunityPostDetail {
        try await api.communityPostDetail(postID: postID, token: accessToken)
    }

    func communityLikeState(postID: Int) async throws -> CommunityLikeState {
        try await api.communityLikeState(postID: postID, token: accessToken)
    }

    func setCommunityLike(postID: Int, liked: Bool) async throws -> CommunityLikeMutation {
        try await withAuthenticatedSession { token in
            try await api.setCommunityLike(postID: postID, liked: liked, token: token)
        }
    }

    func communityComments(postID: Int) async throws -> CommunityCommentsPayload {
        try await api.communityComments(postID: postID, token: accessToken)
    }

    func addCommunityComment(postID: Int, body: String) async throws -> CommunityCommentMutation {
        try await withAuthenticatedSession { token in
            try await api.addCommunityComment(postID: postID, body: body, token: token)
        }
    }

    func withdrawCommunityComment(commentID: Int) async throws -> DeletePayload {
        try await withAuthenticatedSession { token in
            try await api.withdrawCommunityComment(commentID: commentID, token: token)
        }
    }

    func reportCommunityPost(postID: Int, reason: String = "other", description: String? = nil) async throws -> ReportPayload {
        try await withAuthenticatedSession { token in
            try await api.reportCommunityContent(targetType: "post", targetID: postID, reason: reason, description: description, token: token)
        }
    }

    func setMemberFollow(memberID: Int, following: Bool) async throws -> FollowPayload {
        try await withAuthenticatedSession { token in
            try await api.setMemberFollow(memberID: memberID, following: following, token: token)
        }
    }

    private func withAuthenticatedSession<Value>(
        _ operation: (String) async throws -> Value
    ) async throws -> Value {
        guard let currentToken = accessToken else {
            requestLogin()
            throw APIClientError.unauthorized
        }
        do {
            return try await operation(currentToken)
        } catch let error as APIClientError {
            guard case .unauthorized = error else { throw error }
            let refreshed = try await api.refresh(token: currentToken)
            try sessionStore.saveToken(refreshed.accessToken)
            accessToken = refreshed.accessToken
            displayName = refreshed.user.displayName ?? displayName
            return try await operation(refreshed.accessToken)
        }
    }

    func loadInitialData() async {
        isLoading = true
        defer { isLoading = false }

        do {
            try await fetchContent(token: accessToken)
            errorMessage = nil
        } catch let apiError as APIClientError {
            guard case .unauthorized = apiError, let currentToken = accessToken else {
                errorMessage = apiError.localizedDescription
                return
            }

            do {
                let refreshed = try await api.refresh(token: currentToken)
                try sessionStore.saveToken(refreshed.accessToken)
                accessToken = refreshed.accessToken
                displayName = refreshed.user.displayName ?? displayName
                try await fetchContent(token: refreshed.accessToken)
                errorMessage = nil
            } catch {
                clearLocalSession()
                errorMessage = "登录状态已过期，请重新登录。"
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func fetchContent(token: String?) async throws {
        async let courseResult = api.courses(token: token)
        async let postResult = api.communityPosts(token: token)
        let (loadedCourses, loadedPosts) = try await (courseResult, postResult)
        courses = loadedCourses
        posts = loadedPosts
        if let token {
            myCourses = try await api.myCourses(token: token)
        } else {
            myCourses = []
        }
    }

    private func clearLocalSession() {
        sessionStore.clearToken()
        accessToken = nil
        courses = []
        posts = []
        myCourses = []
        displayName = "FDEhub 会员"
    }
}
