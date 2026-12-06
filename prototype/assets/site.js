import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/checkbox/checkbox.js';
import '@material/web/chips/chip-set.js';
import '@material/web/chips/filter-chip.js';
import '@material/web/chips/assist-chip.js';

const root=document.documentElement;
try{const savedTheme=localStorage.getItem('fdehub_theme');if(savedTheme==='light'||savedTheme==='dark')root.dataset.theme=savedTheme;}catch{}
const themeButton=document.querySelector('[data-theme-toggle]');
function syncThemeButton(){if(!themeButton)return;const icon=themeButton.querySelector('.material-symbols-rounded');const dark=root.dataset.theme==='dark';if(icon)icon.textContent=dark?'light_mode':'dark_mode';themeButton.setAttribute('aria-label',dark?'切换到浅色主题':'切换到深色主题');}
syncThemeButton();
themeButton?.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('fdehub_theme',root.dataset.theme);}catch{}syncThemeButton();});
const mobileButton=document.querySelector('[data-mobile-toggle]');
mobileButton?.addEventListener('click',()=>{const menu=document.querySelector('[data-mobile-menu], [data-mobile-nav]');if(!menu)return;const open=menu.classList.toggle('open');mobileButton.setAttribute('aria-expanded',String(open));});
const items=[...document.querySelectorAll('.filter-item')];
let active='all';
function filter(){const q=(document.querySelector('#query')?.value||'').toLowerCase().trim();let visible=0;items.forEach(el=>{const matchTag=active==='all'||(el.dataset.tags||'').split(' ').includes(active);const matchText=!q||el.textContent.toLowerCase().includes(q);el.hidden=!(matchTag&&matchText);if(!el.hidden)visible++;});const empty=document.querySelector('[data-empty]');if(empty)empty.hidden=visible!==0;}
document.querySelectorAll('[data-filter]').forEach(chip=>chip.addEventListener('click',()=>{active=chip.dataset.filter;document.querySelectorAll('[data-filter]').forEach(c=>c.selected=c===chip);filter();}));
document.querySelector('#query')?.addEventListener('input',filter);
document.querySelector('#consult-form')?.addEventListener('submit',event=>{
  event.preventDefault();
  const status=document.querySelector('#form-status');
  const form=event.currentTarget;
  const data=new FormData(form);
  const consent=form.querySelector('#consent')?.checked;
  const email=String(data.get('email')||'').trim();
  const service=String(data.get('service')||'').trim();
  const message=String(data.get('message')||'').trim();
  if(!email||!service||message.length<10||!consent){status.textContent='请填写联系邮箱、咨询方向和至少 10 字的问题描述，并确认隐私说明。';return;}
  let requests=[];try{requests=JSON.parse(localStorage.getItem('fdehub_demo_consultations')||'[]');if(!Array.isArray(requests))requests=[];}catch{}
  requests.unshift({id:'consult-'+Date.now(),name:String(data.get('name')||'').trim(),email,service,message,createdAt:new Date().toISOString()});
  try{localStorage.setItem('fdehub_demo_consultations',JSON.stringify(requests.slice(0,20)));status.textContent='提交成功：咨询意向已记录在当前浏览器，可在我的工作台查看。此原型不会向服务器发送数据。';form.reset();}
  catch{status.textContent='当前浏览器无法保存本地演示数据，请检查浏览器存储权限。';}
});
document.querySelectorAll('[data-resource-action]').forEach(button=>button.addEventListener('click',()=>{const note=button.parentElement.querySelector('[data-resource-note]');if(note)note.hidden=!note.hidden;}));
document.querySelectorAll('form.search').forEach(form=>form.addEventListener('submit',event=>{
  event.preventDefault();
  const field=form.querySelector('md-outlined-text-field');
  if(!field)return;
  const query=field.value||'';
  const target=new URL(location.href);
  if(query)target.searchParams.set('q',query);else target.searchParams.delete('q');
  history.replaceState({},'',target);
  filter();
}));
const params=new URLSearchParams(location.search);const queryField=document.querySelector('#query');if(queryField&&params.get('q')){queryField.value=params.get('q');filter();}

/* Member join / profile demo interactions */
const memberForm=document.querySelector('#member-form');
const accessTabs=[...document.querySelectorAll('[data-access-mode]')];
const requestTitle=document.querySelector('#request-title');
const memberSubmit=memberForm?.querySelector('md-filled-button[type="submit"]');
let accessMode=new URLSearchParams(location.search).get('mode')==='profile'?'profile':'join';
function setAccessMode(mode){
  accessMode=mode==='profile'?'profile':'join';
  accessTabs.forEach(item=>item.classList.toggle('active',item.dataset.accessMode===accessMode));
  if(requestTitle)requestTitle.textContent=accessMode==='join'?'申请加入':'更新社区资料';
  if(memberSubmit)memberSubmit.textContent=accessMode==='join'?'提交申请':'保存资料（演示）';
}
accessTabs.forEach(tab=>tab.addEventListener('click',()=>setAccessMode(tab.dataset.accessMode)));
setAccessMode(accessMode);
memberForm?.addEventListener('submit',event=>{
  event.preventDefault();
  const status=document.querySelector('#member-status');
  const data=new FormData(memberForm);
  const consent=memberForm.querySelector('#member-consent')?.checked;
  if(!data.get('name')||!data.get('email')||!data.get('role')||!data.get('focus')||!consent){
    if(status)status.textContent='请补全必填资料，并确认页面说明。';
    return;
  }
  if(status)status.textContent=accessMode==='join'
    ?'申请已在本地演示中完成。当前原型未连接账户系统，信息没有发送或保存。'
    :'资料已在本地演示中校验完成。当前原型未连接账户系统，信息没有发送或保存。';
});


/* -------------------------------------------------------
   FDEhub local prototype data layer
   Browser-local demo only; replace with authenticated APIs
   and server persistence in the production application.
------------------------------------------------------- */
const STORAGE={
  bookmarks:'fdehub_demo_bookmarks',
  recent:'fdehub_demo_recent',
  posts:'fdehub_demo_posts'
};
function readStore(key,fallback=[]){
  try{const value=JSON.parse(localStorage.getItem(key)||'null');return Array.isArray(value)?value:fallback;}catch{return fallback;}
}
function writeStore(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
function safeText(node,value){if(node)node.textContent=value??'';}
function slugId(value){return String(value||'item').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'item';}
function currentPageRecord(){
  const path=location.pathname.split('/').pop()||'index.html';
  return {key:path+'|'+location.search,title:document.title.replace(/｜FDEhub.*/,''),url:path+location.search,visitedAt:new Date().toISOString()};
}
function saveRecentVisit(){
  if(location.pathname.endsWith('dashboard.html'))return;
  const record=currentPageRecord();
  const recent=readStore(STORAGE.recent,[]).filter(item=>item.key!==record.key);
  recent.unshift(record);writeStore(STORAGE.recent,recent.slice(0,12));
}
saveRecentVisit();

function bookmarkRecord(key,title,url,kind='内容'){
  return {key,title,url,kind,savedAt:new Date().toISOString()};
}
function isBookmarked(key){return readStore(STORAGE.bookmarks,[]).some(item=>item.key===key);}
function toggleBookmark(record){
  const list=readStore(STORAGE.bookmarks,[]);
  const exists=list.some(item=>item.key===record.key);
  const next=exists?list.filter(item=>item.key!==record.key):[record,...list];
  writeStore(STORAGE.bookmarks,next);
  return !exists;
}
function refreshBookmarkButtons(){
  document.querySelectorAll('[data-bookmark-key]').forEach(button=>{
    const active=isBookmarked(button.dataset.bookmarkKey);
    button.classList.toggle('is-saved',active);
    button.setAttribute('aria-pressed',String(active));
    button.innerHTML=active?'<span class="material-symbols-rounded">bookmark</span>已收藏':'<span class="material-symbols-rounded">bookmark_add</span>收藏';
  });
}
function addBookmarkControls(){
  const path=location.pathname.split('/').pop()||'';
  if(!['knowledge.html','playbooks.html','cases.html','resources.html'].includes(path))return;
  document.querySelectorAll('article.content-card.filter-item,article.content-card[data-case-id],article.content-card[data-resource-id]').forEach((card,index)=>{
    if(card.querySelector('[data-bookmark-key]'))return;
    const heading=card.querySelector('h2,h3');
    if(!heading)return;
    const title=heading.textContent.trim();
    const detail=card.querySelector('a.detail-link[href],a[href],md-outlined-button[href]');
    const url=detail?.getAttribute('href')||path;
    const key=card.dataset.caseId||card.dataset.resourceId||slugId(title);
    const action=document.createElement('button');
    action.type='button';action.className='bookmark-action';action.dataset.bookmarkKey=key;
    action.dataset.bookmarkTitle=title;action.dataset.bookmarkUrl=url;
    action.dataset.bookmarkKind=path==='cases.html'?'案例':path==='resources.html'?'资源':path==='playbooks.html'?'工程实践':'知识';
    card.appendChild(action);
  });
  refreshBookmarkButtons();
}
addBookmarkControls();

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-bookmark-key]');
  if(button){
    const isAdded=toggleBookmark(bookmarkRecord(
      button.dataset.bookmarkKey,
      button.dataset.bookmarkTitle,
      button.dataset.bookmarkUrl,
      button.dataset.bookmarkKind||'内容'
    ));
    refreshBookmarkButtons();
    button.setAttribute('aria-label',isAdded?'已加入收藏':'已取消收藏');
    return;
  }
  const currentButton=event.target.closest('[data-save-current]');
  if(currentButton){
    const params=new URLSearchParams(location.search);
    const key=params.get('id')||location.pathname.split('/').pop();
    const title=document.querySelector('#case-title,#resource-title')?.textContent||document.title;
    const kind=location.pathname.endsWith('case-detail.html')?'案例':'资源';
    const active=toggleBookmark(bookmarkRecord(key,title,location.pathname.split('/').pop()+location.search,kind));
    currentButton.textContent=active?'已收藏':'收藏内容';
    currentButton.classList.toggle('is-saved',active);
  }
});

function makeWorkspaceRow(item,options={}){
  const row=document.createElement('div');row.className='workspace-row';
  const main=document.createElement('div');main.className='workspace-row-main';
  const title=document.createElement('a');title.href=item.url||'#';title.textContent=item.title||'未命名内容';title.className='workspace-row-title';
  const meta=document.createElement('small');meta.textContent=[item.kind,item.visitedAt?new Date(item.visitedAt).toLocaleString():''].filter(Boolean).join(' · ');
  main.append(title,meta);row.append(main);
  if(options.removeKey){
    const remove=document.createElement('button');remove.type='button';remove.className='remove-action';remove.textContent='移除';
    remove.addEventListener('click',()=>{writeStore(STORAGE.bookmarks,readStore(STORAGE.bookmarks,[]).filter(entry=>entry.key!==options.removeKey));renderDashboard();});
    row.append(remove);
  }
  return row;
}
function renderDashboard(){
  const bookmarks=readStore(STORAGE.bookmarks,[]);
  const recent=readStore(STORAGE.recent,[]);
  const posts=readStore(STORAGE.posts,[]);
  const consultations=readStore('fdehub_demo_consultations',[]);
  safeText(document.querySelector('#metric-bookmarks'),bookmarks.length);
  safeText(document.querySelector('#metric-recent'),recent.length);
  safeText(document.querySelector('#metric-posts'),posts.length);
  const savedRoot=document.querySelector('#saved-list');
  if(savedRoot){
    savedRoot.replaceChildren();
    if(!bookmarks.length){const empty=document.createElement('div');empty.className='empty-state';empty.textContent='暂时还没有收藏。浏览内容时点击“收藏”，即可在此集中管理。';savedRoot.append(empty);}
    else bookmarks.forEach(item=>savedRoot.append(makeWorkspaceRow(item,{removeKey:item.key})));
  }
  const recentRoot=document.querySelector('#recent-list');
  if(recentRoot){
    recentRoot.replaceChildren();
    if(!recent.length){const empty=document.createElement('div');empty.className='empty-state';empty.textContent='还没有浏览记录。';recentRoot.append(empty);}
    else recent.slice(0,8).forEach(item=>recentRoot.append(makeWorkspaceRow(item)));
  }
  const consultRoot=document.querySelector('#consult-list');
  if(consultRoot){
    consultRoot.replaceChildren();
    if(!consultations.length){const empty=document.createElement('div');empty.className='empty-state';empty.textContent='尚无咨询记录。';consultRoot.append(empty);}
    else consultations.forEach(item=>consultRoot.append(makeWorkspaceRow({title:item.service+' · '+item.message.slice(0,72),url:'consulting.html',kind:'咨询意向',visitedAt:item.createdAt})));
  }
  const postsRoot=document.querySelector('#my-posts-list');
  if(postsRoot){
    postsRoot.replaceChildren();
    if(!posts.length){const empty=document.createElement('div');empty.className='empty-state';empty.textContent='尚无社区发布。';postsRoot.append(empty);}
    else posts.forEach(post=>{
      const row=makeWorkspaceRow({title:post.title,url:'community.html',kind:post.type,visitedAt:post.createdAt});
      const remove=document.createElement('button');remove.type='button';remove.className='remove-action';remove.textContent='删除';
      remove.addEventListener('click',()=>{writeStore(STORAGE.posts,readStore(STORAGE.posts,[]).filter(item=>item.id!==post.id));renderDashboard();});
      row.append(remove);postsRoot.append(row);
    });
  }
  const clearBookmarks=document.querySelector('[data-clear-bookmarks]');if(clearBookmarks)clearBookmarks.onclick=()=>{writeStore(STORAGE.bookmarks,[]);renderDashboard();};
  const clearHistory=document.querySelector('[data-clear-history]');if(clearHistory)clearHistory.onclick=()=>{writeStore(STORAGE.recent,[]);renderDashboard();};
}
renderDashboard();

function renderCommunityPosts(){
  const root=document.querySelector('#community-feed');
  if(!root)return;
  const posts=readStore(STORAGE.posts,[]);
  root.replaceChildren();
  if(!posts.length){const empty=document.createElement('div');empty.className='empty-state';empty.textContent='社区还没有本地演示发布，欢迎分享第一条经验。';root.append(empty);return;}
  posts.forEach(post=>{
    const card=document.createElement('article');card.className='community-post-card';
    const head=document.createElement('div');head.className='community-post-meta';
    const type=document.createElement('span');type.className='pill orange';type.textContent=post.type||'社区分享';
    const date=document.createElement('time');date.textContent=new Date(post.createdAt).toLocaleDateString();
    head.append(type,date);
    const title=document.createElement('h3');title.textContent=post.title;
    const summary=document.createElement('p');summary.textContent=post.summary;
    const topic=document.createElement('small');topic.textContent='主题：'+(post.topic||'未分类');
    card.append(head,title,summary,topic);root.append(card);
  });
}
renderCommunityPosts();

const postForm=document.querySelector('#community-post-form');
postForm?.addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(postForm);
  const confirmed=document.querySelector('#post-confirm')?.checked;
  const status=document.querySelector('#post-status');
  const type=data.get('type'),title=String(data.get('title')||'').trim(),topic=data.get('topic');
  const summary=String(data.get('summary')||'').trim(),body=String(data.get('body')||'').trim();
  if(!type||!title||!topic||summary.length<20||body.length<30||!confirmed){
    safeText(status,'请补全必填信息；摘要至少 20 字、正文至少 30 字，并确认内容规范。');return;
  }
  const posts=readStore(STORAGE.posts,[]);
  posts.unshift({id:'post-'+Date.now(),type,title,topic,summary,body,createdAt:new Date().toISOString()});
  if(!writeStore(STORAGE.posts,posts)){safeText(status,'当前浏览器无法写入本地存储，请检查浏览器隐私设置。');return;}
  safeText(status,'发布成功：内容已出现在当前浏览器的社区动态与个人工作台中。此操作不会上传到线上服务器。');
  postForm.reset();
});

const caseCatalog={
  'enterprise-knowledge-agent':{
    category:'SIMULATED CASE · RAG / AGENT / SECURITY',title:'企业内部知识问答 Agent',
    summary:'为员工提供统一、可追溯的内部知识入口，降低跨部门查找制度、流程与产品资料的时间成本。',
    meta:'场景：企业知识管理 · 方案：RAG + 权限过滤 + Agent 工具 · 类型：模拟案例',
    sections:[
      ['业务背景','企业知识分散在文档库、业务系统和团队协作空间中。员工需要在多个入口中查找信息，知识版本不一致，且不同岗位对资料有不同访问权限。'],
      ['核心问题','知识来源缺少统一治理；检索结果难以评估；回答缺少出处；权限过滤与内容安全容易被忽略。'],
      ['方案设计','建立数据源连接与元数据治理流程；按文档结构进行切分与索引；在检索阶段执行用户身份与数据权限过滤；回答附带引用来源；对需要执行操作的请求再通过受控工具接入企业系统。'],
      ['实施路径','先选取一个部门和少量高价值知识域开展试点；建立代表性问题集；对检索召回、答案忠实度、引用完整性和权限隔离进行评测；通过小流量试运行后逐步扩展知识范围。'],
      ['验收指标','检索命中率、回答引用覆盖率、答案正确性抽检、无权限资料拦截率、人工转接率、用户任务完成时间。'],
      ['风险与复盘','重点关注过期文档、重复版本、越权检索、提示注入和答案幻觉。要提供“不知道/需要确认”的退出路径，并建立内容负责人和定期更新机制。']
    ]
  },
  'operations-agent-workflow':{
    category:'REFERENCE ANALYSIS · WORKFLOW / API / HUMAN REVIEW',title:'将重复业务流程转化为 Agent 工作流',
    summary:'把高频、规则相对清晰的重复任务转化为可审计的半自动工作流，在效率提升与人工控制之间取得平衡。',
    meta:'场景：运营流程自动化 · 方案：工作流编排 + 工具契约 + 人工审核 · 类型：参考分析',
    sections:[
      ['业务背景','团队重复处理信息收集、分类、系统录入和状态通知等任务。流程跨多个系统，操作步骤明确，但存在异常输入与需要判断的边界情况。'],
      ['核心问题','自动化脚本缺少上下文理解；纯 Agent 自主执行存在不可预测风险；系统间操作需要可追踪和可恢复。'],
      ['方案设计','将任务拆分为可验证节点：输入校验、信息抽取、规则判断、工具执行、结果复核和通知。每个节点记录输入、输出、状态及错误信息。'],
      ['实施路径','先运行只读模式；将 Agent 建议与人工结果对比；验证稳定后开放低风险写操作；高影响动作始终保留审批或二次确认。'],
      ['验收指标','端到端完成率、字段抽取准确率、工具调用成功率、人工复核比例、失败恢复时间及单任务成本。'],
      ['风险与复盘','通过幂等键、防重复提交、超时控制、重试上限和人工回退机制降低自动化风险。']
    ]
  },
  'legacy-system-integration':{
    category:'ARCHITECTURE EXAMPLE · ENTERPRISE INTEGRATION',title:'连接企业遗留系统与现代 AI 应用',
    summary:'在不一次性替换核心系统的前提下，为 AI 应用建立可靠、可治理的企业服务接入层。',
    meta:'场景：企业系统集成 · 方案：API 适配层 + 身份权限 + 审计 · 类型：架构示例',
    sections:[
      ['业务背景','企业核心数据分布在 ERP、CRM、工单和自建系统中。新 AI 应用需要获得上下文，但核心系统难以直接改造。'],
      ['核心问题','接口协议与数据模型不一致；部分系统缺乏现代鉴权；历史接口稳定性和限流能力不足。'],
      ['方案设计','建立统一集成层，对外暴露稳定 API；在适配层处理协议转换、数据映射、身份传递、审计和错误标准化；采用最小权限和按业务域隔离的连接器。'],
      ['实施路径','先做系统盘点与数据分类；挑选低风险只读场景；建立 API 契约与沙箱测试；分批开放写操作，并制定回滚与故障降级策略。'],
      ['验收指标','接口可用性、P95 延迟、数据映射准确率、身份透传正确率、审计覆盖率和故障恢复时间。'],
      ['风险与复盘','防止集成层演变为新的单体；对遗留系统的脆弱依赖设置熔断、缓存与隔离策略。']
    ]
  },
  'field-service-assistant':{
    category:'SIMULATED CASE · MOBILE / SEARCH / FIELD SERVICE',title:'面向现场服务团队的智能知识助手',
    summary:'将现场 SOP、设备资料与工单信息整合，为一线人员提供移动端可用、来源可追溯的辅助查询。',
    meta:'场景：现场服务 · 方案：移动端知识助手 + 混合检索 · 类型：模拟案例',
    sections:[
      ['业务背景','现场工程师需要在设备旁快速查询维护手册、故障码、作业规范和历史工单，网络环境与操作时间都存在限制。'],
      ['核心问题','资料格式不统一、检索链路过长、设备型号相似导致误查，现场网络不稳定。'],
      ['方案设计','以设备型号、序列号和工单上下文作为检索过滤条件；将关键 SOP 结构化；为回答显示文档版本与章节来源；缓存高频资料并保留离线可读能力。'],
      ['实施路径','从单一设备族和常见故障场景开始；与现场人员共同标注高频问题；在真实移动设备上测试网络切换、扫码和可读性。'],
      ['验收指标','首屏检索耗时、资料命中率、步骤引用完整性、现场任务完成时长、错误型号拦截率和用户反馈。'],
      ['风险与复盘','对涉及人身安全、停机和高风险操作的建议增加明确警示与专业人员确认，不允许模型自行替代安全规程。']
    ]
  }
};
function renderCaseDetail(){
  const root=document.querySelector('#case-body');if(!root)return;
  const id=new URLSearchParams(location.search).get('id')||'enterprise-knowledge-agent';
  const data=caseCatalog[id]||caseCatalog['enterprise-knowledge-agent'];
  safeText(document.querySelector('#case-category'),data.category);
  safeText(document.querySelector('#case-title'),data.title);
  safeText(document.querySelector('#case-summary'),data.summary);
  safeText(document.querySelector('#case-meta'),data.meta);
  document.title=data.title+'｜FDEhub';
  root.replaceChildren();
  data.sections.forEach(([heading,body],index)=>{
    const h=document.createElement('h2');h.textContent=String(index+1).padStart(2,'0')+' · '+heading;
    const p=document.createElement('p');p.textContent=body;root.append(h,p);
  });
  const save=document.querySelector('[data-save-current]');if(save&&isBookmarked(id)){save.textContent='已收藏';save.classList.add('is-saved');}
}
renderCaseDetail();

const resourceCatalog={
  'fde-discovery-checklist':{
    type:'PROJECT TEMPLATE',title:'FDE 项目发现清单',summary:'用于客户访谈与项目启动阶段，系统梳理业务目标、流程现状、问题假设、价值指标和实施约束。',
    meta:'版本：示例 V1.0 · 格式：Markdown · 适用阶段：Discovery',
    body:[
      ['01 · 项目背景','客户 / 部门：\n业务负责人：\n核心业务流程：\n当前系统与数据来源：'],
      ['02 · 问题定义','目标用户是谁？\n当前任务如何完成？\n主要痛点与发生频率？\n问题带来的时间、成本或质量影响？'],
      ['03 · 成功指标','业务结果指标：\n基准值与目标值：\n验证周期：\n数据采集方式：'],
      ['04 · 范围与约束','包含范围：\n明确不做的事项：\n安全与合规约束：\n依赖系统 / 团队：'],
      ['05 · 风险与下一步','关键假设：\n主要风险：\n待确认问题：\n负责人及下一步行动：']
    ]
  },
  'agent-production-checklist':{
    type:'PRODUCTION CHECKLIST',title:'AI Agent 上线前检查表',summary:'覆盖工具权限、密钥、安全策略、模型评测、运行监控、成本管理、人工升级和回滚预案。',
    meta:'版本：示例 V1.0 · 格式：Markdown · 适用阶段：Production Readiness',
    body:[
      ['任务与边界','[ ] 任务范围和禁止事项已定义\n[ ] 正常、异常和人工升级路径已覆盖\n[ ] 成功指标和验收阈值已明确'],
      ['工具与数据','[ ] 工具 schema 已版本化\n[ ] 最小权限和身份透传已验证\n[ ] 高影响操作具备人工确认\n[ ] 密钥不写入提示词或客户端'],
      ['评测与安全','[ ] 离线基准集和回归集已建立\n[ ] 工具调用和输出格式已评测\n[ ] 提示注入与数据泄露风险已测试\n[ ] 越权访问与敏感数据已验证'],
      ['运行与恢复','[ ] 日志、指标、追踪和告警已配置\n[ ] 速率限制、超时和重试上限已设置\n[ ] 降级、暂停和回滚流程已演练\n[ ] 值班责任和事故升级方式已明确']
    ]
  },
  'docker-deployment-template':{
    type:'DEPLOYMENT TEMPLATE',title:'Docker 部署参考模板',summary:'提供容器化交付的最小结构示例，覆盖健康检查、环境变量、日志输出和资源限制。',
    meta:'版本：示例 V1.0 · 格式：Markdown / YAML 示例 · 适用阶段：Deploy',
    body:[
      ['建议目录','app/\n  Dockerfile\n  docker-compose.yml\n  .env.example\n  healthcheck.sh\n  README.md'],
      ['Dockerfile 示例','FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nENV PORT=8080\nEXPOSE 8080\nCMD ["python","-m","app"]'],
      ['部署检查','配置非 root 用户；使用固定依赖版本；不要把密钥写入镜像；添加健康检查；限制 CPU / Memory；集中采集标准输出日志。']
    ]
  },
  'agent-project-doc-template':{
    type:'AGENT PROJECT TEMPLATE',title:'Agent 项目文档模板',summary:'用于 Agent 项目从需求到运行的文档骨架，明确边界、工具契约、评测、安全和运维要求。',
    meta:'版本：示例 V1.0 · 格式：Markdown · 适用阶段：全生命周期',
    body:[
      ['文档目录','01-PRD.md：目标用户、场景、范围、验收指标\n02-SYSTEM-DESIGN.md：组件、状态、数据流\n03-TOOL-CONTRACTS.md：工具 schema、权限、错误码\n04-EVALUATION.md：测试集、指标、门槛\n05-SECURITY.md：威胁模型、数据治理\n06-RUNBOOK.md：部署、监控、恢复'],
      ['文档治理','每份文档必须包含负责人、版本、状态、更新时间和变更记录。关键约束应链接到实现与测试，避免文档与代码长期偏离。']
    ]
  },
  'solution-review-template':{
    type:'ARCHITECTURE TEMPLATE',title:'技术方案评审模板',summary:'记录问题背景、方案设计、替代方案、权衡取舍、风险与决策依据，帮助团队形成可追溯的架构决策。',
    meta:'版本：示例 V1.0 · 格式：Markdown · 适用阶段：Solution Design',
    body:[
      ['决策背景','问题与目标：\n约束条件：\n相关利益方：\n需要做出的决策：'],
      ['方案比较','方案 A：优点 / 缺点 / 成本 / 风险\n方案 B：优点 / 缺点 / 成本 / 风险\n不做变更的影响：'],
      ['决策记录','最终选择：\n关键理由：\n接受的风险：\n后续验证与回顾日期：']
    ]
  },
  'incident-postmortem-template':{
    type:'RELIABILITY TEMPLATE',title:'生产故障复盘模板',summary:'结构化记录故障影响、时间线、检测方式、根因、恢复措施和预防动作，推动系统可靠性持续改进。',
    meta:'版本：示例 V1.0 · 格式：Markdown · 适用阶段：Operate',
    body:[
      ['事件摘要','事件编号：\n严重级别：\n影响服务与用户：\n开始 / 恢复时间：'],
      ['事件时间线','发现时间与渠道：\n关键操作与状态变化：\n恢复时间与验证方式：'],
      ['根因与改进','直接原因：\n促成因素：\n检测为何未提前发现：\n纠正措施 / 负责人 / 截止时间：']
    ]
  }
};
let activeResource=null;
function renderResourceDetail(){
  const root=document.querySelector('#resource-body');if(!root)return;
  const id=new URLSearchParams(location.search).get('id')||'fde-discovery-checklist';
  activeResource=resourceCatalog[id]||resourceCatalog['fde-discovery-checklist'];
  safeText(document.querySelector('#resource-type'),activeResource.type);
  safeText(document.querySelector('#resource-title'),activeResource.title);
  safeText(document.querySelector('#resource-summary'),activeResource.summary);
  safeText(document.querySelector('#resource-meta'),activeResource.meta);
  document.title=activeResource.title+'｜FDEhub';
  root.replaceChildren();
  activeResource.body.forEach(([heading,body])=>{
    const h=document.createElement('h2');h.textContent=heading;
    const pre=document.createElement('pre');pre.textContent=body;root.append(h,pre);
  });
  const save=document.querySelector('[data-save-current]');if(save&&isBookmarked(id)){save.textContent='已收藏';save.classList.add('is-saved');}
}
renderResourceDetail();
function resourceMarkdown(){
  if(!activeResource)return '';
  return '# '+activeResource.title+'\n\n'+activeResource.summary+'\n\n'+activeResource.body.map(([heading,body])=>'## '+heading+'\n\n'+body).join('\n\n')+'\n';
}
document.querySelector('[data-resource-copy]')?.addEventListener('click',async()=>{
  const text=resourceMarkdown();
  try{await navigator.clipboard.writeText(text);safeText(document.querySelector('#resource-summary'),'已复制资源摘要与示例内容。');}
  catch{const field=document.createElement('textarea');field.value=text;document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();safeText(document.querySelector('#resource-summary'),ok?'已复制资源内容。':'浏览器未授权复制，请选择页面内容手动复制。');}
});
document.querySelector('[data-resource-download]')?.addEventListener('click',()=>{
  const blob=new Blob([resourceMarkdown()],{type:'text/markdown;charset=utf-8'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');
  a.href=url;a.download=(activeResource?.title||'fdehub-resource').replace(/[^\u4e00-\u9fa5a-zA-Z0-9-]/g,'-')+'.md';
  document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
});

/* Local demo profile — never represents authenticated identity. */
const PROFILE_STORAGE_KEY='fdehub_demo_profile';
function getDemoProfile(){try{return JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY)||'null');}catch{return null;}}
function populateMemberProfile(){
  const form=document.querySelector('#member-form');const profile=getDemoProfile();if(!form||!profile)return;
  Object.entries(profile).forEach(([name,value])=>{
    const field=form.querySelector('[name="'+name+'"]');if(field&&typeof value==='string')field.value=value;
  });
}
populateMemberProfile();
document.querySelector('#member-form')?.addEventListener('submit',event=>{
  const form=event.currentTarget;
  const data=new FormData(form);
  const consent=form.querySelector('#member-consent')?.checked;
  if(!data.get('name')||!data.get('email')||!data.get('role')||!data.get('focus')||!consent)return;
  const profile={
    name:String(data.get('name')).trim(),
    email:String(data.get('email')).trim(),
    role:String(data.get('role')),
    focus:String(data.get('focus')),
    intro:String(data.get('intro')||'').trim(),
    updatedAt:new Date().toISOString()
  };
  try{localStorage.setItem(PROFILE_STORAGE_KEY,JSON.stringify(profile));}catch{}
});
function renderDashboardProfile(){
  const profile=getDemoProfile();const name=document.querySelector('#dashboard-name');const meta=document.querySelector('#dashboard-profile-meta');
  if(name&&profile?.name)safeText(name,'你好，'+profile.name);
  if(meta&&profile)safeText(meta,[profile.role,profile.focus,'资料更新于 '+new Date(profile.updatedAt).toLocaleDateString()].filter(Boolean).join(' · '));
}
renderDashboardProfile();


/* Design system page controls */
document.querySelectorAll('[data-copy-token]').forEach(button=>button.addEventListener('click',async()=>{
  const value=button.dataset.copyToken||'';
  let copied=false;
  try{await navigator.clipboard.writeText(value);copied=true;}
  catch{
    const field=document.createElement('textarea');field.value=value;document.body.append(field);field.select();
    copied=document.execCommand('copy');field.remove();
  }
  safeText(document.querySelector('#token-copy-status'),copied?'已复制色值：'+value:'复制未获浏览器授权，请手动选择色值。');
}));
document.querySelector('[data-demo-submit]')?.addEventListener('click',()=>{
  safeText(document.querySelector('#demo-control-status'),'交互已触发：按钮反馈、状态文案和主题均由共享组件规范控制。');
});
