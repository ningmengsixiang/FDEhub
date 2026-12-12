import type { Where } from 'payload'
import {
  prototypeCaseCatalog,
  prototypePlaybookCatalog,
  prototypeResourceCatalog,
} from './prototype-catalog'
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
  prototypePrinciple?: string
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

function getPrototypeDetail(section: PublicSection, slug: string): PublicDetail | null {
  if (section === 'delivery') {
    const item = prototypeCaseCatalog[slug as keyof typeof prototypeCaseCatalog]
    if (!item) return null
    return {
      id: 'prototype-' + slug,
      slug,
      title: item.title,
      summary: item.summary,
      caseKind: item.category.includes('SIMULATED') ? 'simulated' : 'reference_analysis',
      industry: item.meta,
      prototypeEyebrow: item.category,
      prototypeMeta: item.meta,
      prototypeSections: item.sections.map(([heading, body]) => ({ heading, body })),
    }
  }

  if (section === 'engineering') {
    if (slug === 'agent-production') {
      return {
        id: 'prototype-agent-production',
        slug,
        title: '企业级 AI Agent 部署实战指南',
        summary: '从一个可验证的业务问题出发，设计边界清晰、可评测、可观测、可回滚的 Agent 系统，让原型能力真正进入生产环境。',
        scope: '适用于从 PoC 走向企业生产环境的 AI Agent 项目。',
        prototypeEyebrow: 'ENGINEERING PLAYBOOK · AI AGENT',
        prototypeMeta: 'FDE Engineering Team · 阅读约 12 分钟 · 实践指南 V1.0',
        prototypePrinciple: '不要从“选择哪个模型”开始，而要从“Agent 应当完成哪项业务任务、在什么边界内完成、如何证明它完成得足够好”开始。',
        prototypeSections: [
          { heading: '01 · 定义任务边界与成功指标', body: '明确 Agent 面向的用户、触发条件、输入输出、允许执行的动作，以及必须交给人工处理的情况。把抽象目标转化为可以验证的业务指标，例如任务完成率、人工接管率、处理时长、错误成本和用户满意度。', items: ['明确任务范围与禁止事项', '定义正常路径、异常路径和人工升级条件', '建立覆盖真实场景的基准测试集'] },
          { heading: '02 · 设计可控的系统架构', body: '将模型推理、编排逻辑、工具连接器、知识检索、状态存储和观测能力解耦。关键业务规则不应只存在于提示词中；权限校验、数据访问和高风险动作应由确定性的服务层负责。', items: ['交互与编排层：负责意图识别、任务规划、状态推进和错误处理。', '工具与知识层：通过明确契约访问企业 API、数据库、检索服务和业务系统。', '治理与运行层：实施身份权限、审计日志、限流、监控、成本统计和回滚机制。'] },
          { heading: '03 · 建立工具契约与权限边界', body: '每个工具都应定义用途、参数 schema、返回结构、超时、重试、幂等性和失败语义。按最小权限原则授予访问范围，对写入、删除、付款、外发等高影响动作设置人工确认或审批。' },
          { heading: '04 · 建立持续评测闭环', body: '评测不应只看模型回答是否流畅，还要检查任务结果是否正确、工具是否调用得当、权限是否越界、输出是否符合业务约束。将离线基准、回归测试、线上反馈与人工抽检结合起来。', items: ['任务成功率与关键步骤正确率', '工具调用准确率、参数有效率与失败恢复率', '越权拦截率、敏感数据泄露风险和拒绝策略有效性', '延迟、Token 消耗、单位任务成本和人工接管率'] },
          { heading: '05 · 上线前的生产准备', body: '采用分阶段发布：内部验证、小流量试点、有限业务范围、逐步扩容。上线前准备监控面板、告警阈值、降级策略、回滚方案、值班责任和用户反馈通道。' },
          { heading: '06 · 上线检查清单', items: ['任务范围、成功指标和人工升级规则已确认', '工具 schema、超时、重试与幂等策略已验证', '身份权限、密钥管理和审计日志已配置', '离线评测集与回归测试已建立', '监控、告警、降级与回滚路径已演练', '业务负责人、技术负责人和运维责任已明确'] },
          { heading: '下一步', body: '从一个范围明确、价值可测量的业务任务开始，完成端到端试点，再根据评测结果逐步扩大自主执行范围。' },
        ],
      }
    }
    const item = prototypePlaybookCatalog[slug as keyof typeof prototypePlaybookCatalog]
    if (!item) return null
    return {
      id: 'prototype-' + slug,
      slug,
      title: item.title,
      summary: item.summary,
      scope: item.level,
      prototypeEyebrow: item.category,
      prototypeMeta: item.level + ' · ' + item.reading,
      prototypePrinciple: item.principle,
      prototypeSections: item.sections.map(([heading, body]) => ({ heading, body })),
    }
  }

  if (section === 'resources') {
    const item = prototypeResourceCatalog[slug as keyof typeof prototypeResourceCatalog]
    if (!item) return null
    return {
      id: 'prototype-' + slug,
      slug,
      title: item.title,
      summary: item.summary,
      resourceKind: item.type.toLowerCase().replaceAll(' ', '_'),
      licenseName: item.meta,
      versionLabel: '1.0',
      prototypeEyebrow: item.type,
      prototypeMeta: item.meta,
      prototypeSections: item.body.map(([heading, body]) => ({ heading, body, code: true })),
    }
  }

  return null
}

export async function getPublicDetail(
  section: PublicSection,
  slug: string,
): Promise<PublicDetail | null> {
  const payload = await getPayloadClient()
  const clauses: Where[] = [{ slug: { equals: slug } }]

  if (section === 'community') {
    clauses.push(
      { status: { equals: 'published' } },
      { publishedAt: { less_than_equal: new Date().toISOString() } },
    )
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
    || getPrototypeDetail(section, slug)
}
