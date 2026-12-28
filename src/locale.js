// Translate only interface text. Never scan the imported document or field values.
const labels = {
  "本页文字过多，仅读取前 3000 个文本片段，请核对遗漏。": "Only the first 3,000 text fragments were read. Check for omissions.",
  "预览生成失败": "Preview unavailable",
  "识别超时": "OCR timed out",
  "无法加载识别组件": "Could not load OCR",
  "页面尺寸无效": "Invalid page size",
  "PDF 字体或解码组件不可用": "PDF fonts or decoder unavailable",
  "1　选择单据": "1　Choose documents",
  "可多选或拖放 JPG、PNG、WebP 和 PDF，也可粘贴截图。每个文件最多 20 MB，每批最多 10 页，可重复免费使用。多页 PDF 逐页处理，超出本批页数的部分会提示另行拆分。": "Select, drop or paste JPG, PNG, WebP or PDF files. Each file can be up to 20 MB. Split long documents into batches of up to ten pages.",
  "2　对照原件核实": "2　Review each field",
  "适合正向、清晰且带字段名称的中英文打印单据。点击输入框可定位识别位置。修改会取消本页的确认状态。单号保留开头的零，日期按年、月、日填写，金额按原币种填写两位小数。": "Use clear, upright documents with labels. Click a field to locate it. Editing clears confirmation. Preserve leading zeros. Use YYYY-MM-DD and two decimal places in the original currency.",
  "手写、复杂表格、模糊照片或一页多张单据容易识错。图片每页最多读取 110 个文字区域。遇到无法核实的内容请先留空，重复单号请逐页核对。": "Check handwriting, complex tables and pages with multiple receipts carefully. The app reads up to 110 text regions per image. Leave uncertain values blank and review repeated IDs.",
  "3　导出 Excel": "3　Export Excel",
  "「已确认」只收录手动确认的单据。「复核记录」保留全部已读页面的识别值、当前值、来源和疑点。文件读取失败的页面不会写入表格。": "Confirmed includes approved rows. Review log preserves the source, initial reading, edited values and issues for every page successfully read.",
  "数据与隐私": "Privacy",
  "无需注册或付费。识别在浏览器中完成，文件和识别结果不会发送到服务器。刷新、清空或关闭页面会丢失当前工作，请先导出保存。建议使用新版 Chrome 或 Edge。": "Files stay on your device. Refreshing or closing the tab clears your work. Export first. Recent Chrome or Edge is recommended.",
  "单据复核": "Slip Review",
  "免费试用": "Free",
  "文件仅在本机处理": "On device",
  "使用说明": "Help",
  "关闭提示": "Dismiss",
  "单据转": "Receipts to",
  "自动提取单号、日期和金额，对照原件核对后导出表格。": "Extract IDs, dates and amounts. Check the originals and export a workbook.",
  "拖放图片或 PDF 到这里": "Drop images or PDFs here",
  "JPG、PNG、WebP、PDF": "JPG, PNG, WebP, PDF",
  "单个文件 ≤ 20 MB": "20 MB per file",
  "每批最多 10 页": "10 pages per batch",
  "选择文件": "Choose files",
  "识别效果预览": "Preview",
  "示例数据": "Sample",
  "用示例试一试": "Try sample",
  "模拟单据预览": "Sample receipts",
  "来源文件": "File",
  "单号": "ID",
  "日期": "Date",
  "金额": "Amount",
  "复核状态": "Status",
  "已确认": "Confirmed",
  "待确认": "Pending",
  "待复核": "Check",
  "金额待核": "Check",
  "清空": "Clear",
  "添加文件": "Add files",
  "导出 Excel": "Export Excel",
  "原件预览": "Original",
  "缩小": "Zoom out",
  "放大": "Zoom in",
  "恢复适合窗口大小": "Fit to window",
  "向右旋转预览": "Rotate right",
  "全屏查看": "Full screen",
  "退出全屏": "Exit full screen",
  "当前单据原件": "Original document",
  "上一页": "Previous page",
  "下一页": "Next page",
  "核对字段": "Review fields",
  "识别原文": "Raw text",
  "单据清单": "Documents",
  "仅看未确认": "Pending only",
  "移除": "Remove",
  "全部已确认，可导出 Excel。": "All confirmed. Ready to export.",
  "适用于印刷清晰、每页一张的单据。": "Use one printed receipt per page.",
  "识别结果请对照原件确认。": " Check the original before confirming.",
  "下载离线版": "Download offline ZIP",
  "正在读取单据": "Reading documents",
  "停止处理": "Stop",
  "关闭": "Close",
  "取消": "Cancel",
  "确定": "OK",
  "知道了": "OK",
  "下载开源组件许可": "Download licenses",
  "松开即可添加文件": "Drop to add files",
  "输入单据编号": "Enter ID",
  "按原件填写，保留两位小数": "Enter two decimal places",
  "定位": "Locate",
  "在原件上定位单号": "Locate ID",
  "在原件上定位日期": "Locate date",
  "在原件上定位金额": "Locate amount",
  "请核对单号": "Check the ID",
  "日期无效，请核对年月日": "Invalid date. Use YYYY-MM-DD",
  "请核对金额，需有两位小数": "Check the amount. Use two decimal places",
  "识别不清，请对照原件": "Uncertain reading. Check the original",
  "单号重复": "Duplicate ID",
  "有同号单据": "Duplicate ID",
  "同号": "Duplicate",
  "确认本页": "Confirm",
  "确认并继续": "Confirm & next",
  "复核示例单据": "Review samples",
  "复核单据": "Review documents",
  "上传自己的文件": "Use my files",
  "本页识别原文": "Recognized text",
  "模拟补拍显示金额为 2875.46，请手动填写。": "The sample retake shows 2875.46. Enter this amount manually.",
  "保留相同单号？": "Keep matching IDs?",
  "清单中已有相同单号。请确认这些记录都需要保留，以免重复计入。": "Another record has this ID. Check for duplicates before keeping both.",
  "仍然确认": "Keep both",
  "全部已确认，可以导出 Excel": "All confirmed. Ready to export.",
  "本页已确认，已切换到下一张": "Confirmed. Showing the next page.",
  "导出复核表": "Export review",
  "已生成 Excel，请查看浏览器下载列表": "Workbook ready. Check your downloads.",
  "未能导出": "Export failed",
  "请检查浏览器的下载权限后重试，当前复核内容仍保留在页面内。": "Check browser download permissions and retry. Your work is still here.",
  "清空本批单据？": "Clear this batch?",
  "本页的原件预览和复核记录将被清除。请先导出需要保留的结果。": "This removes all previews and edits. Export any results you need first.",
  "移除本页？": "Remove this page?",
  "换成自己的单据？": "Use your own documents?",
  "将清除本批示例，您的文件会单独识别。": "The samples will be removed before processing your files.",
  "开始识别": "Start",
  "本批已满 10 页，请先导出，再清空或移除部分页面": "Ten-page limit reached. Export, then clear or remove pages.",
  "正在打开示例文件": "Opening samples",
  "正在准备文件": "Preparing files",
  "正在打开文件": "Opening file",
  "正在停止": "Stopping",
  "正在打开 PDF": "Opening PDF",
  "正在读取 PDF": "Reading PDF",
  "正在加载本地识别模型": "Loading the local model",
  "正在识别图片文字": "Recognizing text",
  "图片识别": "Image OCR",
  "PDF 文本": "PDF text",
  "PDF 文本和图片识别": "PDF text and OCR",
  "人工录入": "Manual",
  "版面内容较多，仅识别了前 110 个文字区域，请检查遗漏。": "Only the first 110 text regions were read. Check for omissions.",
  "本页的图片识别未完成，可对照原件手动填写，或使用新版 Chrome / Edge 重试。": "OCR incomplete. Enter fields manually or retry in a recent Chrome or Edge browser.",
  "没有读到清晰文字，请对照原件填写或重新上传清晰的正面图。": "No clear text detected. Enter values manually or choose a clearer image.",
  "文件为空": "Empty file",
  "文件超过 20 MB，请压缩或拆分后重试": "File over 20 MB. Compress or split it.",
  "文件格式不支持或内容已损坏，请选择 JPG、PNG、WebP 或 PDF": "Invalid or damaged file. Choose JPG, PNG, WebP or PDF.",
  "PDF 已加密，请提供可直接打开的授权副本": "Encrypted PDF. Use an authorized, unlocked copy.",
  "PDF 无法打开，请检查是否损坏或重新导出": "Cannot open this PDF. Check the file or export it again.",
  "图片无法解码，请换用完整的 JPG 或 PNG 图片": "Cannot read image. Choose a valid JPG or PNG.",
  "图片像素过高，请缩小至 4800 万像素以内": "Resize this image to 48 megapixels or less.",
  "文件读取失败": "Could not read file",
  "下载失败，请重试": "Download failed. Retry.",
  "无法加载组件，请检查页面是否完整后重试。": "Could not load components. Check the installation and retry.",
  "金额（原币）": "Amount (original)",
  "页码": "Page",
  "提示": "Note",
  "当前单号": "Current ID",
  "当前日期": "Current date",
  "当前金额（原币）": "Current amount",
  "原识别单号": "Original ID",
  "原识别日期": "Original date",
  "原识别金额": "Original amount",
  "复核说明": "Review notes",
  "识别方式": "Method",
  "复核记录": "Review log",
  "请填写单号": "Enter ID",
  "未找到单号": "Missing ID",
  "发现多个单号，请对照原件": "Multiple readings for ID. Verify the original",
  "单号已编辑": "ID edited",
  "单号原值需核对": "Check original ID",
  "请填写日期": "Enter Date",
  "未找到日期": "Missing Date",
  "发现多个日期，请对照原件": "Multiple readings for Date. Verify the original",
  "日期已编辑": "Date edited",
  "日期原值需核对": "Check original Date",
  "请填写金额": "Enter Amount",
  "未找到金额": "Missing Amount",
  "发现多个金额，请对照原件": "Multiple readings for Amount. Verify the original",
  "金额已编辑": "Amount edited",
  "金额原值需核对": "Check original Amount"
};
export let en=false;
export function tr(s){
 if(!en||!s)return s;
 if(Object.hasOwn(labels,s))return labels[s];
 const page=s.match(/^第 (\d+) \/ (\d+) 页，(.+)$/);
 if(page)return 'Page '+page[1]+' / '+page[2]+' · '+tr(page[3]);
 return s.replace(/^PDF 共 (\d+) 页，本批只读取前 (\d+) 页。剩余页请拆分后另行试用。$/,'Read $2 of $1 pages. Split the remaining pages into another batch.')
   .replace(/^第 (\d+) 页读取失败，请重新导出该页或改用截图。$/,'Page $1 failed. Re-export or try a screenshot.');
}
export function installLanguage(render){
 const items=[];
 for(const root of [document.body,document.querySelector('#guide').content]){
   const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   while(walk.nextNode()){
     const n=walk.currentNode;
     if(n.parentElement?.tagName==='SCRIPT')continue;
     const s=n.data.trim();
     if(!Object.hasOwn(labels,s))continue;
     const original=n.data;
     items.push(()=>{n.data=en?original.replace(s,labels[s]):original;});
   }
   for(const el of root.querySelectorAll('[title],[aria-label],[alt],[placeholder]')){
     for(const name of ['title','aria-label','alt','placeholder']){
       const original=el.getAttribute(name);
       if(original&&Object.hasOwn(labels,original))items.push(()=>el.setAttribute(name,tr(original)));
     }
   }
 }
 const button=document.querySelector('#language');
 button.onclick=()=>{
   en=!en;
   document.documentElement.lang=en?'en':'zh-CN';
   button.textContent=en?'中文':'EN';
   document.title=en?'Slip Review · Receipts to Excel':'单据复核　图片、PDF 转 Excel';
   items.forEach(apply=>apply());
   render();
 };
 if(new URLSearchParams(location.search).get('lang')==='en')button.click();
}
