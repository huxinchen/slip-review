// Shared by the PDF text reader, OCR worker output, editor and export.
export const columns = [
  ['id','单号','输入单据编号'],
  ['date','日期','YYYY-MM-DD'],
  ['amount','金额','按原件填写，保留两位小数']
];

const tidy = s => String(s ?? '').normalize('NFKC').trim();
const compact = s => tidy(s).replace(/\s+/g,'');
export function validate(key, input) {
  const s = tidy(input);
  if (!s) return '';
  if (key === 'id') {
    // Keep identifiers textual, including leading zeroes.
    return /^(?=.{1,64}$)[A-Za-z0-9\u3400-\u9fff][A-Za-z0-9\u3400-\u9fff._/-]*$/.test(s) ? s : '';
  }
  if (key === 'date') {
    const m = /^((?:19|20)\d{2})(?:[-./年](\d{1,2})[-./月](\d{1,2})日?|(\d{2})(\d{2}))$/.exec(s);
    if (!m) return '';
    const y=+m[1], month=+(m[2]||m[4]), d=+(m[3]||m[5]);
    const dt = new Date(Date.UTC(y,month-1,d));
    if (dt.getUTCFullYear()!==y || dt.getUTCMonth()!==month-1 || dt.getUTCDate()!==d) return '';
    return dt.toISOString().slice(0,10);
  }
  if (!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)\.\d{2}$/.test(s)) return '';
  const cleaned = s.replaceAll(',','').replace(/^(-?)0+(?=\d)/,'$1');
  return cleaned.replace(/\D/g,'').length<=15 ? cleaned : '';
}

export function rowsOf(boxes) {
  const lines = [];
  for (const b of [...boxes].filter(b=>b.text.trim()).sort((p,q)=>p.y+p.h/2-q.y-q.h/2)) {
    const mid = b.y+b.h/2;
    const row = lines.findLast(r => Math.abs(mid-r.mid)<Math.max(r.h,b.h)*.48);
    if (row) {
      row.parts.push(b);
      row.mid += (mid-row.mid)/row.parts.length;
      row.h = Math.max(row.h,b.h);
    } else lines.push({parts:[b],mid,h:b.h});
  }
  return lines.map(r=>r.parts.sort((a,b)=>a.x-b.x));
}

const idLabel = /(?:物流单号|托运单号|快递单号|运单号码?|回单(?:编号|号码?)|发票号码?|发票编号|收据(?:编号|号码?)|订单(?:编号|号码?)|单据(?:编号|号码?)|凭证(?:编号|号码?)|流水号|运单编号|单号|票号|编号|(?:slip|receipt|invoice|tracking|waybill|order|delivery|dispatch|document|reference|ref)(?:number|no\.?|id|#)|^no\.)[:：#.]*/i;
const dateLabel = /(?:签收日期|开票日期|出单日期|发货日期|日期|开票时间|签收时间|date)[:：]*/i;
const moneyLabel = /(?:价税合计|金额合计|合计金额|应付金额|总金额|实付金额|应收金额|实收金额|实付|合计|总计|小写|金额|grandtotal|totalamount|amountdue|(?<!sub)total|amount|balance(?:due)?)[：:]*/i;
const dateToken = /(?<!\d)(?:19|20)\d{2}(?:[年./-]\d{1,2}[月./-]\d{1,2}日?|\d{4})(?!\d)/;
const moneyPrefix = /^(?:[:：=]|\((?:小写|元|人民币|INR|USD|CNY|RMB|EUR)\)|(?:人民币|元|INR|CNY|RMB|USD|EUR)|[¥￥$€₹])+/i;
const digitMoney = /^[-−]?\d[\d,]*(?:\.\d*)?/;
const group = boxes => {
  const x = Math.min(...boxes.map(b=>b.x)), y = Math.min(...boxes.map(b=>b.y));
  return {x,y,w:Math.max(...boxes.map(b=>b.x+b.w))-x,h:Math.max(...boxes.map(b=>b.y+b.h))-y};
};
const error = {id:'请核对单号',date:'日期无效，请核对年月日',amount:'请核对金额，需有两位小数'};
export function inputError(key, input) {
  if (!tidy(input)) return '请填写'+columns.find(c=>c[0]===key)[1];
  return validate(key,input) ? '' : error[key];
}

// A label and its value may be in separate text runs. Map character offsets back
// to boxes so the operator can find the exact line on the source page.
export function extract(boxes) {
  const rows = rowsOf(boxes);
  const candidates = {id:[], date:[], amount:[]};
  for (const parts of rows) {
    const tokens=parts.map(b=>compact(tidy(b.text).replace(/(\d)\s+(?=\d\d?:\d\d)/g,'$1T')));
    const str=tokens.join('');
    const put=(key,raw,offset,rank)=>{
      if(!raw || offset<0) return;
      let pos=0;
      const selected = parts.filter((p,i)=>{
        const left=pos;
        pos+=tokens[i].length;
        return left<offset+raw.length && pos>offset;
      });
      if (!selected.length) return;
      const score=Math.min(...selected.map(p=>p.score??1));
      candidates[key].push({raw,rank,box:group(selected),score});
    };
    const identifiers=[...str.matchAll(new RegExp(idLabel,'ig'))];
    for (const im of identifiers) {
      const part=str.slice(im.index+im[0].length);
      const match=/^[A-Za-z0-9][A-Za-z0-9_./-]{1,63}/.exec(part)?.[0];
      // A following field on the same line is not part of an ID.
      const raw = match?.split(/(?:date|amount|total|time|tel|phone|currency)/i)[0];
      if (raw && /\d/.test(raw)) put('id',raw,im.index+im[0].length,/^(?:编号|no\.)/i.test(im[0])?2:4);
    }
    const dated=dateLabel.test(str);
    for (const date of str.matchAll(new RegExp(dateToken,'g'))) {
      const labelled=dateLabel.test(str.slice(0,date.index));
      if (labelled || /[-年./]/.test(date[0])) put('date',date[0],date.index,labelled?3:1);
    }

    // Prefer totals over line-item amounts. Do not convert a cut-off decimal
    // or a date fragment into a different, apparently valid amount.
    for (const label of str.matchAll(new RegExp(moneyLabel,'ig'))) {
      const pos=label.index+label[0].length;
      const tail=str.slice(pos);
      const cleaned=tail.replace(moneyPrefix,'');
      const value=cleaned.match(digitMoney)?.[0];
      if (value && !/^[.,\d%]/.test(cleaned.slice(value.length))) {
        const rank=/价税合计|小写|实付|grandtotal|amountdue/i.test(label[0])?5:
          /总|合计|实收|应付|total/i.test(label[0])?4:3;
        put('amount',value,pos+tail.length-cleaned.length,rank);
      }
    }
    let pos=0;
    for (const token of tokens) {
      if(!identifiers.length && !dated && !moneyLabel.test(str) && !/电话|联系|手机|账号|税号|tel|phone|account/i.test(str)
         && /^(?=.{6,36}$)(?:[A-Za-z]+[-_]?)?\d{5,}(?:[-_][A-Za-z0-9]+)*$/.test(token)
         && !dateToken.test(token)) put('id',token,pos,1);
      const num=token.replace(moneyPrefix,'').replace(/(?:元|INR|CNY|RMB|USD|EUR)$/i,'');
      if (!/税率|税额|单价|数量|折扣|subtotal|discount|unitprice/i.test(str)
          && /^-?\d[\d,]*\.\d{1,2}$/.test(num)) {
        put('amount',num,pos+token.indexOf(num),num===token?1:2);
      }
      pos+=token.length;
    }
  }
  const result={};
  for (const [key,name] of columns) {
    const all=candidates[key].sort((a,b)=>b.rank-a.rank||b.score-a.score);
    const best=all[0];
    if(!best) {
      result[key]={raw:'',value:'',reason:'未找到'+name};
      continue;
    }
    const rivals=all.filter(c=>c.rank===best.rank && c.raw!==best.raw);
    const valid=validate(key,best.raw);
    const reason=rivals.length?'发现多个'+name+'，请对照原件':
      !valid?error[key]:best.score<.86?'识别不清，请对照原件':'';
    result[key]={...best,raw:rivals.length?[...new Set([best,...rivals].map(r=>r.raw))].slice(0,4).join(' / '):best.raw,
      value:reason?'':valid,reason};
  }
  return result;
}

export function duplicatePeers(row, all) {
  const no=validate('id',row.values.id);
  return no ? all.filter(other=>other!==row && validate('id',other.values.id)===no) : [];
}
export function issues(row,all) {
  const reasons = columns.map(([k])=>inputError(k,row.values[k])||'').filter(Boolean);
  if(duplicatePeers(row,all).length) reasons.unshift('单号重复');
  return reasons;
}
export function rowStatus(row,all) {
  if (row.confirmed) return '已确认';
  return issues(row,all).length?'待复核':'待确认';
}
