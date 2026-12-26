# Ajoute la mention d'auteur en pied de chaque page d'un PDF exporté depuis Claude Docs.
# Usage : python3 mention-pdf.py entree.pdf sortie.pdf   (pip install pypdf reportlab)
import io, sys
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
MENTION = 'Palmino F. · IUT NFC Dpt Mesures Physiques'
pdfmetrics.registerFont(TTFont('F', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'))
w = PdfWriter(clone_from=PdfReader(sys.argv[1]))
if MENTION in (w.pages[0].extract_text() or ''): sys.exit('La mention est déjà présente.')
for p in w.pages:
    l, h = float(p.mediabox.width), float(p.mediabox.height)
    b = io.BytesIO(); c = canvas.Canvas(b, pagesize=(l, h))
    c.setFont('F', 8.5); c.setFillGray(0.4); c.drawString(45, 16.5, MENTION); c.save()
    p.merge_page(PdfReader(b).pages[0])
w.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
for p in w.pages: p.compress_content_streams()
w.write(sys.argv[2])
