# 10｜安全、非功能需求、QA 与验收

## 安全
HTTPS/HSTS/CSP/CSRF；成熟密码哈希；refresh token 哈希、轮换、撤销；服务端认证、对象归属和 RBAC；管理端 MFA；上传 MIME/签名/大小/扫描；外链协议白名单；速率限制；依赖/密钥扫描；审计日志。日志和分析不得记录密码、令牌、邮箱全文或私有正文。

## 隐私与版权
最小化采集；明确隐私政策和同意；用户可管理资料公开范围、注销和数据请求。课程、图片、视频和资源必须有授权。案例标注真实/匿名化/模拟。内容更正保留修订记录。推送只携带必要路由信息。

## 性能目标
Web 公开页真实用户 P75：LCP ≤2.5s、INP ≤200ms、CLS ≤0.1。API 初始目标 P95：公开读 ≤500ms、普通写 ≤800ms（不含视频上传/转码）。原生冷启动、滚动、图片和视频启动在真实设备建立基线后设预算。列表分页；公开内容缓存；私有数据禁止公共缓存。

## 可访问性/兼容
Web 键盘和屏幕阅读器；iOS VoiceOver、Dynamic Type、Reduce Motion；Android TalkBack、字体缩放、系统深色模式。Web 主流浏览器；iOS/Android 最低版本在初始化 ADR 锁定。颜色不能作为唯一状态表达。

## 测试层级
Unit、Integration、API Contract/OpenAPI、Playwright Web E2E、XCTest/XCUITest、JUnit/Compose UI Test、视觉回归、安全扫描、真实设备测试。

## 核心验收
| ID | 验收条件 |
|---|---|
| QA-AUTH | 邮箱验证一次有效；会话安全；退出后私有 API 拒绝 |
| QA-HOME | 首页同时有行业资讯和工程实践，来源/时间/分类正确 |
| QA-VIDEO | 视频播放、断点续播、跨端进度一致 |
| QA-TEXT | 图文阅读和完成状态同步 |
| QA-EXTERNAL | 外链提示；打开不等于完成 |
| QA-FREE | V1.0 无购买/支付入口、支付 API、订单实体 |
| QA-COMMUNITY | 发布/评论/点赞/收藏/关注幂等，审核正确 |
| QA-TOOLS | 分类/场景筛选和外链状态正确 |
| QA-PROFILE | 自述、系统记录、平台验证区分 |
| QA-SYNC | 三端同账号资料、收藏、关注、学习进度一致 |
| QA-CMS | 后台主要菜单、字段、状态和审核提示为简体中文 |
| QA-SECURITY | 越权读写、草稿公开、上传绕过均失败 |
| QA-BRAND | 日夜主题、Logo、品牌 Token 符合规范 |

## 发布门禁
P0 缺陷为零；lint/typecheck/build/unit/integration/contract/E2E 通过；数据库迁移审查；三端关键流程冒烟；中文 CMS 验收；隐私、安全、备份恢复检查。失败先修复，不得把未验证任务标记完成。API 必须向后兼容已发布 App 版本。
