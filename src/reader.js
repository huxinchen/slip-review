import {archive,asset,moduleUrl} from './assets.js';
import {extract,rowsOf,columns} from './fields.js';

export const LIMIT=10;
const MAX_EDGE=2350, MAX_PIXELS=48e6;
let engine, pdfLib;
function checkAbort(signal){ if(signal.aborted) throw new DOMException('已停止','AbortError'); }
function request(worker,message,transfer,signal) {
  return new Promise((resolve,reject)=>{
    const abort=()=>finish(new DOMException('已停止','AbortError'));
    const timer=setTimeout(()=>finish(Error('识别超时')),75000);
    const finish=(error,data)=>{
      signal.removeEventListener('abort',abort);
      clearTimeout(timer);
      worker.onmessage=worker.onerror=null;
      if(error){shutdown();reject(error);}else resolve(data);
    };
    signal.addEventListener('abort',abort,{once:true});
    worker.onerror=e=>finish(Error(e.message||'无法加载识别组件'));
    worker.onmessage=({data})=>finish(data.error?Error(data.error):null,data);
    try{worker.postMessage(message,transfer);}catch(e){finish(e);}
  });
}
export function shutdown(){
  engine?.terminate();
  engine=null;
}
async function ocr(canvas,signal,progress) {
  if(!engine){
    progress('正在加载本地识别模型');
    const [binary,det,rec,vocab,workerUrl]=await Promise.all([
      asset('wasm'),asset('det'),asset('rec'),asset('vocab'),moduleUrl('ocr')
    ]);
    try {
      checkAbort(signal);
      // Classic Blob workers also start under file:// in Chromium.
      engine=new Worker(workerUrl);
      await request(engine,{init:true,binary,det,rec,vocab:JSON.parse(new TextDecoder().decode(vocab))},[binary.buffer,det.buffer,rec.buffer],signal);
    }finally{
      URL.revokeObjectURL(workerUrl);
    }
  }
  progress('正在识别图片文字');
  const img=await createImageBitmap(canvas);
  if(signal.aborted){img.close();checkAbort(signal);}
  return request(engine,{img},[img],signal);
}

async function pdfLoader(){
  if(pdfLib)return pdfLib;
  const [main,worker,files]=await Promise.all([moduleUrl('pdf'),moduleUrl('pdfworker'),archive('pdfresources')]);
  let pdf;
  try{pdf=await import(main);}finally{URL.revokeObjectURL(main);}
  pdf.GlobalWorkerOptions.workerSrc=worker;
  // PDF.js transfers the returned buffer to a worker. Keep our original bytes.
  const lookup=name=>{
    if(!Object.hasOwn(files,name))throw Error('PDF 字体或解码组件不可用');
    return files[name].slice();
  };
  class CMaps { async fetch({name}){return {cMapData:lookup(name+'.bcmap'),isCompressed:true};} }
  class Resources { async fetch({filename}){return lookup(filename);} }
  pdfLib={pdf,options:{
    CMapReaderFactory:CMaps,StandardFontDataFactory:Resources,WasmFactory:Resources,
    useWorkerFetch:false,isEvalSupported:false,enableXfa:false,maxImageSize:MAX_PIXELS,
    canvasMaxAreaInBytes:64000000,verbosity:0
  }};
  return pdfLib;
}
function makeCanvas(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(width));
  canvas.height=Math.max(1,Math.round(height));
  return canvas;
}
async function imagePage(blob) {
  let img;
  try{img=await createImageBitmap(blob,{imageOrientation:'from-image'});}
  catch{throw Error('图片无法解码，请换用完整的 JPG 或 PNG 图片');}
  try{
    if(img.width*img.height>MAX_PIXELS)throw Error('图片像素过高，请缩小至 4800 万像素以内');
    const scale=Math.min(1,MAX_EDGE/Math.max(img.width,img.height));
    const canvas=makeCanvas(img.width*scale,img.height*scale);
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas;
  }finally{img.close();}
}
async function pdfPage(pdf,page){
  const size=page.getViewport({scale:1});
  const scale=Math.min(3.5,MAX_EDGE/Math.max(size.width,size.height));
  const vp=page.getViewport({scale});
  if(!Number.isFinite(vp.width+vp.height)||!vp.width||!vp.height)throw Error('页面尺寸无效');
  const canvas=makeCanvas(vp.width,vp.height);
  await page.render({canvas,viewport:vp,background:'white'}).promise;
  const text=await page.getTextContent().catch(()=>({items:[]}));
  const boxes=[];
  for(const item of text.items){
    if(!item.str?.trim()||!item.width)continue;
    const [a,b,c,d,left,baseline]=pdf.Util.transform(vp.transform,item.transform);
    if(Math.abs(a)<Math.abs(b))continue;
    const ht=Math.hypot(c,d);
    const box={text:item.str,x:left/vp.width,y:(baseline-.85*ht)/vp.height,
      w:item.width*scale/vp.width,h:ht*1.12/vp.height,score:1};
    if (box.x+box.w>0 && box.x<1 && box.y+box.h>0 && box.y<1)boxes.push(box);
    if(boxes.length>3000)break;
  }
  return {canvas,boxes:boxes.slice(0,3000),truncated:boxes.length>3000};
}
async function record(canvas,boxes,signal,progress){
  let method='PDF 文本',notice='';
  let fields=extract(boxes);
  if(columns.some(([k])=>!fields[k].raw)){
    try{
      const result=await ocr(canvas,signal,progress);
      const read=extract(result.boxes);
      const hasText=columns.some(([k])=>fields[k].raw);
      if(!hasText) {
        if(result.boxes.length || !boxes.length) {
          fields=read;
          boxes=result.boxes;
          method='图片识别';
        }
      } else {
        for(const [key] of columns)if(!fields[key].raw && read[key].raw){
          fields[key]=read[key];
          method='PDF 文本和图片识别';
        }
        if(method!=='PDF 文本')boxes=result.boxes;
      }
      if(result.partial)notice='版面内容较多，仅识别了前 110 个文字区域，请检查遗漏。';
    }catch(e){
      checkAbort(signal);
      console.warn('OCR',e);
      notice='本页的图片识别未完成，可对照原件手动填写，或使用新版 Chrome / Edge 重试。';
      if(!boxes.length)method='人工录入';
    }
  }
  checkAbort(signal);
  const text=rowsOf(boxes).map(row=>row.map(b=>b.text).join('  ')).join('\n');
  if(!text && !notice)notice='没有读到清晰文字，请对照原件填写或重新上传清晰的正面图。';
  const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
  if(!image)throw Error('预览生成失败');
  checkAbort(signal);
  return {fields,values:Object.fromEntries(columns.map(([key])=>[key,fields[key].value])),
    method,notice,text,url:URL.createObjectURL(image),width:canvas.width,height:canvas.height,confirmed:false};
}
async function fileType(file){
  if(!file.size)throw Error('文件为空');
  if(file.size>20*1024*1024)throw Error('文件超过 20 MB，请压缩或拆分后重试');
  const data=new Uint8Array(await file.slice(0,1024).arrayBuffer());
  const ascii=String.fromCharCode(...data);
  if(ascii.includes('%PDF-'))return 'pdf';
  if(ascii.startsWith('\x89PNG\r\n\x1a\n') || ascii.startsWith('\xff\xd8\xff') ||
    (ascii.startsWith('RIFF') && ascii.slice(8,12)==='WEBP')) return 'image';
  throw Error('文件格式不支持或内容已损坏，请选择 JPG、PNG、WebP 或 PDF');
}

export async function* pages(file,remaining,signal,progress,warn){
  const type=await fileType(file);
  checkAbort(signal);
  if(type==='image'){
    const canvas=await imagePage(file);
    try{
      yield {...await record(canvas,[],signal,progress),name:file.name,page:1,total:1,type};
    }finally{canvas.width=0;}
    return;
  }
  progress('正在打开 PDF');
  const {pdf,options}=await pdfLoader();
  checkAbort(signal);
  const task=pdf.getDocument({...options,data:new Uint8Array(await file.arrayBuffer())});
  const abort=()=>{task.destroy().catch(()=>{});};
  signal.addEventListener('abort',abort,{once:true});
  try{
    const doc=await task.promise;
    const total=doc.numPages;
    if(!total)throw Error('空白 PDF');
    const count=Math.min(total,remaining);
    if(count<total)warn(`PDF 共 ${total} 页，本批只读取前 ${count} 页。剩余页请拆分后另行试用。`);
    for(let n=1;n<=count;n++){
      checkAbort(signal);
      const report=s=>progress(`第 ${n} / ${total} 页，${s}`);
      report('正在读取 PDF');
      let page,canvas;
      try{
        page=await doc.getPage(n);
        const rendered=await pdfPage(pdf,page);
        canvas=rendered.canvas;
        if(rendered.truncated)warn('本页文字过多，仅读取前 3000 个文本片段，请核对遗漏。');
        yield {...await record(canvas,rendered.boxes,signal,report),name:file.name,page:n,total,type};
      }catch(e){
        checkAbort(signal);
        console.warn('PDF page',e);
        warn(`第 ${n} 页读取失败，请重新导出该页或改用截图。`);
      }finally{
        if(canvas)canvas.width=0;
        page?.cleanup();
      }
    }
  }catch(e){
    checkAbort(signal);
    if(e.name==='PasswordException')throw Error('PDF 已加密，请提供可直接打开的授权副本');
    console.warn('PDF',e);
    throw Error('PDF 无法打开，请检查是否损坏或重新导出');
  }finally{
    signal.removeEventListener('abort',abort);
    await task.destroy().catch(()=>{});
  }
}
