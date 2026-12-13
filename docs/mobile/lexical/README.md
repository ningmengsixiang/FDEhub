# Lexical V1 跨端共享契约

- Schema：`schema/community-lexical-v1.schema.json`
- Fixture：`fixtures/community-lexical-v1.json`
- 版本：`1.0.0`
- 适用端：Web 服务端、iOS、Android、HarmonyOS。

## 规则
1. 所有客户端以 fixture 中的有效文档作为序列化基准；非法文档用于负向测试。
2. 客户端不得自行放宽节点、字段、链接协议、长度或嵌套限制。
3. JSON Schema 用于跨端结构约束；服务端 `validateLexicalDocument` 是最终安全门禁，不能以客户端校验替代。
4. 变更字段或节点时新增 schema 次版本并同步 fixture、服务端测试和三端测试；破坏兼容的变化升级主版本。
5. 图片节点、媒体引用、HTML、表格、嵌入内容在 V1.0 仍禁用。
6. 每端至少执行：有效 fixture parse → model → serialize → server-compatible JSON；非法 fixture 必须在客户端拒绝或由服务端拒绝，禁止静默转成可执行内容。

## 已知差异
当前服务端校验器接受的字段集合比 schema 对各节点的约束更宽；schema 是客户端互操作契约，不改变服务端实际规则。
