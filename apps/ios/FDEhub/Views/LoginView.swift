import SwiftUI

struct LoginView: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss
    @State private var mode = "登录"
    @State private var email = ""
    @State private var displayName = ""
    @State private var password = ""
    @State private var passwordConfirm = ""
    @State private var token = ""
    @State private var acceptedTerms = false

    private let modes = ["登录", "注册", "验证邮箱", "找回密码", "重置密码"]

    var body: some View {
        ZStack {
            FDEhubTheme.background.ignoresSafeArea()
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("FDEhub")
                        .font(.system(size: 38, weight: .bold, design: .rounded))
                        .foregroundStyle(FDEhubTheme.gold)
                    Text("把工程实践，变成可复用的能力。")
                        .font(.title3.weight(.semibold)).foregroundStyle(.white)
                    Text("Web、iOS、Android 与鸿蒙共用同一会员账号。")
                        .foregroundStyle(FDEhubTheme.muted)
                    Picker("账号操作", selection: $mode) {
                        ForEach(modes, id: \.self) { Text($0).tag($0) }
                    }.pickerStyle(.menu)
                    if mode == "注册" || mode == "登录" || mode == "找回密码" {
                        TextField("邮箱", text: $email)
                            .textContentType(.emailAddress).keyboardType(.emailAddress)
                            .textInputAutocapitalization(.never).autocorrectionDisabled().fdehubInput()
                    }
                    if mode == "注册" {
                        TextField("显示名称（2–80 字）", text: $displayName).fdehubInput()
                    }
                    if mode == "验证邮箱" || mode == "重置密码" {
                        TextField(mode == "验证邮箱" ? "粘贴邮箱验证令牌" : "粘贴密码重置令牌", text: $token)
                            .textInputAutocapitalization(.never).autocorrectionDisabled().fdehubInput()
                    }
                    if mode == "登录" || mode == "注册" || mode == "重置密码" {
                        SecureField(mode == "登录" ? "密码" : "设置新密码（至少 12 位）", text: $password).fdehubInput()
                    }
                    if mode == "注册" || mode == "重置密码" {
                        SecureField("再次输入密码", text: $passwordConfirm).fdehubInput()
                    }
                    if mode == "注册" {
                        Toggle("我已阅读并同意服务条款与隐私政策", isOn: $acceptedTerms)
                            .tint(FDEhubTheme.gold).foregroundStyle(FDEhubTheme.muted)
                    }
                    if let error = model.errorMessage {
                        Text(error).font(.footnote).foregroundStyle(FDEhubTheme.danger)
                    }
                    if let info = model.infoMessage {
                        Text(info).font(.footnote).foregroundStyle(FDEhubTheme.gold)
                    }
                    Button {
                        Task {
                            switch mode {
                            case "登录":
                                await model.signIn(email: email, password: password)
                            case "注册":
                                guard password == passwordConfirm else {
                                    model.errorMessage = "两次输入的密码不一致。"; return
                                }
                                guard password.count >= 12, password.count <= 128 else {
                                    model.errorMessage = "密码长度需要 12–128 个字符。"; return
                                }
                                guard displayName.trimmingCharacters(in: .whitespacesAndNewlines).count >= 2 else {
                                    model.errorMessage = "显示名称至少需要 2 个字符。"; return
                                }
                                guard acceptedTerms else { model.errorMessage = "请先同意服务条款与隐私政策。"; return }
                                await model.register(email: email, password: password, displayName: displayName)
                                password = ""; passwordConfirm = ""
                            case "找回密码":
                                await model.requestPasswordReset(email: email)
                            case "验证邮箱":
                                await model.verifyEmail(token: token)
                            default:
                                guard password == passwordConfirm else {
                                    model.errorMessage = "两次输入的密码不一致。"; return
                                }
                                guard password.count >= 12, password.count <= 128 else {
                                    model.errorMessage = "密码长度需要 12–128 个字符。"; return
                                }
                                await model.resetPassword(token: token, password: password)
                                password = ""; passwordConfirm = ""
                            }
                        }
                    } label: {
                        HStack {
                            if model.isLoading { ProgressView().tint(.black) }
                            Text(mode == "登录" ? "登录 FDEhub" : mode == "注册" ? "注册并发送验证邮件" :
                                 mode == "找回密码" ? "发送重置邮件" : mode == "验证邮箱" ? "验证邮箱" : "重置密码")
                                .fontWeight(.bold)
                        }
                        .frame(maxWidth: .infinity).padding(.vertical, 15)
                        .background(FDEhubTheme.gold).foregroundStyle(.black)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                    }
                    .disabled(model.isLoading || !canSubmit)
                    Spacer(minLength: 24)
                    Text("V1.0 · 统一邮箱身份与学习记录")
                        .font(.caption).foregroundStyle(FDEhubTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .center)
                }.padding(24)
            }
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("关闭") { dismiss() }.foregroundStyle(FDEhubTheme.gold)
            }
        }
        .onChange(of: mode) { _, _ in model.errorMessage = nil; model.infoMessage = nil }
    }

    private var canSubmit: Bool {
        switch mode {
        case "登录": return !email.isEmpty && !password.isEmpty
        case "注册": return email.contains("@") && displayName.trimmingCharacters(in: .whitespacesAndNewlines).count >= 2 && password.count >= 12 && password == passwordConfirm && acceptedTerms
        case "找回密码": return email.contains("@")
        case "验证邮箱": return token.count >= 32
        default: return token.count >= 20 && password.count >= 12 && password == passwordConfirm
        }
    }
}
