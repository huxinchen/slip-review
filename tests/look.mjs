import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
mkdirSync('.work',{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'});
try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:950},locale:'zh-CN'});
  page.on('pageerror',e=>console.error('error',e));
  page.on('request',r=>{if(!/^(blob|file|data):/.test(r.url()))console.log('net',r.url());});
  page.on('console',m=>console.log(m.type(),m.text().slice(0,140)));
  await page.goto(pathToFileURL('dist/单据复核_免费试用.html').href);
  const snap=async name=>page.screenshot({fullPage:true,path:'.work/'+name+'.png'});
  await snap('home');
  await page.setViewportSize({width:390,height:844});await snap('mini');
  await page.setViewportSize({width:1366,height:900});
  await page.click('#demo');
  await page.waitForSelector('#desk:not([hidden])',{timeout:20000});
  await page.focus('#field-id');
  await snap('desk');
  console.log(await page.locator('#rows').innerText());
  await page.click('#confirm');await page.click('#confirm');
  await page.focus('#field-amount');
  await page.waitForSelector('#toast',{state:'hidden'});
  await snap('warn');
  await page.setViewportSize({width:390,height:844});await snap('minidesk');
}finally{await browser.close();}
