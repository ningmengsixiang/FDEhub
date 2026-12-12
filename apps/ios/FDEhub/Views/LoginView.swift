import SwiftUI

struct LoginView: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss
    @State private var email = ""
    @State private var password = ""

    var body: some View {
        ZStack {
            FDEhubTheme.background.ignoresSafeArea()
            VStack(alignment: .leading, spacing: 22) {
                Spacer()
                Text("FDEhub")
                    .font(.system(size: 38, weight: .bold, design: .rounded))
                    .foregroundStyle(FDEhubTheme.gold)
                Text("把工程实践，变成可复用的能力。")
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(.white)
                Text("登录后继续学习课程、参与社区交流。")
                    .foregroundStyle(FDEhubTheme.muted)
                VStack(spacing: 14) {
                    TextField("邮箱", text: $email)
                        .textContentType(.emailAddress)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .fdehubInput()
                    SecureField("密码", text: $password)
                        .textContentType(.password)
                        .fdehubInput()
                    if let error = model.errorMessage {
                        Text(error).font(.footnote).foregroundStyle(FDEhubTheme.danger).frame(maxWidth: .infinity, alignment: .leading)
                    }
                    Button {
                        Task { await model.signIn(email: email, password: password) }
                    } label: {
                        HStack {
                            if model.isLoading { ProgressView().tint(.black) }
                            Text("登录 FDEhub").fontWeight(.bold)
                        }
                        .frame(maxWidth: .infinity).padding(.vertical, 15)
                        .background(FDEhubTheme.gold).foregroundStyle(.black).clipShape(RoundedRectangle(cornerRadius: 14))
                    }
                    .disabled(model.isLoading || email.isEmpty || password.isEmpty)
                    .opacity(email.isEmpty || password.isEmpty ? 0.6 : 1)
                }
                Spacer()
                Text("V1.0 · 邮箱注册与验证")
                    .font(.caption).foregroundStyle(FDEhubTheme.muted)
                    .frame(maxWidth: .infinity, alignment: .center)
            }
            .padding(24)
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("关闭") { dismiss() }
                    .foregroundStyle(FDEhubTheme.gold)
            }
        }
    }
}
