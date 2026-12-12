import SwiftUI

struct RootView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        MainTabView()
            .sheet(isPresented: $model.isShowingLogin) {
                NavigationStack {
                    LoginView()
                }
                .presentationDragIndicator(.visible)
            }
            .task {
                await model.loadInitialData()
            }
    }
}
