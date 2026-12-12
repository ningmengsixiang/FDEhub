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

    private let api = APIClient()
    private let sessionStore = SessionStore()

    init() {
        accessToken = sessionStore.loadToken()
    }

    var isAuthenticated: Bool { accessToken != nil }

    func signIn(email: String, password: String) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        do {
            let result = try await api.login(email: email, password: password)
            try sessionStore.saveToken(result.accessToken)
            accessToken = result.accessToken
            displayName = result.user.displayName ?? "FDEhub 会员"
            await loadInitialData()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func signOut() async {
        if let token = accessToken {
            try? await api.logout(token: token)
        }
        sessionStore.clearToken()
        accessToken = nil
        courses = []
        posts = []
        displayName = "FDEhub 会员"
        errorMessage = nil
    }

    func loadInitialData() async {
        isLoading = true
        defer { isLoading = false }
        do {
            async let courseResult = api.courses(token: accessToken)
            async let postResult = api.communityPosts(token: accessToken)
            courses = try await courseResult
            posts = try await postResult
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
