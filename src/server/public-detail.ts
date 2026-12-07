import type { Where } from 'payload'
import { getPayloadClient } from './get-payload'

export type PublicSection = 'academy' | 'engineering' | 'delivery' | 'resources' | 'community'

export type PrototypeSection = {
  heading: string
  body?: string
  items?: string[]
  code?: boolean
}

export type PublicDetail = {
  id: string | number
  title: string
  slug?: string
  summary?: string
  excerpt?: string
  body?: unknown
  problem?: unknown
  solution?: unknown
  implementation?: unknown
  steps?: Array<Record<string, unknown>>
  risks?: Array<Record<string, unknown>>
  prerequisites?: Array<Record<string, unknown>>
  outcomes?: Array<Record<string, unknown>>
  scope?: string
  industry?: string
  caseKind?: string
  resourceKind?: string
  sourceUrl?: string
  versionLabel?: string
  licenseName?: string
  licenseStatus?: string
  securityReviewedAt?: string
  downloadable?: boolean
  author?: unknown
  publishedAt?: string
  prototypeSections?: PrototypeSection[]
  prototypeMeta?: string
  prototypeEyebrow?: string
}

function collectionFor(section: PublicSection) {
  const map = {
    academy: 'content',
    engineering: 'playbooks',
    delivery: 'cases',
    resources: 'resources',
    community: 'community-posts',
  } as const
  return map[section]
}

const prototypeCases: Record<string, PublicDetail> = {
  'enterprise-knowledge-agent': {
    id: 'prototype-enterprise-knowledge-agent',
    slug: 'enterprise-knowledge-agent',
    title: '企业内部知识问答 Agent',
    summary: '为员工提供统一、可追溯的内部知识入口，降低跨部门查找制度、流程与产品资料的时间成本。',
    caseKind: 'simulated',
    industry: '企业知识管理',
    prototypeEyebrow: 'SIMULATED CASE · RAG / AGENT / SECURITY',
    prototypeMeta: '场景：企业知识管理 · 方案：RAG + 权限过滤 + Agent 工具 · 类型：模拟案例',
    prototypeSections: [
      { heading: '业务背景', body: '企业知识分散在文档库、业务系统和团队协作空间中。员工需要在多个入口中查找信息，知识版本不一致，且不同岗位对资料有不同访问权限。' },
      { heading: '核心问题', body: '知识来源缺少统一治理；检索结果难以评估；回答缺少出处；权限过滤与内容安全容易被忽略。' },
      { heading: '方案设计', body: '建立数据源连接与元数据治理流程；按文档结构进行切分与索引；在检索阶段执行用户身份与数据权限过滤；回答附带引用来源；对需要执行操作的请求再通过受控工具接入企业系统。' },
      { heading: '实施路径', body: '先选取一个部门和少量高价值知识域开展试点；建立代表性问题集；对检索召回、答案忠实度、引用完整性和权限隔离进行评测；通过小流量试运行后逐步扩展知识范围。' },
      { heading: '验收指标', body: '检索命中率、回答引用覆盖率、答案正确性抽检、无权限资料拦截率、人工转接率、用户任务完成时间。' },
      { heading: '风险与复盘', body: '重点关注过期文档、重复版本、越权检索、提示注入和答案幻觉。要提供“不知道/需要确认”的退出路径，并建立内容负责人和定期更新机制。' },
    ],
  },
  'operations-agent-workflow': {
    id: 'prototype-operations-agent-workflow',
    slug: 'operations-agent-workflow',
    title: '将重复业务流程转化为 Agent 工作流',
    summary: '把高频、规则相对清晰的重复任务转化为可审计的半自动工作流，在效率提升与人工控制之间取得平衡。',
    caseKind: 'reference_analysis',
    industry: '企业运营',
    prototypeEyebrow: 'REFERENCE ANALYSIS · WORKFLOW / API / HUMAN REVIEW',
    prototypeMeta: '场景：运营流程自动化 · 方案：工作流编排 + 工具契约 + 人工审核 · 类型：参考分析',
    prototypeSections: [
      { heading: '业务背景', body: '团队重复处理信息收集、分类、系统录入和状态通知等任务。流程跨多个系统，操作步骤明确，但存在异常输入与需要判断的边界情况。' },
      { heading: '核心问题', body: '自动化脚本缺少上下文理解；纯 Agent 自主执行存在不可预测风险；系统间操作需要可追踪和可恢复。' },
      { heading: '方案设计', body: '将任务拆分为可验证节点：输入校验、信息抽取、规则判断、工具执行、结果复核和通知。每个节点记录输入、输出、状态及错误信息。' },
      { heading: '实施路径', body: '先运行只读模式；将 Agent 建议与人工结果对比；验证稳定后开放低风险写操作；高影响动作始终保留审批或二次确认。' },
      { heading: '验收指标', body: '端到端完成率、字段抽取准确率、工具调用成功率、人工复核比例、失败恢复时间及单任务成本。' },
      { heading: '风险与复盘', body: '通过幂等键、防重复提交、超时控制、重试上限和人工回退机制降低自动化风险。' },
    ],
  },
  'legacy-system-integration': {
    id: 'prototype-legacy-system-integration',
    slug: 'legacy-system-integration',
    title: '连接企业遗留系统与现代 AI 应用',
    summary: '在不一次性替换核心系统的前提下，为 AI 应用建立可靠、可治理的企业服务接入层。',
    caseKind: 'reference_analysis',
    industry: '企业系统集成',
    prototypeEyebrow: 'ARCHITECTURE EXAMPLE · ENTERPRISE INTEGRATION',
    prototypeMeta: '场景：企业系统集成 · 方案：API 适配层 + 身份权限 + 审计 · 类型：架构示例',
    prototypeSections: [
      { heading: '业务背景', body: '企业核心数据分布在 ERP、CRM、工单和自建系统中。新 AI 应用需要获得上下文，但核心系统难以直接改造。' },
      { heading: '核心问题', body: '接口协议与数据模型不一致；部分系统缺乏现代鉴权；历史接口稳定性和限流能力不足。' },
      { heading: '方案设计', body: '建立统一集成层，对外暴露稳定 API；在适配层处理协议转换、数据映射、身份传递、审计和错误标准化；采用最小权限和按业务域隔离的连接器。' },
      { heading: '实施路径', body: '先做系统盘点与数据分类；挑选低风险只读场景；建立 API 契约与沙箱测试；分批开放写操作，并制定回滚与故障降级策略。' },
      { heading: '验收指标', body: '接口可用性、P95 延迟、数据映射准确率、身份透传正确率、审计覆盖率和故障恢复时间。' },
      { heading: '风险与复盘', body: '防止集成层演变为新的单体；对遗留系统的脆弱依赖设置熔断、缓存与隔离策略。' },
    ],
  },
  'field-service-assistant': {
    id: 'prototype-field-service-assistant',
    slug: 'field-service-assistant',
    title: '面向现场服务团队的智能知识助手',
    summary: '将现场 SOP、设备资料与工单信息整合，为一线人员提供移动端可用、来源可追溯的辅助查询。',
    caseKind: 'simulated',
    industry: '现场服务',
    prototypeEyebrow: 'SIMULATED CASE · MOBILE / SEARCH / FIELD SERVICE',
    prototypeMeta: '场景：现场服务 · 方案：移动端知识助手 + 混合检索 · 类型：模拟案例',
    prototypeSections: [
      { heading: '业务背景', body: '现场工程师需要在设备旁快速查询维护手册、故障码、作业规范和历史工单，网络环境与操作时间都存在限制。' },
      { heading: '核心问题', body: '资料格式不统一、检索链路过长、设备型号相似导致误查，现场网络不稳定。' },
      { heading: '方案设计', body: '以设备型号、序列号和工单上下文作为检索过滤条件；将关键 SOP 结构化；为回答显示文档版本与章节来源；缓存高频资料并保留离线可读能力。' },
      { heading: '实施路径', body: '从单一设备族和常见故障场景开始；与现场人员共同标注高频问题；在真实移动设备上测试网络切换、扫码和可读性。' },
      { heading: '验收指标', body: '首屏检索耗时、资料命中率、步骤引用完整性、现场任务完成时长、错误型号拦截率和用户反馈。' },
      { heading: '风险与复盘', body: '对涉及人身安全、停机和高风险操作的建议增加明确警示与专业人员确认，不允许模型自行替代安全规程。' },
    ],
  },
}

const prototypePlaybooks: Record<string, PublicDetail> = {
  'agent-production': {
    id: 'prototype-agent-production',
    slug: 'agent-production',
    title: '企业级 AI Agent 部署实战指南',
    summary: '从一个可验证的业务问题出发，设计边界清晰、可评测、可观测、可回滚的 Agent 系统，让原型能力真正进入生产环境。',
    scope: '适用于从 PoC 走向企业生产环境的 AI Agent 项目。',
    prototypeEyebrow: 'ENGINEERING PLAYBOOK · AI AGENT',
    prototypeMeta: 'FDE Engineering Team · 阅读约 12 分钟 · 实践指南 V1.0',
    prototypeSections: [
      { heading: '01 · 定义任务边界与成功指标', body: '明确 Agent 面向的用户、触发条件、输入输出、允许执行的动作，以及必须交给人工处理的情况。把抽象目标转化为可以验证的业务指标，例如任务完成率、人工接管率、处理时长、错误成本和用户满意度。', items: ['明确任务范围与禁止事项', '定义正常路径、异常路径和人工升级条件', '建立覆盖真实场景的基准测试集'] },
      { heading: '02 · 设计可控的系统架构', body: '将模型推理、编排逻辑、工具连接器、知识检索、状态存储和观测能力解耦。关键业务规则不应只存在于提示词中；权限校验、数据访问和高风险动作应由确定性的服务层负责。', items: ['交互与编排层：负责意图识别、任务规划、状态推进和错误处理。', '工具与知识层：通过明确契约访问企业 API、数据库、检索服务和业务系统。', '治理与运行层：实施身份权限、审计日志、限流、监控、成本统计和回滚机制。'] },
      { heading: '03 · 建立工具契约与权限边界', body: '每个工具都应定义用途、参数 schema、返回结构、超时、重试、幂等性和失败语义。按最小权限原则授予访问范围，对写入、删除、付款、外发等高影响动作设置人工确认或审批。' },
      { heading: '04 · 建立持续评测闭环', body: '评测不应只看模型回答是否流畅，还要检查任务结果是否正确、工具是否调用得当、权限是否越界、输出是否符合业务约束。将离线基准、回归测试、线上反馈与人工抽检结合起来。', items: ['任务成功率与关键步骤正确率', '工具调用准确率、参数有效率与失败恢复率', '越权拦截率、敏感数据泄露风险和拒绝策略有效性', '延迟、Token 消耗、单位任务成本和人工接管率'] },
      { heading: '05 · 上线前的生产准备', body: '采用分阶段发布：内部验证、小流量试点、有限业务范围、逐步扩容。上线前准备监控面板、告警阈值、降级策略、回滚方案、值班责任和用户反馈通道。' },
      { heading: '06 · 上线检查清单', items: ['任务范围、成功指标和人工升级规则已确认', '工具 schema、超时、重试与幂等策略已验证', '身份权限、密钥管理和审计日志已配置', '离线评测集与回归测试已建立', '监控、告警、降级与回滚路径已演练', '业务负责人、技术负责人和运维责任已明确'] },
      { heading: '下一步', body: '从一个范围明确、价值可测量的业务任务开始，完成端到端试点，再根据评测结果逐步扩大自主执行范围。' },
    ],
  },
}

const prototypeResources: Record<string, PublicDetail> = {
  'fde-discovery-checklist': {
    id: 'prototype-fde-discovery-checklist',
    slug: 'fde-discovery-checklist',
    title: 'FDE 项目发现清单',
    summary: '用于客户访谈与项目启动阶段，系统梳理业务目标、流程现状、问题假设、价值指标和实施约束。',
    resourceKind: 'template',
    versionLabel: '1.0',
    licenseName: '示例 V1.0 · Markdown 模板',
    prototypeEyebrow: 'PROJECT TEMPLATE',
    prototypeMeta: '版本：示例 V1.0 · 格式：Markdown · 适用阶段：Discovery',
    prototypeSections: [
      { heading: '01 · 项目背景', body: '客户 / 部门：\n业务负责人：\n核心业务流程：\n当前系统与数据来源：', code: true },
      { heading: '02 · 问题定义', body: '目标用户是谁？\n当前任务如何完成？\n主要痛点与发生频率？\n问题带来的时间、成本或质量影响？', code: true },
      { heading: '03 · 成功指标', body: '业务结果指标：\n基准值与目标值：\n验证周期：\n数据采集方式：', code: true },
      { heading: '04 · 范围与约束', body: '包含范围：\n明确不做的事项：\n安全与合规约束：\n依赖系统 / 团队：', code: true },
      { heading: '05 · 风险与下一步', body: '关键假设：\n主要风险：\n待确认问题：\n负责人及下一步行动：', code: true },
    ],
  },
  'agent-production-checklist': {
    id: 'prototype-agent-production-checklist',
    slug: 'agent-production-checklist',
    title: 'AI Agent 上线前检查表',
    summary: '覆盖工具权限、密钥、安全策略、模型评测、运行监控、成本管理、人工升级和回滚预案。',
    resourceKind: 'checklist',
    versionLabel: '1.0',
    licenseName: '示例 V1.0 · Markdown 检查清单',
    prototypeEyebrow: 'PRODUCTION CHECKLIST',
    prototypeMeta: '版本：示例 V1.0 · 格式：Markdown · 适用阶段：Production Readiness',
    prototypeSections: [
      { heading: '任务与边界', body: '[ ] 任务范围和禁止事项已定义\n[ ] 正常、异常和人工升级路径已覆盖\n[ ] 成功指标和验收阈值已明确', code: true },
      { heading: '工具与数据', body: '[ ] 工具 schema 已版本化\n[ ] 最小权限和身份透传已验证\n[ ] 高影响操作具备人工确认\n[ ] 密钥不写入提示词或客户端', code: true },
      { heading: '评测与安全', body: '[ ] 离线基准集和回归集已建立\n[ ] 工具调用和输出格式已评测\n[ ] 提示注入与数据泄露风险已测试\n[ ] 越权访问与敏感数据已验证', code: true },
      { heading: '运行与恢复', body: '[ ] 日志、指标、追踪和告警已配置\n[ ] 速率限制、超时和重试上限已设置\n[ ] 降级、暂停和回滚流程已演练\n[ ] 值班责任和事故升级方式已明确', code: true },
    ],
  },
  'docker-deployment-template': {
    id: 'prototype-docker-deployment-template',
    slug: 'docker-deployment-template',
    title: 'Docker 部署参考模板',
    summary: '提供容器化交付的最小结构示例，覆盖健康检查、环境变量、日志输出和资源限制。',
    resourceKind: 'template',
    versionLabel: '1.0',
    licenseName: '示例 V1.0 · Markdown / YAML 示例',
    prototypeMeta: '版本：示例 V1.0 · 格式：Markdown / YAML 示例 · 适用阶段：Deploy',
    prototypeSections: [
      { heading: '建议目录', body: 'app/\n  Dockerfile\n  docker-compose.yml\n  .env.example\n  healthcheck.sh\n  README.md', code: true },
      { heading: 'Dockerfile 示例', body: 'FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nENV PORT=8080\nEXPOSE 8080\nCMD ["python","-m","app"]', code: true },
      { heading: '部署检查', body: '配置非 root 用户；使用固定依赖版本；不要把密钥写入镜像；添加健康检查；限制 CPU / Memory；集中采集标准输出日志。' },
    ],
  },
  'agent-project-doc-template': {
    id: 'prototype-agent-project-doc-template',
    slug: 'agent-project-doc-template',
    title: 'Agent 项目文档模板',
    summary: '用于 Agent 项目从需求到运行的文档骨架，明确边界、工具契约、评测、安全和运维要求。',
    resourceKind: 'skill',
    versionLabel: '1.0',
    licenseName: '示例 V1.0 · Markdown 模板',
    prototypeMeta: '版本：示例 V1.0 · 格式：Markdown · 适用阶段：全生命周期',
    prototypeSections: [
      { heading: '文档目录', body: '01-PRD.md：目标用户、场景、范围、验收指标\n02-SYSTEM-DESIGN.md：组件、状态、数据流\n03-TOOL-CONTRACTS.md：工具 schema、权限、错误码\n04-EVALUATION.md：测试集、指标、门槛\n05-SECURITY.md：威胁模型、数据治理\n06-RUNBOOK.md：部署、监控、恢复', code: true },
      { heading: '文档治理', body: '每份文档必须包含负责人、版本、状态、更新时间和变更记录。关键约束应链接到实现与测试，避免文档与代码长期偏离。' },
    ],
  },
  'solution-review-template': {
    id: 'prototype-solution-review-template',
    slug: 'solution-review-template',
    title: '技术方案评审模板',
    summary: '记录问题背景、方案设计、替代方案、权衡取舍、风险与决策依据，帮助团队形成可追溯的架构决策。',
    resourceKind: 'template',
    versionLabel: '1.0',
    licenseName: '示例 V1.0 · Markdown 模板',
    prototypeMeta: '版本：示例 V1.0 · 格式：Markdown · 适用阶段：Solution Design',
    prototypeSections: [
      { heading: '决策背景', body: '问题与目标：\n约束条件：\n相关利益方：\n需要做出的决策：', code: true },
      { heading: '方案比较', body: '方案 A：优点 / 缺点 / 成本 / 风险\n方案 B：优点 / 缺点 / 成本 / 风险\n不做变更的影响：', code: true },
      { heading: '决策记录', body: '最终选择：\n关键理由：\n接受的风险：\n后续验证与回顾日期：', code: true },
    ],
  },
  'incident-postmortem-template': {
    id: 'prototype-incident-postmortem-template',
    slug: 'incident-postmortem-template',
    title: '生产故障复盘模板',
    summary: '结构化记录故障影响、时间线、检测方式、根因、恢复措施和预防动作，推动系统可靠性持续改进。',
    resourceKind: 'checklist',
    versionLabel: '1.0',
    licenseName: '示例 V1.0 · Markdown 模板',
    prototypeMeta: '版本：示例 V1.0 · 格式：Markdown · 适用阶段：Operate',
    prototypeSections: [
      { heading: '事件摘要', body: '事件编号：\n严重级别：\n影响服务与用户：\n开始 / 恢复时间：', code: true },
      { heading: '事件时间线', body: '发现时间与渠道：\n关键操作与状态变化：\n恢复时间与验证方式：', code: true },
      { heading: '根因与改进', body: '直接原因：\n促成因素：\n检测为何未提前发现：\n纠正措施 / 负责人 / 截止时间：', code: true },
    ],
  },
}

const prototypeDetails: Record<PublicSection, Record<string, PublicDetail>> = {
  academy: {},
  engineering: prototypePlaybooks,
  delivery: prototypeCases,
  resources: prototypeResources,
  community: {},
}

export async function getPublicDetail(
  section: PublicSection,
  slug: string,
): Promise<PublicDetail | null> {
  const payload = await getPayloadClient()
  const clauses: Where[] = [{ slug: { equals: slug } }]

  if (section === 'community') {
    clauses.push({ status: { equals: 'published' } })
  } else {
    clauses.push(
      { _status: { equals: 'published' } },
      { editorialStatus: { equals: 'published' } },
      { publishedAt: { less_than_equal: new Date().toISOString() } },
    )
  }

  if (section === 'delivery') {
    clauses.push({
      or: [
        { caseKind: { not_equals: 'real_authorized' } },
        {
          and: [
            { authorizationStatus: { equals: 'authorized' } },
            { redactionStatus: { equals: 'complete' } },
          ],
        },
      ],
    })
  }

  const result = await payload.find({
    collection: collectionFor(section),
    where: { and: clauses },
    limit: 1,
    depth: 2,
    overrideAccess: false,
  })

  return (result.docs[0] as unknown as PublicDetail | undefined)
    || prototypeDetails[section][slug]
    || null
}
