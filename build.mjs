import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {zipSync} from 'fflate';

process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const read = f=>fs.readFileSync(f);
const txt = f=>read(f).toString('utf8');
const out = 'dist';
const dest = out+'/单据复核_免费试用.html';
const website = {};
const included = [];
const pdf='node_modules/pdfjs-dist/';
const ort='node_modules/onnxruntime-web/dist/';
const licenses='licenses/';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function model(filename,expected){
  const data=read('models/'+filename);
  if(digest(data)!==expected)throw Error('SHA-256 mismatch: '+filename);
  return data;
}
const pack=(id,raw)=>{
  const zipped=gzipSync(raw,{level:7});
  website['assets/'+id+'.bin']=[zipped,{level:0}];
  included.push(`<script type="application/octet-stream" id="asset-${id}">${zipped.toString('base64')}</script>`);
};
pack('det',model('ch_PP-OCRv4_det_infer.onnx','d2a7720d45a54257208b1e13e36a8479894cb74155a5efe29462512d42f49da9'));
pack('rec',model('ch_PP-OCRv4_rec_infer.onnx','48fc40f24f6d2a207a2b1091d3437eb3cc3eb6b676dc3ef9c37384005483683b'));
pack('wasm',read(ort+'ort-wasm-simd-threaded.wasm'));
pack('vocab',model('vocab.json','af9fe1d12041a2e79322378dc3e7290ef61aeced0f47390e142bb4d9f29600df'));
const ocr=await build({entryPoints:['src/ocr-worker.js'],write:false,bundle:true,
  format:'iife',target:'es2022',minify:true,external:['node:*'],
  // ORT resolves a relative WASM name even when wasmBinary is supplied.
  // A Blob URL cannot act as a base. This virtual URL is never requested.
  banner:{js:'const engineBase = (location.origin === "null" ? "app://local" : location.origin) + "/ort.mjs";'},
  define:{'import.meta.url':'engineBase'}});
pack('ocr',ocr.outputFiles[0].contents);
pack('pdf',read(pdf+'build/pdf.min.mjs'));
pack('pdfworker',read(pdf+'build/pdf.worker.min.mjs'));
const resources={};
const notes=[
  '单据复核免费试用版',
  'Slip Review 1.0.0 (https://github.com/huxinchen/slip-review)',
  txt('LICENSE'),
  'PaddleOCR PP-OCRv4 (models and dictionary from RapidOCR 1.4.4) — Apache 2.0',
  'https://github.com/PaddlePaddle/PaddleOCR',
  'https://github.com/RapidAI/RapidOCR',
  'ONNX Runtime Web 1.23.2 — MIT (https://github.com/microsoft/onnxruntime)',
  'Mozilla PDF.js 5.4.624 — Apache 2.0 (https://github.com/mozilla/pdf.js)',
  'fflate 0.8.2 — MIT (https://github.com/101arrowz/fflate)',
  ...['PaddleOCR.txt','RapidOCR.txt','onnxruntime_LICENSE.txt','onnxruntime_ThirdPartyNotices.txt'].map(f=>f+'\n'+txt(licenses+f)),
  'PDF.js\n'+txt(pdf+'LICENSE'),'fflate\n'+txt('node_modules/fflate/LICENSE')
];
for(const dir of ['cmaps','standard_fonts','wasm']){
  for(const name of fs.readdirSync(pdf+dir).sort()){
    const file=pdf+dir+'/'+name;
    if(name.startsWith('LICENSE')) notes.push(dir+'/'+name+'\n'+txt(file));
    else resources[name]=read(file);
  }
}
pack('notices',notes.join('\n\n'));
const mtime=new Date(2026,0,1);
pack('pdfresources',zipSync(resources,{level:0,mtime}));
pack('examples',zipSync({'回单_01.jpg':read('samples/slip1.jpg'),'配送回单.pdf':read('samples/delivery.pdf'),'回单_03.jpg':read('samples/slip3.jpg')},{level:0,mtime}));
const bundled=await build({entryPoints:['src/app.js'],write:false,bundle:true,format:'iife',target:'es2022',minify:true,charset:'utf8',legalComments:'none'});
const app=bundled.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
function html(single){
  return txt('src/template.html')
    .replace('/*STYLE*/',()=>txt('src/style.css'))
    .replace('/*APP*/',()=>app)
    .replace('<!--EMBED-->',()=>single?included.join('\n'):'')
    .replace('<!--POLICY-->',single?'':"'self' ");
}
const one=html(true);
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(dest,one);
fs.writeFileSync(out+'/SlipReview-offline.zip',zipSync({
  '单据复核_免费试用.html':Buffer.from(one),
  'LICENSE.txt':read('LICENSE'),
  '使用说明.txt':Buffer.from('\uFEFF'+txt('使用说明.txt').replace(/\r?\n/g,'\r\n'))
},{level:6,mtime}));
website['index.html']=Buffer.from(html(false));
fs.writeFileSync(out+'/SlipReview-site.zip',zipSync(website,{mtime}));
const downloads=['SlipReview-offline.zip','SlipReview-site.zip'];
fs.writeFileSync(out+'/SHA256SUMS.txt',downloads.map(name=>digest(read(out+'/'+name))+'  '+name+'\n').join(''));
console.log(dest, (Buffer.byteLength(one)/1048576).toFixed(1)+' MiB');
