import {gunzipSync,unzipSync} from 'fflate';

export async function asset(name) {
  const source=document.getElementById('asset-'+name);
  if(source) {
    const s=source.textContent;
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    return gunzipSync(bytes);
  }
  const res=await fetch('./assets/'+name+'.bin',{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!res.ok)throw Error('组件加载失败，请刷新后重试');
  return gunzipSync(new Uint8Array(await res.arrayBuffer()));
}

export async function archive(name){return unzipSync(await asset(name));}
export async function moduleUrl(name){
  return URL.createObjectURL(new Blob([await asset(name)],{type:'text/javascript'}));
}
export async function examples(){
  const docs=await archive('examples');
  return Object.entries(docs).map(([name,bytes])=>new File([bytes],name,{type:name.endsWith('.pdf')?'application/pdf':'image/jpeg'}));
}
export function save(blob, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),20000);
}
