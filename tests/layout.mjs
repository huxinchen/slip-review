import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
mkdirSync('.work',{recursive:true});
const b=await chromium.launch({channel:process.env.BROWSER||'chrome'});
try {
const p=await b.newPage({offline:true});
await p.goto(pathToFileURL('dist/单据复核_免费试用.html').href);
const uploaded=await p.evaluate(()=>{
  function make(lines,type){
    const canvas=document.createElement('canvas');
    canvas.width=1100;canvas.height=820;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#F8F7F4';ctx.fillRect(0,0,1100,820);
    ctx.fillStyle='#243F46';ctx.font='bold 45px Microsoft YaHei';
    ctx.fillText(lines[0],85,96);
    ctx.fillRect(85,149,885,4);
    ctx.font='34px Microsoft YaHei';
    lines.slice(1).forEach((line,i)=>ctx.fillText(line,85,235+i*96));
    return canvas.toDataURL(type,.95).split(',')[1];
  }
  return [make(['货物签收凭证','运单号： SF00018527','签收日期：2026年11月08日','件数：3 件','代收金额：￥2,150.65','示例单据　仅供测试'],'image/webp'),
    make(['INVOICE','Invoice No: AB-008831','Date: 2026/05/19','Subtotal: 865.05','Tax: 12.85','Total: USD 877.90'],'image/jpeg'),
    make(['电子发票（普通发票）','发票号码：00033891760018527201','开票日期：2026年12月20日','金额：523.44','税额：31.41','价税合计（小写）￥554.85'],'image/png')];
});
const paths=uploaded.map((s,i)=>{
 const path='.work/receipt.'+['webp','jpg','png'][i];
 writeFileSync(path,Buffer.from(s,'base64'));return path;});
await p.setInputFiles('#files',paths);
await p.waitForSelector('#busy:not([open])',{state:'attached'});
console.log(await p.locator('#rows').innerText());
const expected=[['SF00018527','2026-11-08','2150.65'],['AB-008831','2026-05-19','877.90'],['00033891760018527201','2026-12-20','554.85']];
for(let i=0;i<3;i++){
 assert.deepEqual(await p.locator('#fields input').evaluateAll(list=>list.map(el=>el.value)),expected[i]);
 await p.click('#text');
 console.log(await p.locator('#body').innerText());
 await p.click('#accept');
 if(i!==2) await p.click('#next');
}
} finally {await b.close();}
