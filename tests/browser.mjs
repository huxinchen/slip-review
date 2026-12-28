import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {unzipSync,strFromU8} from 'fflate';
const url=pathToFileURL('dist/单据复核_免费试用.html').href;
const fixtures='tests/fixtures/';
fs.mkdirSync('.work',{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER || 'chrome',headless:true});
const errors=[],requests=[];
const prepare=async(online=false)=>{
  const page=await browser.newPage({offline:!online,locale:'zh-CN',acceptDownloads:true,viewport:{width:1290,height:845}});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',c=>{
    if(c.type()==='error'&&!c.text().includes('Unknown CPU vendor'))errors.push(c.text().slice(0,150));
  });
  page.on('request',r=>{if(/^http/.test(r.url()))requests.push([r.method(),r.url()]);});
  page.setDefaultTimeout(35000);
  return page;
};
let server;
try {
  if(!process.env.SITE_ONLY){
  const p=await prepare();
  const click=s=>p.click('#'+s);
  const get=async s=>p.locator('#'+s).innerText();
  const input=async s=>p.locator('#field-'+s).inputValue();
  const set=async(s,v)=>p.fill('#field-'+s,v);
  const idle=async()=>p.locator('#busy').waitFor({state:'hidden',timeout:90000});
  const choose=async files=>{
    const picked=p.waitForEvent('filechooser');
    await click(await p.locator('#home').isVisible()?'choose':'add');
    await (await picked).setFiles(files);
    await idle();
  };
  async function download(name,partial=false){
    const event=p.waitForEvent('download');
    await click('export');
    if(partial)await click('accept');
    const file=await event;
    assert(file.suggestedFilename().endsWith('.xlsx'));
    await file.saveAs('.work/'+name+'.xlsx');
    const zip=unzipSync(fs.readFileSync('.work/'+name+'.xlsx'));
    return [1,2].map(n=>strFromU8(zip['xl/worksheets/sheet'+n+'.xml']));
  }
  await p.goto(url);
  await click('language');
  assert.match(await get('choose'),/Choose files/);
  await p.click('[data-star-download]');
  assert.equal(await p.innerText('.star-direct'),'Download now');
  assert.equal(await p.getAttribute('.star-direct','href'),await p.getAttribute('[data-star-download]','href'));
  await p.keyboard.press('Escape');
  await p.evaluate(()=>localStorage.removeItem('hxc.slip-review.star.seen'));
  await p.reload();
  await click('help');
  assert.match(await get('body'),/无需注册/);
  await click('accept');
  await choose([fixtures+'mixed.pdf','samples/slip1.jpg']);
  assert.equal(await p.locator('#rows tr').count(),4);
  console.log('Mixed PDF and JPEG:',await get('rows'));
  assert.equal(await input('id'),'KD-008526');assert.equal(await input('amount'),'1680.50');
  await click('confirm');
  assert.equal(await input('id'),'00257813');
  assert.equal(await input('amount'),'');
  assert.match(await get('raw-amount'),/2875.4/);
  assert.equal(await p.locator('#hint').isVisible(),false);
  await click('confirm');assert.equal(await input('id'),'00257813');
  const [a,b]=await download('pending',true);
  assert.match(await p.innerText('aside.star-box'),/去 GitHub 点 Star/);
  await p.click('aside .star-direct');
  assert.equal((a.match(/<row /g)||[]).length,2);
  assert.equal((b.match(/<row /g)||[]).length,5);
  assert.match(b,/<c r="F3" s="2"\/>/);assert.match(b,/2875.4/);
  await set('amount','2875.46');
  await click('confirm');
  assert.equal(await input('amount'),'0.00');
  await click('confirm');
  assert.equal(await input('id'),'00172834');
  await click('locate-id');assert(await p.locator('#mark').isVisible());
  for(const key of ['in','rotate','expand','expand','fit'])await click(key);
  await click('text');assert.match(await get('body'),/00172834/);await click('close');
  await click('confirm');
  await click('filter');assert(await p.locator('#nothing').isVisible());await click('filter');
  const [first,audit]=await download('checked');
  assert.equal(await p.locator('.star-box').count(),0);
  assert.match(first,/<t xml:space="preserve">00172834<\/t>/);
  assert.match(first,/<c r="C4" s="4"><v>0<\/v>/);
  assert.match(first,/<c r="C3" s="4"><v>2875.46<\/v>/);
  assert.match(audit,/2875.4</);
  await set('date','2026-02-31');assert.match(await get('raw-date'),/无效/);
  assert.match(await get('stat'),/已确认 3 页/);
  await set('date','2026-12-16');
  await choose([fixtures+'cn.png']);
  assert(await p.locator('#duplicate').isVisible());
  await click('confirm');assert.match(await get('title'),/相同单号/);await click('cancel');
  assert.equal(await p.locator('#rows tr').count(),5);
  await p.locator('.remove').last().click();
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#rows tr').count(),5);
  await p.locator('.remove').last().click();await click('accept');
  await p.locator('#rows tr').nth(4).waitFor({state:'detached'});
  assert.equal(await p.locator('#rows tr').count(),4);
  await click('clear');await click('accept');
  await p.locator('#home').waitFor({state:'visible'});
  assert(await p.locator('#home').isVisible());
  console.log('Manual review, partial and full download, duplicates, edit invalidation, cleanup passed.');
  const bad=(name,buffer,mimeType='image/jpeg')=>({name,buffer,mimeType});
  await choose([bad('bad.jpg',Buffer.from('not a jpg')),bad('empty.png',Buffer.alloc(0)),
    bad('unsafe.pdf',Buffer.from('%PDF-1.7 invalid'),'application/pdf'),
    bad('huge.jpg',Buffer.alloc(20*1024*1024+1)),
    bad('locked.pdf',fs.readFileSync(fixtures+'locked.pdf'),'application/pdf'),
    bad('=<strong>test</strong>.pdf',fs.readFileSync('samples/delivery.pdf'),'application/pdf')]);
  const warnings=await get('messages');
  console.log(warnings);
  assert.match(warnings,/不支持/);assert.match(warnings,/为空/);assert.match(warnings,/20 MB/);
  assert.match(warnings,/已加密/);assert.match(warnings,/无法打开/);
  assert.equal(await p.locator('#rows strong').count(),0);
  assert.equal(await input('id'),'KD-008526');
  await click('clear');await click('accept');
  await choose([fixtures+'long.pdf']);
  assert.equal(await p.locator('#rows tr').count(),10);
  assert.match(await get('messages'),/11 页/);
  assert(await p.locator('#add').isDisabled());
  await click('clear');await click('accept');
  await click('demo');await click('stop');await idle();
  assert(await p.locator('#home').isVisible());
  console.log('Bad, empty, locked, oversized and over-page-limit files and stop passed.');
  const drop=await p.evaluateHandle(bytes=>{
    const dt=new DataTransfer();
    dt.items.add(new File([Uint8Array.fromBase64(bytes)],'my.pdf',{type:'application/pdf'}));
    return dt;
  },fs.readFileSync('samples/delivery.pdf').toString('base64'));
  await p.dispatchEvent('#drop','drop',{dataTransfer:drop});await idle();
  assert.equal(await input('id'),'KD-008526');
  await click('clear');await click('accept');
  await p.evaluate(bytes=>{
    const dt=new DataTransfer();
    dt.items.add(new File([Uint8Array.fromBase64(bytes)],'截图.png',{type:'image/png'}));
    window.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt}));
  },fs.readFileSync(fixtures+'cn.png').toString('base64'));
  await idle();assert.equal(await input('id'),'KD-008526');
  assert.equal(requests.length,0);
  console.log('Offline drag, clipboard and network checks passed.');
  await p.close();
  }
  const site=unzipSync(fs.readFileSync('dist/SlipReview-site.zip'));
  server=http.createServer((req,res)=>{
    const key=req.url==='/?lang=en'||req.url==='/'?'index.html':req.url.slice(1);
    if(req.method!=='GET'||!Object.hasOwn(site,key)){res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type',key.endsWith('.html')?'text/html;charset=utf-8':'application/octet-stream');
    res.end(site[key]);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const online=await prepare(true);
  online.on('console',m=>console.log('Static:',m.text().slice(0,450)));
  await online.goto(origin+'/?lang=en');
  assert.match(await online.innerText('#choose'),/Choose files/);
  await online.setInputFiles('#files',[fixtures+'cn.png','samples/delivery.pdf']);
  await online.waitForSelector('#busy:not([open])',{state:'attached'});
  assert.equal(await online.locator('#rows tr').count(),2);
  console.log('Static OCR:',await online.locator('#rows').innerText(),await online.locator('#notice').textContent());
  assert.equal(await online.inputValue('#field-id'),'KD-008526');
  assert.equal(await online.inputValue('#field-amount'),'1680.50');
  await online.click('#language');
  assert.match(await online.innerText('#stat'),/未确认/);
  await online.click('#language');
  assert.match(await online.innerText('#stat'),/Pending/);
  assert.equal(await online.inputValue('#field-id'),'KD-008526');
  const exported=online.waitForEvent('download');
  await online.click('#export');
  await online.click('#accept');
  const entries=unzipSync(fs.readFileSync(await (await exported).path()));
  assert.match(strFromU8(entries['xl/workbook.xml']),/Confirmed.+Review log/);
  const review=strFromU8(entries['xl/worksheets/sheet2.xml']);
  assert.match(review,/Current amount/);
  assert.match(review,/KD-008526/);
  assert.match(review,/<v>1680.5<\/v>/);
  for(const [method,url] of requests){
    assert.equal(method,'GET');
    assert(url===origin+'/?lang=en' || (url.startsWith(origin+'/assets/') && url.endsWith('.bin')));
  }
  console.log('Static site: only '+requests.length+' fixed GET requests.');
  assert.deepEqual(errors,[]);
  console.log('Browser tests passed.');
}finally{
  if(server)server.close();
  await browser.close();
}
