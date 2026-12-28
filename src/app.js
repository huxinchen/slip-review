import {en,tr as t,installLanguage} from './locale.js';
import { inviteAfterExport } from './star.js';
import {pages,LIMIT,shutdown} from './reader.js';
import {columns,validate,inputError,duplicatePeers,rowStatus} from './fields.js';
import {showSource,highlight} from './viewer.js';
import {examples,asset,save} from './assets.js';
import {workbook} from './excel.js';
import {icon,initIcons} from './icons.js';

const $=id=>document.getElementById(id);
const node=(tag,cls='',text='')=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  el.textContent=text;
  return el;
};
const msg=(id,text)=>{
  $(id).textContent=text;
  $(id).hidden=!text;
};
initIcons();
let rows=[],active=0,samples=false,dirty=false,job,timer;
const current=()=>rows[active];
const confirmed=()=>rows.filter(r=>r.confirmed).length;
const filename=r=>r.name+(r.type==='pdf'?en?` · Page ${r.page}`:`　第 ${r.page} 页`:'');
const duplicate=r=>duplicatePeers(r,rows).length>0;
const modal=$('modal');
function dialog(title,body,ok='知道了',ask=false){
  $('title').textContent=t(title);
  $('body').replaceChildren(typeof body==='string'?node('p','',t(body)):body);
  $('cancel').hidden=!ask;
  $('accept').textContent=t(ok);
  // A native close event can arrive after the next dialog has already opened.
  // Settle this decision in the click or Escape handler that owns it.
  return new Promise(resolve=>{
    const finish=accepted=>{
      modal.close();
      $('body').replaceChildren();
      resolve(accepted);
    };
    $('cancel').onclick=$('close').onclick=()=>finish(false);
    $('accept').onclick=()=>finish(true);
    modal.oncancel=event=>{event.preventDefault();finish(false);};
    modal.showModal();
  });
}
$('help').onclick=()=>{
  dialog('使用说明',$('guide').content.cloneNode(true));
  $('licenses').onclick=async()=>{
    try{save(new Blob([await asset('notices')],{type:'text/plain;charset=utf-8'}),en?'Licenses.txt':'开源组件许可.txt');}
    catch{$('licenses').textContent=t('下载失败，请重试');}
  };
};
function toast(text){
  clearTimeout(timer);
  msg('toast',t(text));
  timer=setTimeout(()=>msg('toast',''),3100);
}
function notices(messages=[]){
  $('notices').hidden=!messages.length;
  $('messages').replaceChildren(...messages.map(s=>node('div','',s)));
}
$('dismiss').onclick=()=>notices();

function updateTable(){
  $('rows').replaceChildren();
  rows.forEach((r,i)=>{
    if($('filter').checked && r.confirmed)return;
    const tr=node('tr',i===active?'selected':'');
    tr.dataset.index=i;
    const open=node('button','plain file');
    open.append(icon(r.type==='pdf'?'pdf':'photo'),node('span','short',filename(r)));
    open.title=filename(r);
    const td=node('td');
    td.append(open);
    tr.append(td);
    for(const [k] of columns){
      const v=validate(k,r.values[k]);
      const display=k==='amount'&&v?v.replace(/\B(?=(\d{3})+\.)/g,','):v;
      const cell=node('td',k==='amount'?'right':'',display||'—');
      cell.title=r.values[k];
      if(!v)cell.classList.add('absent');
      tr.append(cell);
    }
    const status=node('td');
    const text=rowStatus(r,rows);
    status.append(node('span','status '+(r.confirmed?'ok':text==='待复核'?'warn':'wait'),t(text)));
    if(duplicate(r))status.append(node('small','repeat',t('同号')));
    const del=node('button','plain icon remove');
    del.append(icon('trash'));
    del.title=t('移除')+' '+filename(r);
    del.setAttribute('aria-label',del.title);
    const end=node('td');
    end.append(del);
    tr.append(status,end);
    $('rows').append(tr);
  });
  $('nothing').hidden=!!$('rows').children.length;
}

function refresh(){
  const row=current();
  $('stat').textContent=en?`Pages ${rows.length} · Confirmed ${confirmed()} · Pending ${rows.length-confirmed()}`:`共 ${rows.length} 页　已确认 ${confirmed()} 页　未确认 ${rows.length-confirmed()} 页`;
  for(const [key] of columns){
    const inp=$('field-'+key),field=row.fields[key];
    const err=inputError(key,inp.value);
    inp.classList.toggle('invalid',!!err);
    inp.setAttribute('aria-invalid',String(!!err));
    const changed=field.value!==inp.value;
    let summary=field.raw?(en?'Original  ':'原识别值　')+field.raw:'';
    if(err)summary=[summary,t((!inp.value&&field.reason)||err)].filter(Boolean).join('　');
    else if(changed)summary=summary?summary+(en?' · Edited':'　已编辑'):en?'Manual entry':'已手动填写';
    msg('raw-'+key,summary);
    $('raw-'+key).classList.toggle('problem',!!err);
  }
  const peers=duplicatePeers(row,rows);
  msg('duplicate',peers.length?en?`Same ID as document ${peers.map(p=>rows.indexOf(p)+1).join(', ')}. Check for duplicates.`:`单号与第 ${peers.map(p=>rows.indexOf(p)+1).join('、')} 份单据相同，请核对是否重复。`:'');
  const button=$('confirm');
  if(row.confirmed)button.replaceChildren(icon('check'),t('已确认'));
  else button.replaceChildren(t(confirmed()+1===rows.length?'确认本页':'确认并继续'),icon(confirmed()+1===rows.length?'check':'arrow'));
  button.disabled=row.confirmed;
  updateTable();
}
function createEditor(){
  for (const [key,label,placeholder] of columns){
    const box=node('div','field'),head=node('div','field-head');
    const title=node('label','',label);
    const inp=node('input');
    inp.id=title.htmlFor='field-'+key;
    inp.type='text';inp.autocomplete='off';inp.spellcheck=false;inp.maxLength=key==='id'?64:24;
    inp.placeholder=placeholder;
    if(key==='amount')inp.inputMode='decimal';
    const raw=node('div','raw');
    raw.id='raw-'+key;
    inp.setAttribute('aria-describedby',raw.id);
    const locate=node('button','plain locate');
    locate.id='locate-'+key;
    locate.title='在原件上定位'+label;
    locate.append(icon('scan'),'定位');
    locate.onclick=()=>{inp.focus();highlight(current().fields[key].box);};
    head.append(title,locate);
    box.append(head,inp,raw);
    inp.oninput=()=>{
      const row=current();
      row.values[key]=inp.value;
      row.confirmed=false;dirty=true;
      refresh();
    };
    inp.onfocus=()=>highlight(current().fields[key].box);
    inp.onkeydown=e=>{
      if(e.key!=='Enter'||e.isComposing)return;
      const next=columns[columns.findIndex(([k])=>k===key)+1];
      if(next)$('field-'+next[0]).focus();
      else $('confirm').focus();
    };
    $('fields').append(box);
  }
}
createEditor();
function render(jump=false){
  const row=current();
  $('desk').hidden=!row;
  $('home').hidden=!!row;
  document.body.classList.toggle('working',!!row);
  showSource(row);
  if(!row){
    $('rows').replaceChildren();
    for(const [k] of columns){$('field-'+k).value='';msg('raw-'+k,'');}
    $('filename').textContent='';msg('notice','');msg('duplicate','');msg('hint','');
    return;
  }
  $('work-title').textContent=t(samples?'复核示例单据':'复核单据');
  $('add').querySelector('span').textContent=t(samples?'上传自己的文件':'添加文件');
  $('add').disabled=!samples && rows.length>=LIMIT;
  $('position').textContent=(active+1)+' / '+rows.length;
  $('filename').textContent=filename(row);
  $('filename').title=filename(row);
  $('method').textContent=t(row.method);
  $('prev').disabled=active===0;
  $('next').disabled=active===rows.length-1;
  $('text').disabled=!row.text;
  for(const [key] of columns){
    $('field-'+key).value=row.values[key];
    $('locate-'+key).hidden=!row.fields[key].box;
  }
  msg('notice',t(row.notice));
  msg('hint',samples && row.name==='回单_03.jpg'?t('模拟补拍显示金额为 2875.46，请手动填写。'):'');
  highlight(null);
  refresh();
  if(jump)window.scrollTo(0,0);
}
function select(index,jump=false){
  if(!rows[index])return;
  active=index;render(jump);
}
$('prev').onclick=()=>select(active-1);
$('next').onclick=()=>select(active+1);
$('filter').onchange=updateTable;
$('text').onclick=()=>dialog('本页识别原文',node('pre','',current().text));
$('confirm').onclick=async()=>{
  const row=current();
  for(const [key] of columns){
    if(!validate(key,row.values[key])){
      $('field-'+key).focus();
      toast(inputError(key,row.values[key]));
      return;
    }
  }
  if(duplicate(row)&& !await dialog('保留相同单号？','清单中已有相同单号。请确认这些记录都需要保留，以免重复计入。','仍然确认',true))return;
  for(const [key] of columns)row.values[key]=validate(key,row.values[key]);
  row.confirmed=true;dirty=true;
  const pending=rows.findIndex((r,i)=>i>active&&!r.confirmed);
  const next=pending<0?rows.findIndex(r=>!r.confirmed):pending;
  if(next<0){
    render();toast('全部已确认，可以导出 Excel');
    inviteAfterExport();
  }else{
    select(next,true);toast('本页已确认，已切换到下一张');
  }
};
$('export').onclick=async()=>{
  const n=confirmed();
  if(n<rows.length){
    const note=n?`「已确认」将写入 ${n} 行。`:'当前还没有确认单据，「已确认」工作表将为空。';
    const title=en?`Pending pages · ${rows.length-n}`:`还有 ${rows.length-n} 页未确认`;
    const body=en?`Confirmed rows · ${n}. The review log will include all ${rows.length} pages.`:note+`「复核记录」会保留全部 ${rows.length} 页，方便继续核对。`;
    if(!await dialog(title,body,'导出复核表',true))return;
  }
  const stamp=new Date();
  const name=[stamp.getFullYear(),stamp.getMonth()+1,stamp.getDate()].map(v=>String(v).padStart(2,'0')).join('');
  try{
    save(workbook(rows),(samples?(en?'Sample_':'示例_'):'')+(en?'SlipReview_':'单据复核_')+name+'.xlsx');
    dirty=false;
    toast('已生成 Excel，请查看浏览器下载列表');
    inviteAfterExport();
  }catch(e){
    console.warn(e);dialog('未能导出','请检查浏览器的下载权限后重试，当前复核内容仍保留在页面内。');
  }
};
function clearAll(){
  rows.forEach(r=>URL.revokeObjectURL(r.url));
  rows=[];active=0;samples=false;dirty=false;
  $('filter').checked=false;
  $('body').replaceChildren();
  $('files').value='';
  notices();shutdown();render();
}
$('clear').onclick=async()=>{
  if(await dialog('清空本批单据？','本页的原件预览和复核记录将被清除。请先导出需要保留的结果。','清空',true)){
    clearAll();window.scrollTo(0,0);
  }
};
$('rows').onclick=async e=>{
  const tr=e.target.closest('tr');
  if(!tr)return;
  const idx=Number(tr.dataset.index);
  if(!e.target.closest('.remove'))return select(idx,true);
  if(!await dialog('移除本页？',en?`Remove ${filename(rows[idx])} from the list? The original file will remain intact.`:`${filename(rows[idx])} 将从清单中移除，原始文件不受影响。`,'移除',true))return;
  URL.revokeObjectURL(rows[idx].url);
  rows.splice(idx,1);
  if(!rows.length){clearAll();return;}
  if(idx<active||active>=rows.length)active--;
  dirty=true;
  render();
};
window.addEventListener('beforeunload',e=>{
  if(dirty && !samples && rows.length){e.preventDefault();e.returnValue=true;}
});

async function start(selected,demo=false){
  if(job||modal.open||(!demo&&!selected.length))return;
  if(!demo && samples){
    if(!await dialog('换成自己的单据？','将清除本批示例，您的文件会单独识别。','开始识别',true))return;
    clearAll();
  }
  if(rows.length===LIMIT){toast('本批已满 10 页，请先导出，再清空或移除部分页面');return;}
  job=new AbortController();
  const {signal}=job;
  const errors=[];
  const first=rows.length;
  const busy=$('busy');
  $('stop').disabled=false;
  $('busy-title').textContent=t('正在读取单据');
  $('detail').textContent=t(demo?'正在打开示例文件':'正在准备文件');
  $('processed').textContent=t('文件仅在本机处理');
  busy.showModal();
  notices();
  try{
    const files=demo?await examples():selected;
    for(let i=0;i<files.length;i++){
      if(signal.aborted)break;
      if(rows.length>=LIMIT){
        errors.push(en?`Page limit reached. Files left to process in a new batch · ${files.length-i}`:`本批已达到 ${LIMIT} 页上限，另有 ${files.length-i} 个文件未读取，请分批试用。`);break;
      }
      const file=files[i];
      $('busy-title').textContent=en?`Reading file ${i+1} / ${files.length}`:`正在读取第 ${i+1} / ${files.length} 个文件`;
      const report=s=>{$('detail').textContent=file.name+'\n'+t(s);};
      const warn=s=>errors.push(file.name+'　'+t(s));
      report('正在打开文件');
      try{
        for await(const row of pages(file,LIMIT-rows.length,signal,report,warn)){
          if(signal.aborted){URL.revokeObjectURL(row.url);break;}
          rows.push(row);
          $('processed').textContent=en?`Pages read · ${rows.length-first}`:`本次已读取 ${rows.length-first} 页`;
        }
      }catch(e){
        if(!signal.aborted)warn(e.message||'文件读取失败');
      }
    }
  }catch(e){
    if(!signal.aborted)errors.push(t('无法加载组件，请检查页面是否完整后重试。'));
  }finally{
    if(signal.aborted)errors.push(en?`Stopped. Pages retained · ${rows.length-first}`:`已停止，本次保留 ${rows.length-first} 个已读取页面。`);
    if(rows.length>first){active=first;samples=demo;dirty=true;$('filter').checked=false;}
    busy.close();
    job=null;
    $('detail').textContent='';
    notices(errors);
    render(true);
    window.scrollTo(0,0);
  }
}
function stop(){
  if(job){$('stop').disabled=true;$('detail').textContent=t('正在停止');job.abort();}
}
$('busy').oncancel=e=>{e.preventDefault();stop();};
$('stop').onclick=stop;
$('choose').onclick=$('add').onclick=()=>$('files').click();
$('files').onchange=()=>{
  const selected=[...$('files').files];
  $('files').value='';
  start(selected);
};
$('demo').onclick=()=>start([],true);
$('drop').onclick=e=>{if(!e.target.closest('button'))$('files').click();};
let depth=0;
const dragging=e=>e.dataTransfer.types.includes('Files');
window.addEventListener('dragenter',e=>{
  if(!dragging(e))return;
  e.preventDefault();depth++;
  if(!modal.open&&!job)$('drag').hidden=false;
});
window.addEventListener('dragover',e=>{if(dragging(e))e.preventDefault();});
window.addEventListener('dragleave',()=>{if(--depth<=0){depth=0;$('drag').hidden=true;}});
window.addEventListener('drop',e=>{
  e.preventDefault();
  depth=0;$('drag').hidden=true;
  if(e.dataTransfer.files.length)start([...e.dataTransfer.files]);
});
window.addEventListener('paste',e=>{
  if(!e.clipboardData.files.length||job||modal.open)return;
  e.preventDefault();start([...e.clipboardData.files]);
});
installLanguage(render);
if(location.protocol==='file:' && !$('asset-examples')){
  notices([en?'Use a web server for this build or open the standalone offline HTML file.':'当前打开的是网站部署文件。请通过网站地址访问，或使用客户试用包里的单文件离线版。']);
  $('choose').disabled=$('demo').disabled=true;
  $('drop').onclick=null;
}
