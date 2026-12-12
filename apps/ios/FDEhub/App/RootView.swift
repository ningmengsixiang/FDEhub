import SwiftUI

struct RootView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        Group {
            if model.isAuthenticated {
                MainTabView()
            } else {
                LoginView()
            }
        }
        .task {
            await model.loadInitialData()
        }
        .animation(.easeInOut(duration: 0.2), value: model.isAuthenticated)
    }
}
