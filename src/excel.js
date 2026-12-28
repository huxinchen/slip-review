// Two fixed OOXML record layouts. Keep all input strings literal, including
// text starting with an equals sign, and only emit typed validated numbers.
import {en,tr} from './locale.js';
import {zipSync,strToU8} from 'fflate';
import {columns,validate,rowStatus,issues,duplicatePeers} from './fields.js';

const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const esc=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,'')
  .replace(/_x[0-9a-f]{4}_/gi,code=>'_x005F_'+code.slice(1))
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const letter=i=>String.fromCharCode(65+i);
const cell=(v,s=0)=>({v,s});
const literal=v=>cell(v,2);
function dateCell(value){
  const dt=validate('date',value);
  if(!dt)return literal(value);
  const serial=Date.parse(dt+'T00:00:00Z')/86400000+25569;
  return cell(serial<61?serial-1:serial,3);
}
function amountCell(v) {
  const amount=validate('amount',v);
  return amount?cell(Number(amount),4):literal(v);
}
function confirmedLine(row,rows){
  const {id,date,amount}=row.values;
  return [literal(validate('id',id)),dateCell(date),amountCell(amount),
    cell(row.name),cell(row.page),cell(duplicatePeers(row,rows).length?tr('有同号单据'):'')];
}
function auditLine(row,rows){
  const {id,date,amount}=row.values;
  const notes=columns.flatMap(([k,name])=>{
    const original=row.fields[k];
    const diff=original.value!==row.values[k];
    return [original.reason?name+'原值需核对':'',diff?name+'已编辑':''].filter(Boolean);
  });
  const reasons=[...new Set([...issues(row,rows),...notes,row.notice].filter(Boolean))];
  return [cell(row.name),cell(row.page),cell(tr(rowStatus(row,rows))),literal(id),dateCell(date),amountCell(amount),
    ...columns.map(([k])=>literal(row.fields[k].raw)),cell(reasons.map(tr).join(en?', ':'，')),cell(tr(row.method))];
}
function sheet(headers,widths,records){
  const end=letter(headers.length-1)+(records.length+1);
  const rows=[headers.map(s=>cell(tr(s),1)),...records].map((row,i)=>{
    let lines=1;
    const cells=row.map(({v,s},j)=>{
      const ref=letter(j)+(i+1);
      if(v==='')return `<c r="${ref}" s="${s}"/>`;
      if(typeof v==='number')return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
      const size=[...v].reduce((n,c)=>n+(c.charCodeAt(0)>255?2:1.2),0);
      lines=Math.max(lines,Math.ceil(size/(widths[j]-2)));
      return `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    }).join('');
    return `<row r="${i+1}" ht="${Math.min(404,lines*18+6)}" customHeight="1">${cells}</row>`;
  }).join('');
  const cols=widths.map((width,i)=>`<col min="${i+1}" max="${i+1}" width="${width}" customWidth="1"/>`).join('');
  return `<worksheet xmlns="${ns}"><dimension ref="A1:${end}"/>
    <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
    <cols>${cols}</cols><sheetData>${rows}</sheetData><autoFilter ref="A1:${end}"/></worksheet>`;
}

const styles=`<styleSheet xmlns="${ns}">
<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts>
<fonts count="2">
<font><sz val="10"/><name val="Helvetica Neue"/></font>
<font><b/><sz val="10"/><color rgb="FF13594D"/><name val="Helvetica Neue"/></font>
</fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDFF4EE"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="5">${[0,0,49,164,4].map((fmt,i)=>`<xf numFmtId="${fmt}" fontId="${i===1?1:0}" fillId="${i===1?2:0}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="${i===1?'center':i>=3?'right':'general'}" wrapText="1"/></xf>`).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

function relations(items){
  return `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([type,target],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
}
export function workbook(rows){
  const good=rows.filter(r=>r.confirmed && columns.every(([key])=>validate(key,r.values[key])));
  const parts={
    '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    ${[['workbook','sheet.main'],['styles','styles'],['worksheets/sheet1','worksheet'],['worksheets/sheet2','worksheet']].map(([name,type])=>`<Override PartName="/xl/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${type}+xml"/>`).join('')}</Types>`,
    '_rels/.rels':relations([['officeDocument','xl/workbook.xml']]),
    'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><bookViews><workbookView activeTab="${good.length?0:1}"/></bookViews><sheets><sheet name="${tr('已确认')}" sheetId="1" r:id="rId1"/><sheet name="${tr('复核记录')}" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':relations([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']]),
    'xl/styles.xml':styles,
    'xl/worksheets/sheet1.xml':sheet(['单号','日期','金额（原币）','来源文件','页码','提示'],[25,17,24,34,10,22],good.map(r=>confirmedLine(r,rows))),
    'xl/worksheets/sheet2.xml':sheet(['来源文件','页码','复核状态','当前单号','当前日期','当前金额（原币）','原识别单号','原识别日期','原识别金额','复核说明','识别方式'],[32,10,15,24,18,24,24,21,22,45,25],rows.map(r=>auditLine(r,rows)))
  };
  return new Blob([zipSync(Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,strToU8(xml+v)])))],
    {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
