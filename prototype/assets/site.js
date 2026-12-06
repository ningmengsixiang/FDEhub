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
const themeButton=document.querySelector('[data-theme-toggle]');
function syncThemeButton(){if(!themeButton)return;const icon=themeButton.querySelector('.material-symbols-rounded');const dark=root.dataset.theme==='dark';if(icon)icon.textContent=dark?'light_mode':'dark_mode';themeButton.setAttribute('aria-label',dark?'切换到浅色主题':'切换到深色主题');}
syncThemeButton();
themeButton?.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';syncThemeButton();});
const mobileButton=document.querySelector('[data-mobile-toggle]');
mobileButton?.addEventListener('click',()=>{const menu=document.querySelector('[data-mobile-menu], [data-mobile-nav]');if(!menu)return;const open=menu.classList.toggle('open');mobileButton.setAttribute('aria-expanded',String(open));});
const items=[...document.querySelectorAll('.filter-item')];
let active='all';
function filter(){const q=(document.querySelector('#query')?.value||'').toLowerCase().trim();let visible=0;items.forEach(el=>{const matchTag=active==='all'||(el.dataset.tags||'').split(' ').includes(active);const matchText=!q||el.textContent.toLowerCase().includes(q);el.hidden=!(matchTag&&matchText);if(!el.hidden)visible++;});const empty=document.querySelector('[data-empty]');if(empty)empty.hidden=visible!==0;}
document.querySelectorAll('[data-filter]').forEach(chip=>chip.addEventListener('click',()=>{active=chip.dataset.filter;document.querySelectorAll('[data-filter]').forEach(c=>c.selected=c===chip);filter();}));
document.querySelector('#query')?.addEventListener('input',filter);
document.querySelector('#consult-form')?.addEventListener('submit',event=>{event.preventDefault();const status=document.querySelector('#form-status');const data=new FormData(event.currentTarget);if(!data.get('email')||!data.get('message')||!data.get('service')||!event.currentTarget.querySelector('#consent')?.checked){status.textContent='请填写必填信息并确认隐私说明。';return;}status.textContent='演示提交完成：此原型未连接后端，信息没有被发送或保存。';event.currentTarget.reset();});
document.querySelectorAll('[data-resource-action]').forEach(button=>button.addEventListener('click',()=>{const note=button.parentElement.querySelector('[data-resource-note]');if(note)note.hidden=!note.hidden;}));
document.querySelectorAll('form.search').forEach(form=>form.addEventListener('submit',event=>{if(location.pathname.endsWith('knowledge.html')){event.preventDefault();const field=form.querySelector('md-outlined-text-field');if(field){const query=field.value||'';const target=new URL(location.href);target.searchParams.set('q',query);history.replaceState({},'',target);filter();}}}));
const params=new URLSearchParams(location.search);const queryField=document.querySelector('#query');if(queryField&&params.get('q')){queryField.value=params.get('q');filter();}

/* Member join / profile demo interactions */
const memberForm=document.querySelector('#member-form');
const accessTabs=[...document.querySelectorAll('[data-access-mode]')];
const requestTitle=document.querySelector('#request-title');
const memberSubmit=memberForm?.querySelector('md-filled-button[type="submit"]');
let accessMode='join';
accessTabs.forEach(tab=>tab.addEventListener('click',()=>{
  accessMode=tab.dataset.accessMode;
  accessTabs.forEach(item=>item.classList.toggle('active',item===tab));
  if(requestTitle)requestTitle.textContent=accessMode==='join'?'申请加入':'更新社区资料';
  if(memberSubmit)memberSubmit.textContent=accessMode==='join'?'提交申请':'保存资料（演示）';
}));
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
