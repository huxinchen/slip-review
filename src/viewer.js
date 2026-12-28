import {tr} from './locale.js';
const get=id=>document.getElementById(id);
const viewer=get('viewer'),page=get('page'),stage=get('stage'),mark=get('mark');
let current, zoom=1, angle=0, drag;
function layout(reset=false) {
  if(!current||!viewer.clientWidth)return;
  const side=angle%180!==0;
  const w=side?current.height:current.width,h=side?current.width:current.height;
  const ratio=Math.min((viewer.clientWidth-32)/w,(viewer.clientHeight-32)/h)*zoom;
  const px=n=>n*ratio+'px';
  page.style.width=px(current.width);
  page.style.height=px(current.height);
  page.style.transform=`translate(-50%, -50%) rotate(${angle}deg)`;
  stage.style.width=px(w);
  stage.style.height=px(h);
  get('fit').textContent=Math.round(zoom*100)+'%';
  get('in').disabled=zoom>=5;
  get('out').disabled=zoom<=.75;
  viewer.classList.toggle('move',zoom>1);
  if(reset){
    viewer.scrollLeft=(viewer.scrollWidth-viewer.clientWidth)/2;
    viewer.scrollTop=(viewer.scrollHeight-viewer.clientHeight)/2;
  }
}
export function showSource(row){
  if(current===row)return;
  current=row;
  zoom=1; angle=0;
  mark.hidden=true;
  if(!row){get('source').removeAttribute('src');return;}
  get('source').src=row.url;
  layout(true);
}
export function highlight(box){
  mark.hidden=!box;
  if(!box)return;
  Object.assign(mark.style,{left:box.x*100+'%',top:box.y*100+'%',width:box.w*100+'%',height:box.h*100+'%'});
  if(zoom>1){
    const b=mark.getBoundingClientRect(),v=viewer.getBoundingClientRect();
    viewer.scrollBy(b.left-v.left+(b.width-v.width)/2,b.top-v.top+(b.height-v.height)/2);
  }
}
function expand(yes){
  get('original').classList.toggle('full',yes);
  document.body.classList.toggle('expanded',yes);
  const label=tr(yes?'退出全屏':'全屏查看');
  get('expand').setAttribute('aria-label',label);
  get('expand').title=label;
  zoom=1;
  layout(true);
}
get('expand').onclick=()=>expand(!document.body.classList.contains('expanded'));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && document.body.classList.contains('expanded'))expand(false);
});
get('fit').onclick=()=>{zoom=1;layout(true);};
get('in').onclick=()=>{zoom=Math.min(5,zoom+.5);layout(true);};
get('out').onclick=()=>{zoom=Math.max(.75,zoom-.5);layout(true);};
get('rotate').onclick=()=>{angle=(angle+90)%360;layout(true);};
viewer.onpointerdown=e=>{
  if(zoom<=1||e.button!==0||e.pointerType==='touch')return;
  drag={x:e.clientX+viewer.scrollLeft,y:e.clientY+viewer.scrollTop};
  viewer.setPointerCapture(e.pointerId);
};
viewer.onpointermove=e=>{
  if(!drag)return;
  viewer.scrollLeft=drag.x-e.clientX;
  viewer.scrollTop=drag.y-e.clientY;
};
viewer.onlostpointercapture=()=>{drag=null;};
new ResizeObserver(()=>layout()).observe(viewer);
