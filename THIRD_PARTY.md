# 组件来源与许可 / Third-party notices

The [MIT license](LICENSE) covers Slip Review's own application code. The models, dictionary and dependencies keep their upstream licenses. In both distributions, open **使用说明** and select **下载开源组件许可** to save the bundled notices as a text file.

| Component | Source and license | Use |
| --- | --- | --- |
| PP-OCRv4 | [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR), distributed in [rapidocr-onnxruntime 1.4.4](https://pypi.org/project/rapidocr-onnxruntime/1.4.4/). [PaddleOCR license](licenses/PaddleOCR.txt) and [RapidOCR license](licenses/RapidOCR.txt) | Local text detection and recognition |
| ONNX Runtime Web 1.23.2 | [Microsoft ONNX Runtime](https://github.com/microsoft/onnxruntime/tree/v1.23.2), [MIT](licenses/onnxruntime_LICENSE.txt), [third-party notices](licenses/onnxruntime_ThirdPartyNotices.txt) | CPU inference in a Web Worker via WebAssembly |
| PDF.js 5.4.624 | [Mozilla PDF.js](https://github.com/mozilla/pdf.js/tree/v5.4.624), Apache 2.0. CMaps, standard fonts and WebAssembly decoders have additional notices | Render PDF pages and read the text layer |
| fflate 0.8.2 | [fflate](https://github.com/101arrowz/fflate), MIT | Asset compression and workbook packaging |

The build takes PDF.js and fflate notices directly from the locked npm packages. The build tools esbuild and playwright-core are development dependencies.

## Models

The two ONNX files are unchanged. The UTF-8 JSON dictionary comes from the recognition model's `character` metadata, with a blank entry at index zero and a trailing space entry for CTC decoding. The build compares all three files against these SHA-256 digests before use.

~~~text
d2a7720d45a54257208b1e13e36a8479894cb74155a5efe29462512d42f49da9  ch_PP-OCRv4_det_infer.onnx
48fc40f24f6d2a207a2b1091d3437eb3cc3eb6b676dc3ef9c37384005483683b  ch_PP-OCRv4_rec_infer.onnx
af9fe1d12041a2e79322378dc3e7290ef61aeced0f47390e142bb4d9f29600df  vocab.json
~~~

The slips and PDF fixtures are synthetic. No customer images or business records are included.
