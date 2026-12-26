import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,extract,columns,rowStatus,duplicatePeers} from '../src/fields.js';
import {workbook} from '../src/excel.js';
import {unzipSync,strFromU8} from 'fflate';

const fixture=(...lines)=>lines.flatMap((line,i)=>line.split('|').map((text,j)=>({text,x:.1+j*.25,y:i*.12,w:.21,h:.04})));
const values=fields=>columns.map(([k])=>fields[k].value);
test('中文印刷单据，同一行的多个字段和前导零',()=>{
  assert.deepEqual(values(extract(fixture('运单号：001029 | 签收日期 2026年2月8日','合计金额（元）：￥1,245.06'))),['001029','2026-02-08','1245.06']);
  assert.deepEqual(values(extract(fixture('发票号码：04510006700123456789', '开票日期：2026年12月23日','金额：88.68','税额：11.32','价税合计（小写）¥100.00'))),['04510006700123456789','2026-12-23','100.00']);
});
test('英文单据、紧凑日期和负金额',()=>{
  assert.deepEqual(values(extract(fixture('Invoice No. |IN-20260909','Date: |20260909','Grand total: USD -100.00'))),['IN-20260909','2026-09-09','-100.00']);
  assert.deepEqual(values(extract(fixture('SLIP NUMBER|00000487','DATE|2026-12-19','AMOUNT (INR)|2875.4'))),['00000487','2026-12-19','']);
});
test('无效日期、金额不补位、零金额保留',()=>{
  for(const s of ['2026-02-29','2024-06-31','2026-13-02','20260001','12/12/26'])assert.equal(validate('date',s),'');
  assert.equal(validate('date','2024/2/29'),'2024-02-29');
  for(const s of ['10','10.','10.9','1,00.02','1.123','2e8','', '10000000000000.10'])assert.equal(validate('amount',s),'');
  assert.equal(validate('amount','０．００'),'0.00');
  assert.equal(validate('id','001249'),'001249');
});
test('候选值冲突、低分及非单据',()=>{
  const ambiguous=extract(fixture('回单号 100081','回单号 100082','金额 987.65','金额 109.90'));
  assert.equal(ambiguous.id.value,'');assert.equal(ambiguous.amount.value,'');
  assert.match(ambiguous.id.reason,/多个/);
  assert.equal(extract(fixture('单号 000001 单号 000002')).id.value,'');
  assert.equal(extract(fixture('签收日期 2026-10-01 至 2026-10-07')).date.value,'');
  assert.equal(extract(fixture('签收时间 2026-12-01 11:33:12')).date.value,'2026-12-01');
  assert.deepEqual(values(extract(fixture('联系电话 18610001001','个人资料','税额 10.00'))),['','','']);
  assert.equal(extract([{text:'合计 24.75',score:.7,x:0,y:0,w:.3,h:.2}]).amount.value,'');
});
test('相同编号双向提示，未确认值只入复核记录，带等号的文件名仍是文本',async()=>{
  const fields=extract(fixture('单号 000123','日期 2026年12月26日','金额 99.90'));
  const original={name:'=4+4 & <tag>.pdf',page:1,values:{id:'000123',date:'2026-12-26',amount:'99.90'},fields,method:'PDF 文本',confirmed:true};
  const copy={...original,page:2,confirmed:false,values:{...original.values,amount:''}};
  const rows=[original,copy];
  assert.equal(duplicatePeers(original,rows).length,1);
  assert.equal(rowStatus(copy,rows),'待复核');
  const files=unzipSync(new Uint8Array(await workbook(rows).arrayBuffer()));
  const a=strFromU8(files['xl/worksheets/sheet1.xml']),b=strFromU8(files['xl/worksheets/sheet2.xml']);
  assert.match(a,/000123/);assert.match(a,/=4\+4 &amp; &lt;tag&gt;/);
  assert.doesNotMatch(a+b,/<f[ >]/);
  assert.doesNotMatch(a,/row r="3"/);assert.match(b,/row r="3"/);assert.match(b,/<c r="F3" s="2"\/>/);
  copy.values.id='123';assert.equal(duplicatePeers(original,rows).length,0);
});
