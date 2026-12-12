import SwiftUI

enum FDEhubTheme {
    static let background = Color(red: 0.035, green: 0.039, blue: 0.047)
    static let surface = Color(red: 0.075, green: 0.078, blue: 0.086)
    static let heroTop = Color(red: 0.16, green: 0.13, blue: 0.08)
    static let gold = Color(red: 0.85, green: 0.68, blue: 0.34)
    static let muted = Color(red: 0.63, green: 0.64, blue: 0.67)
    static let danger = Color(red: 0.95, green: 0.39, blue: 0.36)
}

extension View {
    func fdehubInput() -> some View {
        self.padding(14)
            .background(FDEhubTheme.surface)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).stroke(.white.opacity(0.09), lineWidth: 1))
            .foregroundStyle(.white)
    }
}

struct CourseCard: View {
    let course: Course
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(course.level ?? "FDE 学习").font(.caption.weight(.semibold)).foregroundStyle(FDEhubTheme.gold)
                Spacer()
                Text("免费").font(.caption.weight(.bold)).foregroundStyle(FDEhubTheme.gold)
            }
            Text(course.title).font(.headline).foregroundStyle(.white)
            if let summary = course.summary, !summary.isEmpty {
                Text(summary).font(.subheadline).foregroundStyle(FDEhubTheme.muted).lineLimit(3)
            }
            HStack(spacing: 14) {
                if let instructor = course.instructorName { Label(instructor, systemImage: "person") }
                if let duration = course.durationMinutes { Label("\(duration) 分钟", systemImage: "clock") }
            }
            .font(.caption).foregroundStyle(FDEhubTheme.muted)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(FDEhubTheme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(.white.opacity(0.07), lineWidth: 1))
    }
}

struct PostCard: View {
    let post: CommunityPost
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(post.topic ?? "社区分享").font(.caption.weight(.semibold)).foregroundStyle(FDEhubTheme.gold)
                Spacer()
                Text(post.author?.displayName ?? "FDEhub 会员").font(.caption).foregroundStyle(FDEhubTheme.muted)
            }
            Text(post.title).font(.headline).foregroundStyle(.white)
            if let summary = post.summary {
                Text(summary).font(.subheadline).foregroundStyle(FDEhubTheme.muted).lineLimit(3)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(FDEhubTheme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(.white.opacity(0.07), lineWidth: 1))
    }
}

struct EmptyContentView: View {
    let title: String
    let message: String
    var body: some View {
        VStack(spacing: 10) {
            Image(systemName: "sparkle").font(.system(size: 28)).foregroundStyle(FDEhubTheme.gold)
            Text(title).font(.headline).foregroundStyle(.white)
            Text(message).font(.subheadline).foregroundStyle(FDEhubTheme.muted).multilineTextAlignment(.center)
        }
        .padding(30)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(FDEhubTheme.background)
    }
}

private func sectionTitle(_ title: String, subtitle: String) -> some View {
    VStack(alignment: .leading, spacing: 4) {
        Text(title).font(.title3.bold()).foregroundStyle(.white)
        Text(subtitle).font(.caption).foregroundStyle(FDEhubTheme.muted)
    }
}
