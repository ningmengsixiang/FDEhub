import SwiftUI

@main
struct FDEhubApp: App {
    @StateObject private var model = AppModel()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(model)
                .preferredColorScheme(.dark)
                .tint(FDEhubTheme.gold)
        }
    }
}
