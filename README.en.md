# Slip Review

[![Star on GitHub](docs/star.svg)](https://github.com/huxinchen/slip-review)　If this tool helped, you can star it at the top right of the repository. Downloads are always available.


[Try it in the browser](https://huxinchen.github.io/slip-review/?lang=en) · [Download the offline ZIP](https://github.com/huxinchen/slip-review/releases/latest/download/SlipReview-offline.zip) · [中文说明](README.md)

Extract a reference number, date and amount from printed receipts and delivery slips, review them against the original and export an Excel workbook. Use **EN** or **中文** to switch languages. Workbook headings follow your selection. The model reads Chinese and English text.

[![A sample amount is missing its last digit. The original stays visible and the editable amount is left blank.](docs/review.png)](https://huxinchen.github.io/slip-review/?lang=en)

## Try a document

1. Select **Choose files** to open JPG, PNG, WebP or PDF files, or drag them into the page. Use **Try sample** for three synthetic examples.
2. Compare the fields with the original. **Locate** highlights the source region when available. Leave an unreadable amount blank until you can verify it. **Confirm & next** confirms the page and advances to the next one.
3. Select **Export Excel**. The first worksheet contains confirmed records only. The review worksheet includes all successfully read pages, source filenames, page numbers, extracted values, edits and review flags.

The last sample shows `2875.4`. The missing digit could change the amount, so the app leaves the field blank. The simulated follow-up provides `2875.46` for manual entry. Leading zeros in identifiers survive export.

## Privacy and limits

The online app fetches static program files and models. It processes documents and creates the workbook in your browser. The host may log normal asset requests. For fully offline use, unzip the offline download and open its HTML file in a recent Chrome or Edge browser. No account or API key is needed. Export before closing or refreshing the page.

Use one upright printed slip per page, up to 10 pages per batch and 20 MB per file. PDFs can contain text, scans or both. The app reads up to 3,000 PDF text fragments or 110 OCR regions per page. Enter dates year first and amounts with two decimal places. No exchange rates are applied. Duplicate identifiers are flagged for review. Complex layouts, handwriting, blur and missing digits can cause mistakes. Always check the source.

## Build

Use Node.js 22.13 or later. The two OCR models, dictionary and synthetic samples are included. The build verifies the models and dictionary against pinned SHA-256 digests.

~~~sh
git clone https://github.com/huxinchen/slip-review.git
cd slip-review
npm ci
npm test
npm run build
npm run e2e
~~~

The browser test requires Chrome or the `BROWSER=msedge` environment setting for Edge. To self-host, extract `dist/SlipReview-site.zip` and serve the resulting directory over HTTP. Keep `index.html` and `assets/` together. The offline archive is `dist/SlipReview-offline.zip`.

Please use synthetic data in bug reports. Application code is [MIT licensed](LICENSE). See [third-party notices](THIRD_PARTY.md) for the models and dependencies.
