import SwiftUI
import AVKit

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
    @State private var selectedView = 0

    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                Picker("课程范围", selection: $selectedView) {
                    Text("发现课程").tag(0)
                    Text("我的课程").tag(1)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16)
                .padding(.top, 10)

                if selectedView == 0 {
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
                } else if !model.isAuthenticated {
                    VStack(spacing: 14) {
                        EmptyContentView(title: "登录查看我的课程", message: "加入的课程和学习进度会自动同步到这里。")
                        Button { model.requestLogin() } label: {
                            Text("登录 / 注册")
                                .fontWeight(.bold)
                                .padding(.horizontal, 28)
                                .padding(.vertical, 12)
                                .background(FDEhubTheme.gold)
                                .foregroundStyle(.black)
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(FDEhubTheme.background)
                } else if model.myCourses.isEmpty {
                    EmptyContentView(title: "还没有加入课程", message: "选择一门免费课程，开始你的 FDE 学习。")
                } else {
                    List(model.myCourses) { item in
                        let course = Course(
                            id: item.course.id,
                            title: item.course.title,
                            summary: item.course.summary,
                            instructorName: item.course.instructorName,
                            level: item.course.level,
                            durationMinutes: item.course.durationMinutes,
                            isFree: true
                        )
                        NavigationLink {
                            CourseDetailView(course: course)
                        } label: {
                            VStack(alignment: .leading, spacing: 9) {
                                HStack {
                                    Text(item.course.title)
                                        .font(.headline)
                                        .foregroundStyle(.white)
                                    Spacer()
                                    Text(item.status == "completed" ? "已完成" : "学习中")
                                        .font(.caption.weight(.semibold))
                                        .foregroundStyle(FDEhubTheme.gold)
                                }
                                HStack {
                                    Text("\(item.completedLessons)/\(item.totalLessons) 课时")
                                    Spacer()
                                    Text("\(item.progressPercent)%")
                                        .monospacedDigit()
                                }
                                .font(.caption)
                                .foregroundStyle(FDEhubTheme.muted)
                                ProgressView(value: Double(item.progressPercent), total: 100)
                                    .tint(FDEhubTheme.gold)
                            }
                            .padding(.vertical, 6)
                        }
                        .listRowBackground(FDEhubTheme.background)
                    }
                    .scrollContentBackground(.hidden)
                }
            }
            .background(FDEhubTheme.background)
            .navigationTitle(selectedView == 0 ? "免费课程" : "我的课程")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadInitialData() } } label: {
                        Image(systemName: "arrow.clockwise")
                            .foregroundStyle(FDEhubTheme.gold)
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
    @State private var isBookmarked = false
    @State private var isSavingBookmark = false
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

                    Button {
                        guard model.isAuthenticated else { model.requestLogin(); return }
                        Task {
                            isSavingBookmark = true
                            defer { isSavingBookmark = false }
                            do {
                                try await model.setBookmark(targetType: "courses", targetID: String(course.id), saved: !isBookmarked)
                                isBookmarked.toggle()
                            } catch { errorMessage = error.localizedDescription }
                        }
                    } label: {
                        Label(isSavingBookmark ? "处理中…" : (isBookmarked ? "已收藏 · 取消收藏" : "收藏课程"),
                              systemImage: isBookmarked ? "bookmark.fill" : "bookmark")
                            .frame(maxWidth: .infinity).padding(10)
                    }
                    .buttonStyle(.bordered).tint(FDEhubTheme.gold)
                    .disabled(isSavingBookmark)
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
                CourseLessonView(lesson: lesson, courseID: course.id, isEnrolled: enrolled)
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
    @EnvironmentObject private var model: AppModel
    let lesson: CourseLesson
    let courseID: Int
    let isEnrolled: Bool

    @State private var progress: LessonProgress?
    @State private var player: AVPlayer?
    @State private var isCompleting = false
    @State private var errorMessage: String?

    private var videoURL: URL? {
        guard let raw = lesson.videoAsset?.string(for: "url"),
              let url = URL(string: raw),
              url.scheme?.lowercased() == "https" else { return nil }
        return url
    }

    private var isComplete: Bool {
        (progress?.completedAt != nil) || (progress?.progressPercent ?? 0) >= 90
    }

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
                    let articleText = lesson.articleBody?.plainText ?? ""
                    Text(articleText.isEmpty ? "本课时暂无可显示的正文。" : articleText)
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
                } else if lesson.lessonType == "video", let player {
                    VideoPlayer(player: player)
                        .frame(height: 230)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                } else if lesson.lessonType == "video" {
                    EmptyContentView(title: "视频暂不可用", message: "当前课时没有可播放的 HTTPS 视频地址。")
                        .frame(minHeight: 150)
                } else {
                    Text("该课时内容暂不可用，请联系课程管理员。")
                        .foregroundStyle(FDEhubTheme.muted)
                }

                if lesson.lessonType == "video", let progress {
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text("学习进度")
                            Spacer()
                            Text("\(Int(progress.progressPercent.rounded()))%")
                                .monospacedDigit()
                        }
                        .font(.caption)
                        .foregroundStyle(FDEhubTheme.muted)
                        ProgressView(value: progress.progressPercent, total: 100)
                            .tint(FDEhubTheme.gold)
                    }
                }

                if isEnrolled && lesson.lessonType != "video" {
                    Button {
                        Task { await markComplete() }
                    } label: {
                        HStack {
                            if isCompleting { ProgressView().tint(.black) }
                            Image(systemName: isComplete ? "checkmark.circle.fill" : "checkmark.circle")
                            Text(isComplete ? "已完成本课时" : "标记为已完成")
                                .fontWeight(.semibold)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(isComplete ? FDEhubTheme.surface : FDEhubTheme.gold)
                        .foregroundStyle(isComplete ? FDEhubTheme.gold : .black)
                        .clipShape(RoundedRectangle(cornerRadius: 13))
                    }
                    .disabled(isCompleting || isComplete)
                } else if !isEnrolled {
                    Text("当前为公开预览。加入课程后可保存学习进度。")
                        .font(.caption)
                        .foregroundStyle(FDEhubTheme.muted)
                }

                if let errorMessage {
                    Text(errorMessage)
                        .font(.footnote)
                        .foregroundStyle(FDEhubTheme.danger)
                }
            }
            .padding(20)
        }
        .background(FDEhubTheme.background)
        .navigationTitle("课时内容")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            await loadLesson()
            await saveProgressWhilePlaying()
        }
        .onDisappear {
            guard isEnrolled, lesson.lessonType == "video", let player else { return }
            let position = max(0, player.currentTime().seconds)
            player.pause()
            Task {
                do {
                    progress = try await model.saveVideoProgress(
                        courseID: courseID,
                        lessonID: lesson.id,
                        positionSeconds: position
                    )
                } catch {
                    // Keep the most recent on-screen position; the server remains the source of truth.
                }
            }
        }
    }

    private func loadLesson() async {
        if isEnrolled {
            do {
                progress = try await model.lessonProgress(courseID: courseID, lessonID: lesson.id)
            } catch {
                errorMessage = error.localizedDescription
            }
        }

        guard lesson.lessonType == "video", let url = videoURL else { return }
        let videoPlayer = AVPlayer(url: url)
        if let position = progress?.positionSeconds, position > 1 {
            _ = await videoPlayer.seek(
                to: CMTime(seconds: position, preferredTimescale: 600),
                toleranceBefore: .zero,
                toleranceAfter: .zero
            )
        }
        player = videoPlayer
    }

    private func saveProgressWhilePlaying() async {
        guard isEnrolled, lesson.lessonType == "video" else { return }
        while !Task.isCancelled {
            try? await Task.sleep(for: .seconds(15))
            guard !Task.isCancelled, let player, player.timeControlStatus == .playing else {
                if Task.isCancelled { return }
                continue
            }
            let position = max(0, player.currentTime().seconds)
            guard position > 0 else { continue }
            do {
                progress = try await model.saveVideoProgress(
                    courseID: courseID,
                    lessonID: lesson.id,
                    positionSeconds: position
                )
            } catch {
                errorMessage = error.localizedDescription
            }
        }
    }

    private func markComplete() async {
        isCompleting = true
        defer { isCompleting = false }
        do {
            progress = try await model.completeLesson(courseID: courseID, lessonID: lesson.id)
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

struct CommunityView: View {
    @EnvironmentObject private var model: AppModel
    @State private var selectedFeed = "recommended"

    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                Picker("动态范围", selection: $selectedFeed) {
                    Text("推荐").tag("recommended")
                    Text("我的关注").tag("following")
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16)
                .padding(.top, 10)

                if selectedFeed == "following" && !model.isAuthenticated {
                    EmptyContentView(title: "登录查看关注动态", message: "关注 FDE 工程师后，这里会展示他们发布的公开实践。")
                    Button("登录 / 注册") { model.requestLogin() }
                        .buttonStyle(.borderedProminent)
                        .tint(FDEhubTheme.gold)
                } else if model.posts.isEmpty {
                    EmptyContentView(title: "社区动态", message: selectedFeed == "following" ? "你关注的成员暂时没有公开动态。" : "目前还没有公开发布的社区内容。")
                } else {
                    List(model.posts) { post in
                        NavigationLink {
                            CommunityPostDetailView(post: post)
                        } label: {
                            PostCard(post: post)
                        }
                        .listRowBackground(FDEhubTheme.background)
                    }
                    .scrollContentBackground(.hidden)
                }
            }
            .background(FDEhubTheme.background)
            .navigationTitle("社区")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadCommunityPosts(feed: selectedFeed) } } label: {
                        Image(systemName: "arrow.clockwise").foregroundStyle(FDEhubTheme.gold)
                    }
                }
            }
            .task(id: selectedFeed) {
                await model.loadCommunityPosts(feed: selectedFeed)
            }
        }
    }
}

struct CommunityPostDetailView: View {
    @EnvironmentObject private var model: AppModel
    let post: CommunityPost

    @State private var detail: CommunityPostDetail?
    @State private var likeState: CommunityLikeState?
    @State private var comments: [CommunityComment] = []
    @State private var commentText = ""
    @State private var isLoading = true
    @State private var isSubmitting = false
    @State private var isFollowing = false
    @State private var isBookmarked = false
    @State private var isSavingBookmark = false
    @State private var message: String?
    @State private var errorMessage: String?
    @State private var showReportConfirmation = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if isLoading {
                    ProgressView().tint(FDEhubTheme.gold).frame(maxWidth: .infinity)
                }
                if let detail {
                    VStack(alignment: .leading, spacing: 10) {
                        Text(detail.topic ?? "社区分享")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(FDEhubTheme.gold)
                        Text(detail.title)
                            .font(.title2.bold())
                            .foregroundStyle(.white)
                        Text(detail.author.displayName ?? "FDEhub 会员")
                            .font(.caption)
                            .foregroundStyle(FDEhubTheme.muted)
                        Text(detail.body?.plainText ?? detail.summary ?? "暂无正文")
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        if let job = detail.author.jobTitle {
                            Text(job).font(.caption).foregroundStyle(FDEhubTheme.muted)
                        }
                    }
                    .padding(18)
                    .background(FDEhubTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 16))

                    HStack(spacing: 18) {
                        Button {
                            Task { await toggleLike() }
                        } label: {
                            Label("\(likeState?.likeCount ?? 0)", systemImage: likeState?.liked == true ? "heart.fill" : "heart")
                                .foregroundStyle(FDEhubTheme.gold)
                        }
                        .disabled(isSubmitting)
                        Button("举报") { showReportConfirmation = true }
                            .foregroundStyle(FDEhubTheme.muted)
                        Button {
                            guard model.isAuthenticated else { model.requestLogin(); return }
                            Task {
                                isSavingBookmark = true
                                defer { isSavingBookmark = false }
                                do {
                                    try await model.setBookmark(targetType: "community-posts", targetID: String(post.id), saved: !isBookmarked)
                                    isBookmarked.toggle()
                                    message = isBookmarked ? "已加入收藏。" : "已取消收藏。"
                                } catch { errorMessage = error.localizedDescription }
                            }
                        } label: {
                            Label(isBookmarked ? "已收藏" : "收藏", systemImage: isBookmarked ? "bookmark.fill" : "bookmark")
                                .foregroundStyle(FDEhubTheme.gold)
                        }
                        .disabled(isSavingBookmark)
                        if let authorID = detail.author.id, model.isAuthenticated {
                            Button(isFollowing ? "已关注" : "关注作者") {
                                Task { await toggleFollow(memberID: authorID) }
                            }
                            .foregroundStyle(FDEhubTheme.gold)
                        }
                    }

                    Divider().overlay(FDEhubTheme.muted.opacity(0.35))
                    Text("评论（\(comments.count)）").font(.headline).foregroundStyle(.white)
                    if model.isAuthenticated {
                        HStack {
                            TextField("写下你的评论（2–2000 字）", text: $commentText, axis: .vertical)
                                .textFieldStyle(.roundedBorder)
                            Button("发送") { Task { await submitComment() } }
                                .disabled(isSubmitting || commentText.trimmingCharacters(in: .whitespacesAndNewlines).count < 2)
                                .tint(FDEhubTheme.gold)
                        }
                    } else {
                        Button("登录后参与评论") { model.requestLogin() }
                            .foregroundStyle(FDEhubTheme.gold)
                    }
                    ForEach(comments) { comment in
                        VStack(alignment: .leading, spacing: 6) {
                            HStack {
                                Text(comment.member.displayName ?? "会员")
                                    .font(.subheadline.weight(.semibold)).foregroundStyle(.white)
                                Spacer()
                                if comment.status == "pending" {
                                    Text("审核中").font(.caption).foregroundStyle(FDEhubTheme.gold)
                                }
                            }
                            Text(comment.body).font(.subheadline).foregroundStyle(FDEhubTheme.muted)
                            if comment.status == "pending" {
                                Button("撤回待审评论") {
                                    Task { await withdrawComment(comment.id) }
                                }
                                .font(.caption).foregroundStyle(FDEhubTheme.danger)
                            }
                        }
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(FDEhubTheme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                } else if !isLoading {
                    EmptyContentView(title: "动态暂不可用", message: errorMessage ?? "请稍后重试。")
                }
                if let message { Text(message).font(.footnote).foregroundStyle(FDEhubTheme.gold) }
                if let errorMessage { Text(errorMessage).font(.footnote).foregroundStyle(FDEhubTheme.danger) }
            }
            .padding(18)
        }
        .background(FDEhubTheme.background)
        .navigationTitle("动态详情")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("举报这条动态", isPresented: $showReportConfirmation) {
            Button("提交举报", role: .destructive) {
                Task { await reportPost() }
            }
            Button("取消", role: .cancel) {}
        } message: {
            Text("举报将提交给社区审核人员处理。")
        }
        .task { await loadDetail() }
    }

    private func loadDetail() async {
        isLoading = true
        defer { isLoading = false }
        do {
            async let detailResult = model.communityPostDetail(postID: post.id)
            async let likeResult = model.communityLikeState(postID: post.id)
            async let commentsResult = model.communityComments(postID: post.id)
            detail = try await detailResult
            if model.isAuthenticated {
                isBookmarked = (try? await model.isMemberBookmarked(targetType: "community-posts", targetID: String(post.id))) ?? false
            }
            likeState = try await likeResult
            let loadedComments = try await commentsResult
            comments = loadedComments.items
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func toggleLike() async {
        guard model.isAuthenticated else { model.requestLogin(); return }
        guard let current = likeState else { return }
        isSubmitting = true
        defer { isSubmitting = false }
        do {
            let result = try await model.setCommunityLike(postID: post.id, liked: !current.liked)
            likeState = CommunityLikeState(postId: post.id, liked: result.liked, likeCount: result.likeCount)
            errorMessage = nil
        } catch { errorMessage = error.localizedDescription }
    }

    private func submitComment() async {
        isSubmitting = true
        defer { isSubmitting = false }
        do {
            let result = try await model.addCommunityComment(postID: post.id, body: commentText)
            commentText = ""
            message = result.message ?? "评论已提交，审核通过后公开。"
            comments = try await model.communityComments(postID: post.id).items
            errorMessage = nil
        } catch { errorMessage = error.localizedDescription }
    }

    private func withdrawComment(_ id: Int) async {
        do {
            _ = try await model.withdrawCommunityComment(commentID: id)
            comments = try await model.communityComments(postID: post.id).items
            message = "已撤回待审核评论。"
        } catch { errorMessage = error.localizedDescription }
    }

    private func reportPost() async {
        do {
            _ = try await model.reportCommunityPost(postID: post.id)
            message = "举报已提交，感谢你帮助维护社区环境。"
            errorMessage = nil
        } catch { errorMessage = error.localizedDescription }
    }

    private func toggleFollow(memberID: Int) async {
        do {
            let result = try await model.setMemberFollow(memberID: memberID, following: !isFollowing)
            isFollowing = result.following
            message = result.following ? "已关注作者。" : "已取消关注。"
        } catch { errorMessage = error.localizedDescription }
    }
}

struct ProfileView: View {
    @EnvironmentObject private var model: AppModel
    @State private var selectedSection = "学习"
    @State private var showingEditor = false
    @State private var showingCommunityEditor = false
    @State private var selectedEditableSubmission: EditableCommunityPost?

    private var completedLessons: Int { model.myCourses.reduce(0) { $0 + $1.completedLessons } }
    private var totalLessons: Int { model.myCourses.reduce(0) { $0 + $1.totalLessons } }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 12) {
                            Image(systemName: "person.crop.circle.fill")
                                .font(.system(size: 44)).foregroundStyle(FDEhubTheme.gold)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(model.isAuthenticated ? (model.memberProfile?.displayName ?? model.displayName) : "欢迎来到 FDEhub")
                                    .font(.title2.bold()).foregroundStyle(.white)
                                Text(model.memberProfile?.jobTitle ?? (model.isAuthenticated ? "统一账号 · 多端学习同步" : "访客模式 · 可浏览公开课程与社区"))
                                    .font(.caption).foregroundStyle(FDEhubTheme.muted)
                            }
                            Spacer()
                        }
                        if model.isAuthenticated {
                            if let profile = model.memberProfile {
                                Text(profile.email).font(.caption).foregroundStyle(FDEhubTheme.muted)
                            }
                            Button { showingEditor = true } label: {
                                Label("编辑个人资料", systemImage: "pencil")
                                    .frame(maxWidth: .infinity).padding(9)
                            }
                            .buttonStyle(.bordered).tint(FDEhubTheme.gold)
                            Button { Task { await model.signOut() } } label: {
                                Label("退出登录", systemImage: "rectangle.portrait.and.arrow.right")
                                    .frame(maxWidth: .infinity).padding(9)
                            }
                            .buttonStyle(.bordered).tint(FDEhubTheme.danger)
                        } else {
                            Button { model.requestLogin() } label: {
                                Text("登录 / 注册").fontWeight(.bold)
                                    .frame(maxWidth: .infinity).padding(12)
                                    .background(FDEhubTheme.gold).foregroundStyle(.black)
                                    .clipShape(RoundedRectangle(cornerRadius: 12))
                            }
                        }
                    }
                    .padding(18).background(FDEhubTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 18))

                    if model.isAuthenticated {
                        HStack(spacing: 10) {
                            metricCard(value: "\(model.myCourses.count)", label: "已加入课程")
                            metricCard(value: "\(completedLessons)/\(totalLessons)", label: "完成课时")
                        }
                        Picker("个人中心", selection: $selectedSection) {
                            Text("学习").tag("学习")
                            Text("收藏").tag("收藏")
                            Text("浏览").tag("浏览")
                            Text("关注").tag("关注")
                            Text("投稿").tag("投稿")
                        }
                        .pickerStyle(.segmented)
                        Group {
                            switch selectedSection {
                            case "收藏": bookmarksSection
                            case "浏览": recentViewsSection
                            case "关注": followsSection
                            case "投稿": submissionsSection
                            default: learningSection
                            }
                        }
                        .task(id: selectedSection) { await loadSelectedSection() }
                    } else {
                        sectionTitle("加入 FDEhub", subtitle: "登录后即可加入免费课程、保存学习进度并参与社区互动")
                        EmptyContentView(title: "你的工程成长空间", message: "公开课程与社区内容可直接浏览，登录后解锁个人学习记录与互动功能。")
                    }
                    if let message = model.infoMessage {
                        Text(message).font(.footnote).foregroundStyle(FDEhubTheme.gold)
                    }
                    if let error = model.errorMessage {
                        Text(error).font(.footnote).foregroundStyle(FDEhubTheme.danger)
                    }
                }
                .padding(18)
            }
            .background(FDEhubTheme.background)
            .navigationTitle("我的")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { Task { await model.loadInitialData(); await model.refreshMyCourses(); await model.refreshMemberProfile() } } label: {
                        Image(systemName: "arrow.clockwise").foregroundStyle(FDEhubTheme.gold)
                    }
                }
            }
            .task {
                if model.isAuthenticated {
                    await model.refreshMyCourses()
                    await model.refreshMemberProfile()
                    await model.refreshMyCommunitySubmissions()
                }
            }
            .sheet(isPresented: $showingEditor) {
                MemberProfileEditor(profile: model.memberProfile)
                    .environmentObject(model)
            }
            .sheet(isPresented: $showingCommunityEditor) {
                CommunitySubmissionEditor(existing: selectedEditableSubmission)
                    .environmentObject(model)
            }
        }
    }

    private var learningSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            sectionTitle("我的学习", subtitle: "学习记录由服务端统一保存，可在四端同步")
            if model.myCourses.isEmpty {
                EmptyContentView(title: "还没有加入课程", message: "所有 V1.0 课程免费，前往课程中心选择课程开始学习。")
            } else {
                ForEach(model.myCourses) { item in
                    VStack(alignment: .leading, spacing: 9) {
                        HStack {
                            Text(item.course.title).font(.headline).foregroundStyle(.white)
                            Spacer()
                            Text(item.status == "completed" ? "已完成" : "学习中")
                                .font(.caption.weight(.semibold)).foregroundStyle(FDEhubTheme.gold)
                        }
                        HStack {
                            Text("\(item.completedLessons)/\(item.totalLessons) 课时")
                            Spacer()
                            Text("\(item.progressPercent)%").monospacedDigit()
                        }
                        .font(.caption).foregroundStyle(FDEhubTheme.muted)
                        ProgressView(value: Double(item.progressPercent), total: 100).tint(FDEhubTheme.gold)
                    }
                    .padding(15).background(FDEhubTheme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
            }
            Button { Task { await model.refreshMyCourses() } } label: {
                Label("刷新学习数据", systemImage: "arrow.clockwise")
                    .frame(maxWidth: .infinity).padding(10)
            }
            .buttonStyle(.bordered).tint(FDEhubTheme.gold)
        }
    }

    private var bookmarksSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            sectionTitle("我的收藏", subtitle: "只显示当前仍然公开的内容")
            if model.memberBookmarks.isEmpty {
                EmptyContentView(title: "还没有收藏", message: "在课程、案例、资源或社区动态中收藏有价值的内容。")
            }
            ForEach(model.memberBookmarks) { item in
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 5) {
                        Text(item.title).font(.headline).foregroundStyle(.white)
                        if let summary = item.summary { Text(summary).font(.caption).foregroundStyle(FDEhubTheme.muted) }
                        Text(item.targetType).font(.caption2).foregroundStyle(FDEhubTheme.gold)
                    }
                    Spacer()
                    Button("移除") { Task { try? await model.removeMemberBookmark(item) } }
                        .font(.caption).tint(FDEhubTheme.danger)
                }
                .padding(13).background(FDEhubTheme.surface)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
    }

    private var recentViewsSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                sectionTitle("最近浏览", subtitle: "你的最近 30 条内容访问记录")
                Spacer()
                Button("清空") { Task { try? await model.clearMemberRecentViews() } }
                    .font(.caption).tint(FDEhubTheme.danger)
                    .disabled(model.memberRecentViews.isEmpty)
            }
            if model.memberRecentViews.isEmpty {
                EmptyContentView(title: "暂无浏览记录", message: "打开课程或社区动态后，会在这里记录最近浏览。")
            }
            ForEach(model.memberRecentViews) { item in
                VStack(alignment: .leading, spacing: 5) {
                    Text(item.title).font(.headline).foregroundStyle(.white)
                    if let summary = item.summary { Text(summary).font(.caption).foregroundStyle(FDEhubTheme.muted) }
                    Text(item.targetType).font(.caption2).foregroundStyle(FDEhubTheme.gold)
                }
                .padding(13).frame(maxWidth: .infinity, alignment: .leading)
                .background(FDEhubTheme.surface).clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
    }

    private var followsSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            sectionTitle("我的关注", subtitle: "管理你关注的 FDEhub 成员")
            if model.memberFollows.isEmpty {
                EmptyContentView(title: "还没有关注成员", message: "在社区动态中关注优秀的 FDE 实践者。")
            }
            ForEach(model.memberFollows) { member in
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(member.displayName).font(.headline).foregroundStyle(.white)
                        if let job = member.jobTitle { Text(job).font(.caption).foregroundStyle(FDEhubTheme.muted) }
                        if let bio = member.bio { Text(bio).font(.caption).foregroundStyle(FDEhubTheme.muted).lineLimit(2) }
                    }
                    Spacer()
                    Button("取消关注") { Task { try? await model.unfollowMember(member.id) } }
                        .font(.caption).tint(FDEhubTheme.danger)
                }
                .padding(13).background(FDEhubTheme.surface)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
    }

    private func loadSelectedSection() async {
        guard model.isAuthenticated else { return }
        switch selectedSection {
        case "收藏": await model.refreshMemberBookmarks()
        case "浏览": await model.refreshMemberRecentViews()
        case "关注": await model.refreshMemberFollows()
        case "投稿": await model.refreshMyCommunitySubmissions()
        default: await model.refreshMyCourses()
        }
    }

    private var submissionsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                sectionTitle("我的社区投稿", subtitle: "管理草稿、审核意见与重新提交")
                Spacer()
                Button {
                    selectedEditableSubmission = nil
                    showingCommunityEditor = true
                } label: {
                    Label("写投稿", systemImage: "square.and.pencil")
                }
                .buttonStyle(.borderedProminent).tint(FDEhubTheme.gold)
            }
            if model.myCommunitySubmissions.isEmpty {
                EmptyContentView(title: "还没有投稿", message: "可以先保存草稿，完善后再提交审核。")
            }
            ForEach(model.myCommunitySubmissions) { item in
                VStack(alignment: .leading, spacing: 8) {
                    Text(item.title).font(.headline).foregroundStyle(.white)
                    HStack {
                        Text(item.topic).font(.caption).foregroundStyle(FDEhubTheme.muted)
                        Spacer()
                        Text(submissionStatusTitle(item.status))
                            .font(.caption.weight(.semibold)).foregroundStyle(FDEhubTheme.gold)
                    }
                    if let note = item.moderationNote, !note.isEmpty {
                        Text("审核意见：\(note)").font(.caption).foregroundStyle(FDEhubTheme.muted)
                    }
                    if item.status == "draft" || item.status == "revision_requested" {
                        Button("编辑并提交审核") {
                            Task {
                                do {
                                    selectedEditableSubmission = try await model.editableCommunityPost(postID: item.id)
                                    showingCommunityEditor = true
                                } catch { model.errorMessage = error.localizedDescription }
                            }
                        }
                        .buttonStyle(.bordered).tint(FDEhubTheme.gold)
                    }
                }
                .padding(14).frame(maxWidth: .infinity, alignment: .leading)
                .background(FDEhubTheme.surface).clipShape(RoundedRectangle(cornerRadius: 14))
            }
            Button { Task { await model.refreshMyCommunitySubmissions() } } label: {
                Label("刷新投稿状态", systemImage: "arrow.clockwise").frame(maxWidth: .infinity).padding(8)
            }
            .buttonStyle(.bordered).tint(FDEhubTheme.gold)
        }
    }

    private func submissionStatusTitle(_ status: String) -> String {
        switch status {
        case "draft": return "草稿"
        case "revision_requested": return "需要修改"
        case "in_review": return "审核中"
        case "published": return "已发布"
        case "rejected": return "未通过"
        default: return status
        }
    }

    private func metricCard(value: String, label: String) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(value).font(.title2.bold()).foregroundStyle(FDEhubTheme.gold).monospacedDigit()
            Text(label).font(.caption).foregroundStyle(FDEhubTheme.muted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(15).background(FDEhubTheme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 14))
    }
}

private struct CommunitySubmissionEditor: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss
    let existing: EditableCommunityPost?
    @State private var postType = "practice"
    @State private var title = ""
    @State private var topic = ""
    @State private var summary = ""
    @State private var bodyText = ""
    @State private var initialBodyText = ""
    @State private var blockType = "paragraph"
    @State private var blocks = [LexicalDraftBlock(type: "paragraph", text: "")]
    @State private var isSaving = false
    @State private var errorMessage: String?

    private var isValid: Bool {
        (8...120).contains(title.trimmingCharacters(in: .whitespacesAndNewlines).count) &&
        (2...80).contains(topic.trimmingCharacters(in: .whitespacesAndNewlines).count) &&
        (20...500).contains(summary.trimmingCharacters(in: .whitespacesAndNewlines).count) &&
        (20...12000).contains(blocks.map { $0.text }.joined().trimmingCharacters(in: .whitespacesAndNewlines).count)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("投稿类型") {
                    Picker("类型", selection: $postType) {
                        Text("实践分享").tag("practice")
                        Text("技术讨论").tag("discussion")
                        Text("案例复盘").tag("case")
                        Text("资源分享").tag("resource")
                    }
                }
                Section("内容信息") {
                    TextField("标题（8–120字）", text: $title)
                    TextField("所属话题（2–80字）", text: $topic)
                    TextField("摘要（20–500字）", text: $summary, axis: .vertical).lineLimit(2...4)
                }
                Section("正文编辑器") {
                    ForEach($blocks) { $block in
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                Text("内容块").font(.caption.bold()).foregroundStyle(FDEhubTheme.muted)
                                Spacer()
                                if blocks.count > 1 {
                                    Button("删除") { blocks.removeAll { $0.id == block.wrappedValue.id } }
                                        .font(.caption).foregroundStyle(FDEhubTheme.danger)
                                }
                            }
                            Picker("内容块类型", selection: $block.type) {
                                Text("普通段落").tag("paragraph")
                                Text("二级标题").tag("heading")
                                Text("引用").tag("quote")
                                Text("项目列表").tag("list")
                                Text("代码块").tag("code")
                            }.pickerStyle(.menu)
                            TextEditor(text: $block.text)
                                .frame(minHeight: 120)
                                .scrollContentBackground(.hidden)
                                .padding(8)
                                .background(FDEhubTheme.surface)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                        .padding(.vertical, 6)
                    }
                    Button {
                        guard blocks.count < 30 else { return }
                        blocks.append(LexicalDraftBlock(type: "paragraph", text: ""))
                    } label: {
                        Label("添加内容块", systemImage: "plus.circle")
                    }
                    .disabled(blocks.count >= 30)
                    Text("一篇投稿可混合多个段落、标题、引用、列表和代码块；暂不支持图片及嵌入内容。")
                        .font(.caption).foregroundStyle(FDEhubTheme.muted)
                }
                if let errorMessage {
                    Section { Text(errorMessage).foregroundStyle(FDEhubTheme.danger) }
                }
            }
            .scrollContentBackground(.hidden)
            .background(FDEhubTheme.background)
            .navigationTitle(existing == nil ? "发布社区投稿" : "编辑社区投稿")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("取消") { dismiss() }.disabled(isSaving)
                }
                if existing == nil {
                    ToolbarItem(placement: .bottomBar) {
                        Button("保存草稿") { Task { await saveDraft() } }
                            .disabled(!isValid || isSaving)
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(existing == nil ? "提交审核" : "重新提交") { Task { await submit() } }
                        .disabled(!isValid || isSaving)
                }
            }
            .onAppear {
                guard let existing else { return }
                postType = existing.postType
                title = existing.title
                topic = existing.topic
                summary = existing.summary
                bodyText = existing.bodyText
                initialBodyText = existing.bodyText
                blockType = "paragraph"
                blocks = [LexicalDraftBlock(type: "paragraph", text: existing.bodyText)]
            }
        }
    }

    private func saveDraft() async {
        isSaving = true
        defer { isSaving = false }
        do {
            try await model.saveCommunityDraft(postType: postType, title: title, topic: topic, summary: summary, bodyText: blocks.map { $0.text }.joined(separator: "\n"), blockType: blockType, blocks: blocks)
            dismiss()
        } catch { errorMessage = error.localizedDescription }
    }

    private func submit() async {
        isSaving = true
        defer { isSaving = false }
        do {
            if let existing {
                try await model.resubmitCommunityPost(postID: existing.id, postType: postType, title: title, topic: topic, summary: summary, bodyText: blocks.map { $0.text }.joined(separator: "\n"), blockType: blockType, preservedBody: blocks.map { $0.text }.joined() == initialBodyText ? existing.body : nil, blocks: blocks)
            } else {
                try await model.submitCommunityPost(postType: postType, title: title, topic: topic, summary: summary, bodyText: blocks.map { $0.text }.joined(separator: "\n"), blocks: blocks)
            }
            dismiss()
        } catch { errorMessage = error.localizedDescription }
    }
}

private struct MemberProfileEditor: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss
    let profile: MemberProfile?
    @State private var displayName = ""
    @State private var jobTitle = ""
    @State private var bio = ""
    @State private var focusAreas: Set<String> = []
    private struct FocusArea: Identifiable {
        let id: String
        let title: String
    }
    private let options = [
        FocusArea(id: "agent", title: "智能体"),
        FocusArea(id: "integration", title: "系统集成"),
        FocusArea(id: "rag", title: "RAG"),
        FocusArea(id: "production", title: "生产交付"),
        FocusArea(id: "career", title: "职业发展")
    ]

    var body: some View {
        NavigationStack {
            Form {
                Section("基本资料") {
                    TextField("显示名称（2–80字）", text: $displayName)
                    TextField("职业 / 职位（最多120字）", text: $jobTitle)
                    TextField("个人简介（最多600字）", text: $bio, axis: .vertical).lineLimit(3...6)
                }
                Section("专业关注方向（最多5项）") {
                    ForEach(options) { option in
                        Toggle(option.title, isOn: Binding(
                            get: { focusAreas.contains(option.id) },
                            set: { enabled in
                                if enabled && focusAreas.count < 5 { focusAreas.insert(option.id) }
                                else { focusAreas.remove(option.id) }
                            }
                        ))
                    }
                }
            }
            .scrollContentBackground(.hidden)
            .background(FDEhubTheme.background)
            .navigationTitle("编辑个人资料")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("取消") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("保存") {
                        Task {
                            do {
                                try await model.updateMemberProfile(
                                    displayName: displayName, jobTitle: jobTitle,
                                    bio: bio, focusAreas: Array(focusAreas)
                                )
                                dismiss()
                            } catch {
                                model.errorMessage = error.localizedDescription
                            }
                        }
                    }
                    .disabled(displayName.trimmingCharacters(in: .whitespacesAndNewlines).count < 2)
                }
            }
            .onAppear {
                displayName = profile?.displayName ?? model.displayName
                jobTitle = profile?.jobTitle ?? ""
                bio = profile?.bio ?? ""
                focusAreas = Set(profile?.focusAreas ?? [])
            }
        }
    }
}
