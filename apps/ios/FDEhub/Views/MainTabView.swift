import SwiftUI

struct MainTabView: View {
    var body: some View {
        TabView {
            HomeView()
                .tabItem { Label("首页", systemImage: "house") }
            CommunityView()
                .tabItem { Label("社区", systemImage: "person.3") }
            CourseView()
                .tabItem { Label("课程", systemImage: "play.rectangle") }
            ProfileView()
                .tabItem { Label("我的", systemImage: "person.crop.circle") }
        }
        .toolbarBackground(FDEhubTheme.surface, for: .tabBar)
        .toolbarBackground(.visible, for: .tabBar)
    }
}

struct HomeView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    hero
                    sectionTitle("精选课程", subtitle: "从方法到实战，持续提升 FDE 能力")
                    ForEach(model.courses.prefix(3)) { course in
                        CourseCard(course: course)
                    }
                    sectionTitle("社区动态", subtitle: "关注真实工程问题与实践经验")
                    ForEach(model.posts.prefix(3)) { post in
                        PostCard(post: post)
                    }
                }
                .padding(20)
            }
            .background(FDEhubTheme.background)
            .navigationTitle("FDEhub")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadInitialData() } } label: {
                        Image(systemName: "arrow.clockwise").foregroundStyle(FDEhubTheme.gold)
                    }
                }
            }
        }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("FORWARD DEPLOYED ENGINEER").font(.caption2.weight(.bold)).tracking(1.4).foregroundStyle(FDEhubTheme.gold)
            Text("连接业务、技术与交付。").font(.system(size: 27, weight: .bold, design: .rounded)).foregroundStyle(.white)
            Text("知识、工具、案例和社区实践，一个地方持续进阶。").font(.subheadline).foregroundStyle(FDEhubTheme.muted)
        }
        .padding(20)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(LinearGradient(colors: [FDEhubTheme.heroTop, FDEhubTheme.surface], startPoint: .topLeading, endPoint: .bottomTrailing))
        .overlay(RoundedRectangle(cornerRadius: 20).stroke(FDEhubTheme.gold.opacity(0.35), lineWidth: 1))
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }
}

struct CourseView: View {
    @EnvironmentObject private var model: AppModel
    var body: some View {
        NavigationStack {
            Group {
                if model.courses.isEmpty {
                    EmptyContentView(title: "课程正在准备中", message: "发布的免费课程会显示在这里。")
                } else {
                    List(model.courses) { course in
                        CourseCard(course: course).listRowBackground(FDEhubTheme.background)
                    }.scrollContentBackground(.hidden)
                }
            }
            .background(FDEhubTheme.background)
            .navigationTitle("免费课程")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadInitialData() } } label: { Image(systemName: "arrow.clockwise") }
                }
            }
        }
    }
}

struct CommunityView: View {
    @EnvironmentObject private var model: AppModel
    var body: some View {
        NavigationStack {
            Group {
                if model.posts.isEmpty {
                    EmptyContentView(title: "社区动态", message: "目前还没有公开发布的社区内容。")
                } else {
                    List(model.posts) { post in
                        PostCard(post: post).listRowBackground(FDEhubTheme.background)
                    }.scrollContentBackground(.hidden)
                }
            }
            .background(FDEhubTheme.background)
            .navigationTitle("社区")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadInitialData() } } label: { Image(systemName: "arrow.clockwise") }
                }
            }
        }
    }
}

struct ProfileView: View {
    @EnvironmentObject private var model: AppModel
    var body: some View {
        NavigationStack {
            VStack(spacing: 18) {
                Image(systemName: "person.crop.circle.fill").font(.system(size: 58)).foregroundStyle(FDEhubTheme.gold)
                Text(model.displayName).font(.title2.bold()).foregroundStyle(.white)
                Text("学习记录、社区投稿与个人资料将在后续迭代接入。")
                    .font(.subheadline).multilineTextAlignment(.center).foregroundStyle(FDEhubTheme.muted)
                Button(role: .destructive) { Task { await model.signOut() } } label: {
                    Text("退出登录").frame(maxWidth: .infinity).padding(14)
                }
                .buttonStyle(.bordered).tint(FDEhubTheme.danger)
            }
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(FDEhubTheme.background)
            .navigationTitle("我的")
        }
    }
}
