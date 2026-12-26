// Runs in a dedicated worker. Only raster data and bundled models enter it.
import * as ort from '../node_modules/onnxruntime-web/dist/ort.wasm.bundle.min.mjs';
let detector, reader, vocab;

function channels(img, width, height, detect, crop) {
  const canvas=new OffscreenCanvas(width,height);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  if(crop) ctx.drawImage(img,...crop,0,0,width,height);
  else ctx.drawImage(img,0,0,width,height);
  const rgba=ctx.getImageData(0,0,width,height).data;
  const n=width*height;
  const buf=new Float32Array(n*3);
  for(let c=0;c<3;c++) {
    const mean=detect?[.485,.456,.406][c]:.5;
    const std=detect?[.229,.224,.225][c]:.5;
    for(let i=0;i<n;i++) buf[c*n+i]=(rgba[4*i+2-c]/255-mean)/std;
  }
  return new ort.Tensor('float32',buf,[1,3,height,width]);
}

// Connected components of the detector heat map. A small horizontal dilation
// joins broken strokes without merging neighboring lines of a printed form.
function regions(prob,w,h) {
  const mask=new Uint8Array(w*h);
  const queue=new Int32Array(w*h);
  const boxes=[];
  for(let p=0;p<prob.length;p++){
    if(prob[p]<.30)continue;
    mask[p]=1;
    if(p%w>0)mask[p-1]=1;
    if(p%w<w-1)mask[p+1]=1;
  }
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue;
    let l=w,r=0,t=h,b=0,peak=0,head=0,end=1;
    mask[i]=0;
    queue[0]=i;
    while(head<end){
      const p=queue[head++],x=p%w,y=(p/w)|0;
      l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y);
      peak=Math.max(peak,prob[p]);
      for(let yy=Math.max(0,y-1);yy<=Math.min(y+1,h-1);yy++)
        for(let xx=Math.max(0,x-1);xx<=Math.min(x+1,w-1);xx++){
          const z=yy*w+xx;
          if(mask[z]){mask[z]=0;queue[end++]=z;}
        }
    }
    const bw=r-l+1,bh=b-t+1;
    if(bw<5 || bh<3 || end<13 || peak<.62 || bh>bw*2.5)continue;
    const pad=Math.max(2,bh*.46);
    const x=Math.max(0,l-pad),y=Math.max(0,t-pad);
    boxes.push({x:x/w,y:y/h,w:(Math.min(w,r+1+pad)-x)/w,h:(Math.min(h,b+1+pad)-y)/h});
  }
  return boxes.sort((a,b)=>a.y-b.y || a.x-b.x);
}
async function infer(session,tensor) {
  const out=await session.run({[session.inputNames[0]]:tensor});
  tensor.dispose();
  return out[session.outputNames[0]];
}
async function decode(img,box) {
  const crop=[box.x*img.width,box.y*img.height,box.w*img.width,box.h*img.height];
  const width=Math.max(16,Math.min(1200,Math.round(48*crop[2]/crop[3])));
  const result=await infer(reader,channels(img,width,48,false,crop));
  const [,steps,size]=result.dims;
  const a=result.data;
  if (size!==vocab.length) throw new Error('Invalid OCR dictionary');
  let prev=0,text='',total=0,count=0;
  for(let i=0;i<steps;i++){
    let best=0;
    const base=i*size;
    for(let j=1;j<size;j++) if(a[base+j]>a[base+best])best=j;
    if(best!==prev && best!==0){
      text+=vocab[best];
      total+=a[base+best];
      count++;
    }
    prev=best;
  }
  result.dispose();
  return {...box,text:text.trim(),score:count?total/count:0};
}
async function read(img){
  const scale=Math.min(1024/Math.max(img.width,img.height),1.5);
  const [w,h]=[img.width,img.height].map(d=>Math.max(32,Math.round(d*scale/32)*32));
  const map=await infer(detector,channels(img,w,h,true));
  const areas=regions(map.data,w,h);
  map.dispose();
  const found=[];
  const cap=110;
  for(const box of areas.slice(0,cap)){
    const line=await decode(img,box);
    if(line.text && line.score>.50)found.push(line);
  }
  return {boxes:found,partial:areas.length>cap};
}

self.onmessage=async ({data})=>{
  try{
    if(data.init){
      ort.env.logLevel='error';
      ort.env.wasm.numThreads=1;
      ort.env.wasm.proxy=false;
      ort.env.wasm.wasmBinary=data.binary;
      const create=bytes=>ort.InferenceSession.create(bytes,{executionProviders:['wasm'],graphOptimizationLevel:'all'});
      detector=await create(data.det);
      reader=await create(data.rec);
      vocab=data.vocab;
      self.postMessage({ready:true});
    }else{
      self.postMessage(await read(data.img));
    }
  }catch(e){
    self.postMessage({error:String(e?.message||e)});
  }finally{
    data.img?.close();
  }
};
