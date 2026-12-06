import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/chips/chip-set.js';
import '@material/web/chips/filter-chip.js';
import '@material/web/chips/assist-chip.js';
import '@material/web/checkbox/checkbox.js';
import '@material/web/radio/radio.js';

const root=document.documentElement;
const themeButton=document.querySelector('[data-theme-toggle]');
const saved=(()=>{try{return localStorage.getItem('fdehub-theme')}catch{return null}})();
if(saved==='light'||saved==='dark')root.dataset.theme=saved;
function updateThemeIcon(){const dark=root.dataset.theme==='dark';const icon=themeButton?.querySelector('.material-symbols-rounded');if(icon)icon.textContent=dark?'light_mode':'dark_mode';themeButton?.setAttribute('aria-label',dark?'切换到浅色主题':'切换到深色主题')}
updateThemeIcon();
themeButton?.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('fdehub-theme',root.dataset.theme)}catch{}updateThemeIcon()});

const mobileButton=document.querySelector('[data-mobile-toggle]');
mobileButton?.addEventListener('click',()=>{const menu=document.querySelector('[data-mobile-nav]');if(!menu)return;const open=menu.classList.toggle('open');mobileButton.setAttribute('aria-expanded',String(open))});

let currentFilter='all';
const filterItems=[...document.querySelectorAll('[data-filter-item]')];
function runFilters(){
 const query=(document.querySelector('[data-local-search]')?.value||new URLSearchParams(location.search).get('q')||'').toLowerCase().trim();
 let shown=0;
 filterItems.forEach(item=>{
  const tags=(item.dataset.tags||'').split(/s+/);
  const matchTag=currentFilter==='all'||tags.includes(currentFilter);
  const matchQuery=!query||item.textContent.toLowerCase().includes(query);
  item.hidden=!(matchTag&&matchQuery);
  if(!item.hidden)shown++;
 });
 const empty=document.querySelector('[data-empty-state]');
 if(empty)empty.hidden=shown>0;
}
document.querySelectorAll('[data-filter]').forEach(chip=>chip.addEventListener('click',()=>{
 currentFilter=chip.dataset.filter||'all';
 document.querySelectorAll('[data-filter]').forEach(other=>other.selected=other===chip);
 runFilters();
}));
document.querySelector('[data-local-search]')?.addEventListener('input',runFilters);
if(document.querySelector('[data-filter-item]'))runFilters();

document.querySelectorAll('[data-demo-download]').forEach(button=>button.addEventListener('click',()=>{
 const note=button.closest('[data-resource-card]')?.querySelector('[data-download-note]');
 if(note)note.hidden=!note.hidden;
}));
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
 const value=button.dataset.copy||'';
 try{await navigator.clipboard.writeText(value);button.textContent='已复制'}catch{button.textContent='请手动复制'} 
}));
document.querySelectorAll('form[data-demo-form]').forEach(form=>form.addEventListener('submit',event=>{
 event.preventDefault();
 const status=form.querySelector('[data-form-status]');
 const email=form.querySelector('[name=email]')?.value?.trim();
 const message=form.querySelector('[name=message]')?.value?.trim();
 const consent=form.querySelector('md-checkbox[name=consent]')?.checked;
 if(!email||!message||!consent){if(status)status.textContent='请填写必填信息，并确认隐私说明。';return}
 if(status)status.textContent='原型演示已完成：当前未连接后端，信息没有发送或保存。';
 form.reset();
}));
