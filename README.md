<div align="center">
  <h1>单据复核 Slip Review</h1>
  <p>把回单图片和 PDF 整理成 Excel。单号、日期、金额逐项对照原件，核实后再写入正式表。</p>
  <p>
    <a href="https://huxinchen.github.io/slip-review/"><strong>在线免费试用</strong></a>　·　
    <a href="https://github.com/huxinchen/slip-review/releases/latest/download/SlipReview-offline.zip"><strong>下载离线版</strong></a>　·　
    <a href="README.en.md">English</a>
  </p>
  <a href="https://github.com/huxinchen/slip-review/actions/workflows/checks.yml"><img alt="构建与浏览器测试" src="https://github.com/huxinchen/slip-review/actions/workflows/checks.yml/badge.svg?branch=main"></a>
</div>

[![在 GitHub 上点 Star](docs/star.svg)](https://github.com/huxinchen/slip-review)　如果这个工具帮到了你，欢迎点击仓库右上角的 Star。下载和使用无需点赞。


**金额只读到 `2875.4`，最后一位是多少？** 这张模拟回单的末位被遮挡。工具保留原识别值，把金额留空。拿到清晰的补拍后，再由你输入 `2875.46`。编号 `00257813` 的两个前导零也会保留到 Excel。

[![在单据复核中对照一张模拟回单，金额末位缺失，右侧金额栏留空。](docs/review.png)](https://huxinchen.github.io/slip-review/)

## 试用自己的单据

点击顶部的 **EN** 或 **中文** 切换语言。导出的 Excel 表头会跟随界面语言，原件和录入值保持不变。

1. 打开[在线版](https://huxinchen.github.io/slip-review/)，选择 JPG、PNG、WebP 或 PDF。也可以拖放文件、粘贴截图，或点击「用示例试一试」。
2. 对照原件核对三个字段。点击「定位」可查看识别位置。核实后逐页确认，遇到重复单号时自行决定是否保留。
3. 导出 Excel。「已确认」只收录人工确认的单据。「复核记录」包含全部成功读取的页面、原识别值、当前值、来源文件、页码和待核原因。未确认的内容也可以先导出复核记录。

**文件留在浏览器里。** 在线版按需下载程序和模型，识别和导出都在本机完成。站点不接收原件或识别结果，托管方可能记录普通静态资源访问日志。完全断网使用时，解压[离线包](https://github.com/huxinchen/slip-review/releases/latest/download/SlipReview-offline.zip)，用新版 Chrome 或 Edge 打开其中的 HTML。无需安装、注册、登录或 API 密钥。刷新或关闭前请先导出。

## 适用范围

| 项目 | 处理方式 |
| --- | --- |
| 版式 | 每页一张正向、清晰、带字段名的中英文印刷单据。多页 PDF 按页读取，支持文字层和扫描件 |
| 文件 | 每批最多 10 页，每个文件不超过 20 MB。超限会提示分批处理，加密 PDF 需先提供可打开的副本 |
| 核对 | 日期按年、月、日填写。金额保留两位小数，不自动补缺失数字，不换汇。重复单号不自动删除 |
| 识别范围 | 每页最多 3000 个 PDF 文本片段或 110 个 OCR 文字区域。手写、遮挡、倾斜、复杂表格或同页多票可能误读或漏读 |

格式正确也可能识错，请以原件为准。演示和自动化测试均使用合成样本。详见[使用说明](使用说明.txt)。

## 从源码运行

需要 Node.js 22.13 或更高版本。模型、字典和演示单据已随仓库提供，构建脚本会检查模型和字典的 SHA-256。

~~~sh
git clone https://github.com/huxinchen/slip-review.git
cd slip-review
npm ci
npm test
npm run build
~~~

构建完成后打开 `dist/单据复核_免费试用.html` 即可。`dist/SlipReview-offline.zip` 用于离线分发。自托管时将 `dist/SlipReview-site.zip` 中的 `index.html` 和 `assets/` 保持在同一目录，使用静态 HTTP 服务。下载和校验文件见 [Releases](https://github.com/huxinchen/slip-review/releases)。

安装了 Chrome 后运行 `npm run e2e`，检查断网读取、混合 PDF、导出、异常文件、重复提示和静态资源请求。设置环境变量 `BROWSER=msedge` 可改用 Edge。`npm run test:layouts` 额外测试三种版式，需要可用的中文字体。常规构建和测试无需 Python。

## 贡献与许可

欢迎通过 [Issues](https://github.com/huxinchen/slip-review/issues) 提交可复现的问题。请使用自制或彻底脱敏的样本，写清浏览器、预期值和实际值。请勿公开真实业务单据。

应用代码采用 [MIT 许可](LICENSE)。OCR 模型、字典及运行库适用各自的许可，见[来源与许可](THIRD_PARTY.md)。
