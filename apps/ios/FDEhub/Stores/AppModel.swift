import Foundation
import SwiftUI

@MainActor
final class AppModel: ObservableObject {
    @Published private(set) var accessToken: String?
    @Published private(set) var displayName = "FDEhub 会员"
    @Published private(set) var courses: [Course] = []
    @Published private(set) var posts: [CommunityPost] = []
    @Published private(set) var isLoading = false
    @Published var errorMessage: String?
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
    }

    private func clearLocalSession() {
        sessionStore.clearToken()
        accessToken = nil
        courses = []
        posts = []
        displayName = "FDEhub 会员"
    }
}
