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
                        NavigationLink {
                            CourseDetailView(course: course)
                        } label: {
                            CourseCard(course: course)
                        }
                        .buttonStyle(.plain)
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
                        NavigationLink {
                            CourseDetailView(course: course)
                        } label: {
                            CourseCard(course: course)
                        }
                        .listRowBackground(FDEhubTheme.background)
                    }
                    .scrollContentBackground(.hidden)
                }
            }
            .background(FDEhubTheme.background)
            .navigationTitle("免费课程")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadInitialData() } } label: {
                        Image(systemName: "arrow.clockwise")
                    }
                }
            }
        }
    }
}

struct CourseDetailView: View {
    @EnvironmentObject private var model: AppModel
    let course: Course

    @State private var detail: CourseDetailPayload?
    @State private var isLoading = true
    @State private var isEnrolling = false
    @State private var errorMessage: String?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                VStack(alignment: .leading, spacing: 8) {
                    Text(course.level?.uppercased() ?? "FDE LEARNING")
                        .font(.caption.weight(.bold))
                        .tracking(1.2)
                        .foregroundStyle(FDEhubTheme.gold)
                    Text(course.title)
                        .font(.system(size: 27, weight: .bold, design: .rounded))
                        .foregroundStyle(.white)
                    if let summary = course.summary {
                        Text(summary).foregroundStyle(FDEhubTheme.muted)
                    }
                    HStack(spacing: 14) {
                        Label("免费课程", systemImage: "checkmark.seal")
                        if let instructor = course.instructorName {
                            Label(instructor, systemImage: "person")
                        }
                        if let duration = course.durationMinutes {
                            Label("\(duration) 分钟", systemImage: "clock")
                        }
                    }
                    .font(.caption)
                    .foregroundStyle(FDEhubTheme.muted)
                }
                .padding(18)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(FDEhubTheme.surface)
                .clipShape(RoundedRectangle(cornerRadius: 18))

                if isLoading {
                    ProgressView().tint(FDEhubTheme.gold)
                } else if let detail {
                    HStack {
                        Text(detail.enrolled ? "已加入课程" : "课程目录")
                            .font(.title3.bold())
                            .foregroundStyle(.white)
                        Spacer()
                        if detail.enrolled {
                            Label("学习权限已开通", systemImage: "checkmark.circle.fill")
                                .font(.caption)
                                .foregroundStyle(FDEhubTheme.gold)
                        }
                    }

                    if !detail.enrolled {
                        Button {
                            Task { await joinCourse() }
                        } label: {
                            HStack {
                                if isEnrolling { ProgressView().tint(.black) }
                                Text(model.isAuthenticated ? "加入免费课程" : "登录后加入免费课程")
                                    .fontWeight(.bold)
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 15)
                            .background(FDEhubTheme.gold)
                            .foregroundStyle(.black)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                        .disabled(isEnrolling)
                    }

                    ForEach(detail.sections) { section in
                        VStack(alignment: .leading, spacing: 10) {
                            Text(section.title)
                                .font(.headline)
                                .foregroundStyle(.white)
                            ForEach(detail.lessons.filter { $0.sectionId == section.id }) { lesson in
                                lessonRow(lesson, enrolled: detail.enrolled)
                            }
                        }
                    }

                    let ungrouped = detail.lessons.filter { lesson in
                        !detail.sections.contains(where: { $0.id == lesson.sectionId })
                    }
                    if !ungrouped.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            Text("课程内容").font(.headline).foregroundStyle(.white)
                            ForEach(ungrouped) { lesson in
                                lessonRow(lesson, enrolled: detail.enrolled)
                            }
                        }
                    }

                    if detail.lessons.isEmpty {
                        EmptyContentView(title: "课程内容正在准备中", message: "课程团队发布课时后会显示在这里。")
                            .frame(minHeight: 160)
                    }
                } else {
                    EmptyContentView(title: "暂时无法加载课程", message: errorMessage ?? "请检查网络后重试。")
                }

                if let errorMessage, !errorMessage.isEmpty {
                    Text(errorMessage).font(.footnote).foregroundStyle(FDEhubTheme.danger)
                }
            }
            .padding(20)
        }
        .background(FDEhubTheme.background)
        .navigationTitle("课程详情")
        .navigationBarTitleDisplayMode(.inline)
        .task { await loadDetail() }
    }

    @ViewBuilder
    private func lessonRow(_ lesson: CourseLesson, enrolled: Bool) -> some View {
        if enrolled || lesson.isPreview {
            NavigationLink {
                CourseLessonView(lesson: lesson)
            } label: {
                HStack(spacing: 12) {
                    Image(systemName: lesson.lessonType == "video" ? "play.rectangle" : lesson.lessonType == "external" ? "link" : "doc.text")
                        .foregroundStyle(FDEhubTheme.gold)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(lesson.title).foregroundStyle(.white)
                        if let summary = lesson.summary {
                            Text(summary).font(.caption).foregroundStyle(FDEhubTheme.muted).lineLimit(2)
                        }
                    }
                    Spacer()
                    if lesson.isPreview && !enrolled {
                        Text("可预览").font(.caption2.weight(.bold)).foregroundStyle(FDEhubTheme.gold)
                    }
                }
                .padding(14)
                .background(FDEhubTheme.surface)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .buttonStyle(.plain)
        } else {
            HStack {
                Image(systemName: "lock.fill").foregroundStyle(FDEhubTheme.muted)
                VStack(alignment: .leading, spacing: 4) {
                    Text(lesson.title).foregroundStyle(.white)
                    Text("加入课程后解锁").font(.caption).foregroundStyle(FDEhubTheme.muted)
                }
                Spacer()
            }
            .padding(14)
            .background(FDEhubTheme.surface.opacity(0.7))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
    }

    private func loadDetail() async {
        isLoading = true
        do {
            detail = try await model.courseDetail(courseID: course.id)
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }

    private func joinCourse() async {
        if !model.isAuthenticated {
            model.requestLogin()
            return
        }
        isEnrolling = true
        do {
            detail = try await model.enroll(courseID: course.id)
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
        isEnrolling = false
    }
}

struct CourseLessonView: View {
    let lesson: CourseLesson

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text(lesson.title)
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                if let summary = lesson.summary {
                    Text(summary).foregroundStyle(FDEhubTheme.muted)
                }
                if lesson.lessonType == "article" {
                    Text(lesson.articleBody?.plainText.isEmpty == false
                         ? lesson.articleBody!.plainText
                         : "本课时暂无可显示的正文。")
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(16)
                        .background(FDEhubTheme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                } else if lesson.lessonType == "external",
                          let external = lesson.externalUrl,
                          let url = URL(string: external),
                          url.scheme?.lowercased() == "https" {
                    Link("打开外部课程", destination: url)
                        .fontWeight(.semibold)
                        .foregroundStyle(FDEhubTheme.gold)
                } else if lesson.lessonType == "video",
                          let videoURL = lesson.videoAsset?.string(for: "url"),
                          let url = URL(string: videoURL),
                          url.scheme?.lowercased() == "https" {
                    Link("打开课程视频", destination: url)
                        .fontWeight(.semibold)
                        .foregroundStyle(FDEhubTheme.gold)
                } else {
                    Text("该课时内容暂不可用，请联系课程管理员。")
                        .foregroundStyle(FDEhubTheme.muted)
                }
            }
            .padding(20)
        }
        .background(FDEhubTheme.background)
        .navigationTitle("课时内容")
        .navigationBarTitleDisplayMode(.inline)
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
                    }
                    .scrollContentBackground(.hidden)
                }
            }
            .background(FDEhubTheme.background)
            .navigationTitle("社区")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadInitialData() } } label: {
                        Image(systemName: "arrow.clockwise")
                    }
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
                Image(systemName: "person.crop.circle.fill")
                    .font(.system(size: 58))
                    .foregroundStyle(FDEhubTheme.gold)
                Text(model.isAuthenticated ? model.displayName : "欢迎来到 FDEhub")
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                Text(model.isAuthenticated
                     ? "学习记录、社区投稿与个人资料将在后续迭代接入。"
                     : "浏览公开课程和预览内容无需登录。加入课程或管理学习记录时再登录即可。")
                    .font(.subheadline)
                    .multilineTextAlignment(.center)
                    .foregroundStyle(FDEhubTheme.muted)
                if model.isAuthenticated {
                    Button(role: .destructive) { Task { await model.signOut() } } label: {
                        Text("退出登录").frame(maxWidth: .infinity).padding(14)
                    }
                    .buttonStyle(.bordered)
                    .tint(FDEhubTheme.danger)
                } else {
                    Button { model.requestLogin() } label: {
                        Text("登录 / 注册")
                            .fontWeight(.bold)
                            .frame(maxWidth: .infinity)
                            .padding(14)
                            .background(FDEhubTheme.gold)
                            .foregroundStyle(.black)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                    }
                }
            }
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(FDEhubTheme.background)
            .navigationTitle("我的")
        }
    }
}
