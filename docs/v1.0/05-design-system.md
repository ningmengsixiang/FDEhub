# 05｜UI/UX 与品牌规范（跨端强制）

## 1. 唯一品牌资产
以 prototype/DESIGN_SYSTEM.md、prototype/assets/site.css、fdehub-logo-day.svg、fdehub-logo-night.svg、fdehub-symbol.svg 为准。不得重绘或改变 Logo 比例。Web 原型是 Web 页面像素级还原依据；移动端遵循同一品牌 Token 和信息架构，但使用平台原生布局与交互。

## 2. 语义 Token
| Token | Dark | Light |
|---|---|---|
| background | #08090B | #F5F1EA |
| surface1 | #101114 | #F0E8DE |
| surface2 | #17181B | #FFFDF9 |
| surface3 | #202125 | #F2EAE0 |
| line | #2B2C30 | #DDD1C4 |
| lineStrong | #51483F | #BFB2A4 |
| accent | #FF9500 | #B65D00 |
| accentSoft | #FFB86B | #9D4D00 |
| text | #F3F3F5 | #201B16 |
| textSecondary | #B7B7BF | #655B50 |
| textMuted | #85858E | #81766B |

字体：Web Roboto + Noto Sans SC；iOS 系统 San Francisco/中文系统字体；Android Roboto/Noto CJK。布局基准与间距以现有 DESIGN_SYSTEM.md 为准。

## 3. 各端实现
- Web：沿用现有 Material Web Components 与 CSS Token；Material 3 是交互语法，不能覆盖黑金品牌视觉。
- iOS：SwiftUI 原生控件、NavigationStack、系统安全区/返回手势/键盘/状态栏；用 FDEhub Color/Shape/Type Token 做样式，不将 Android Material 控件照搬到 iOS。
- Android：Kotlin + Jetpack Compose，Material 3 官方 Compose 组件；以 FDEhub ColorScheme、Typography、Shapes 覆盖默认紫色主题。
- 不建设跨端 UI 组件库；只共享 Token 语义、图标资源、内容规范、API schema。

## 4. 主题与状态
支持跟随系统/浅色/深色；页面必须有 loading、empty、error、success、disabled、offline、unauthorized、unavailable 状态。对比度符合 WCAG 2.2 AA 适用要求；动画尊重 Reduce Motion/系统动画设置。

## 5. 原生体验
iOS 支持 Dynamic Type、VoiceOver、系统分享、通用链接。Android 支持字体缩放、TalkBack、系统分享、App Links、边缘到边缘与系统返回行为。触控目标符合平台推荐尺寸。

## 6. Web 还原
PC Web 必须逐页对照 prototype HTML，保持区块顺序、版式、标题换行、版心、卡片尺寸、间距、页头页脚、交互和日/夜主题。功能未接入时使用真实空状态，不得用虚假数据。新一级导航或改动原型必须先经产品确认。
