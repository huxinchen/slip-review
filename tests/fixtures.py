"""Build our own printable test receipt and mixed PDF cases. No customer data."""
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.lib.colors import HexColor
from pypdf import PdfWriter, PdfReader
from subprocess import run

base = Path(__file__).resolve().parents[1]
test = base / "tests" / "fixtures"
test.mkdir(exist_ok=True)
samples = base / "samples"
samples.mkdir(exist_ok=True)
pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))
width, height = 780, 590

def draw(doc, number="KD-008526", amount="1,680.50"):
    def text(x, y, msg, size=20, color="#28413E", font="STSong-Light"):
        doc.setFillColor(HexColor(color))
        doc.setFont(font, size)
        doc.drawString(x, height-y, msg)
    doc.setFillColor(HexColor("#086F60"))
    doc.rect(0, height-12, width, 12, fill=1, stroke=0)
    text(54, 85, "配送签收回单", 36, "#104D45")
    text(544, 80, "送达联     /     模拟单据", 18, "#437069")
    for k,(label,val) in enumerate([("回单编号", number), ("签收日期", "2026-12-18"), ("合计金额", amount)]):
        y = 139+k*105
        doc.setStrokeColor(HexColor("#CFDEDB"))
        doc.line(54,height-y,726,height-y)
        text(58, y+63, label, 24)
        text(312, y+63, val, 34, "#1F313B","Helvetica")
    doc.line(54,height-454,726,height-454)
    text(55,519, "仅供试用，所有信息均为模拟数据。", 18, "#577071")
    text(623,519, "SAMPLE", 18, "#0B7867", "Helvetica-Bold")
    doc.showPage()

single=samples/"delivery.pdf"
doc=Canvas(str(single),pagesize=(width,height),invariant=1)
doc.setTitle("Delivery receipt sample")
draw(doc)
doc.save()
run(["pdftoppm","-png","-scale-to","1320","-singlefile",str(single),str(test/"cn")],check=True)
print(PdfReader(single).pages[0].extract_text())
doc=Canvas(str(test/"mixed.pdf"),pagesize=(width,height),invariant=1)
draw(doc)
doc.drawImage(str(samples/"slip3.jpg"),0,0,width,height)
doc.showPage()
draw(doc, number="00007961", amount="0.00")
doc.save()
writer=PdfWriter()
writer.append(str(single))
writer.encrypt("fixture")
writer.write(test/"locked.pdf")
doc=Canvas(str(test/"long.pdf"),pagesize=(width,height),invariant=1)
for n in range(11):
    draw(doc, number=f"00007{n:03}")
doc.save()
