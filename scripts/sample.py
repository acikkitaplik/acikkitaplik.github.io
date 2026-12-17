"""Rebuild the included demonstration PDF with an OFL Source Serif 4 TTF."""

from sys import argv

from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

pdfmetrics.registerFont(TTFont("Serif", argv[1]))
c = Canvas("studio/public/sample.pdf", pagesize=(420, 570), invariant=True)
c.setTitle("İskelede Bir Sabah · Editör örneği")
c.setAuthor("Açık Kitaplık")
for i, (heading, lines, note) in enumerate(
    [
        (
            "ÖNSÖZ",
            [
                "Elinizdeki küçük anlatı, bir sabah vapurunu bekleyen",
                "iki yolcunun hikâyesidir.",
                "",
                "Bu baskıya eklediğimiz açıklamaları sayfa altlarında",
                "bulabilirsiniz.",
                "",
                "Yayına hazırlayan",
            ],
            "",
        ),
        (
            "BİRİNCİ BÖLÜM",
            [
                "İskeleye indiğimde dükkânlar henüz açılmamıştı.",
                "Deniz, kıyıya vurdukça sabahın ışığını tahta döşe-",
                "melerin üstüne seriyordu.",
                "",
                "Bankta oturan ihtiyar, cebinden kırmızı bir bilet",
                "çıkardı. Vapurun[1] gelişini beklerken kâğıdı ikiye",
                "katladı, sonra bir daha katladı.",
                "",
                "— Bu saatte karşıya kimse geçmez, dedi.",
                "",
                "Elindeki kâğıt artık küçücük bir kayıktı.",
            ],
            "[1] Burada şehir hatları vapuru kastediliyor. (Yay. haz.)",
        ),
        (
            "İKİNCİ BÖLÜM",
            [
                "Sis aralandığında uzakta beyaz bir çizgi belirdi.",
                "İhtiyar yerinden kalkıp kayığı suya bıraktı.",
                "",
                "— Ya biletinizi sorarlarsa?",
                "",
                "Güldü. Karşı kıyıyı işaret etti.",
                "",
                "— Ben zaten geldim, dedi.",
                "",
                "Vapur yanaştı. Kalabalığın içinde bir daha göreme-",
                "dim onu. Kâğıttan kayık ise hâlâ oradaydı.",
            ],
            "",
        ),
    ],
    1,
):
    c.setFont("Serif", 10)
    c.drawCentredString(210, 530, "İSKELEDE BİR SABAH")
    c.setFont("Serif", 20)
    c.drawCentredString(210, 460, heading)
    c.setFont("Serif", 13)
    for j, line in enumerate(lines):
        c.drawString(55, 405 - 20 * j, line)
    if note:
        c.line(55, 120, 165, 120)
        c.setFont("Serif", 10)
        c.drawString(55, 101, note)
    c.setFont("Serif", 11)
    c.drawCentredString(210, 35, str(i))
    c.showPage()
c.save()
