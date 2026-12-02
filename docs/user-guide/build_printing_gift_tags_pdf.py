"""Build the large-print gift tag guide from its Markdown source."""

import re
from html import escape
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate


HERE = Path(__file__).resolve().parent
INK = HexColor("#202020")
BODY = ParagraphStyle("Body", fontName="Helvetica", fontSize=14, leading=19, textColor=INK, spaceAfter=7)
STEP = ParagraphStyle("Step", parent=BODY, leftIndent=27, bulletIndent=0, bulletFontSize=14)
TITLE = ParagraphStyle("Title", parent=BODY, fontName="Helvetica-Bold", fontSize=26, leading=31, spaceAfter=12)
HEADING = ParagraphStyle(
    "Heading", parent=BODY, fontName="Helvetica-Bold", fontSize=19, leading=23,
    spaceBefore=10, spaceAfter=8, keepWithNext=True,
)
CAPTION = ParagraphStyle("Caption", parent=BODY, fontSize=12, leading=16, spaceBefore=7)


def inline(line):
    line = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escape(line))
    return re.sub(r"`([^`]+)`", r"<b>\1</b>", line)


def page_footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(HexColor("#b5b5b5"))
    canvas.line(48, 44, letter[0] - 48, 44)
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica", 11)
    canvas.drawString(48, 28, "Blessing Tree | Gift Tag Printing")
    canvas.drawRightString(letter[0] - 48, 28, f"Page {doc.page}")
    canvas.restoreState()


def main():
    story = []
    for line in (HERE / "printing-gift-tags.md").read_text(encoding="utf-8").splitlines():
        if line.startswith("# "):
            story.append(Paragraph(inline(line[2:].removeprefix("Blessing Tree: ")), TITLE))
        elif line == "## Print Gift Tags in Bulk":
            add_screenshot(story, "gift-tag-operations.png", "Gift Operations: find a gift or use Print Visible Tags.")
            story.extend([PageBreak(), Paragraph(inline(line[3:]), TITLE)])
        elif line == "## Print the Downloaded PDF":
            add_screenshot(story, "gift-tag-print-queue.png", "For pre-cut sheets, choose OL996 and the first unused label. Here, label 5 is selected.")
            story.extend([PageBreak(), Paragraph(inline(line[3:]), TITLE)])
        elif line == "## Blank Tags and Reprints":
            story.extend([PageBreak(), Paragraph(inline(line[3:]), TITLE)])
        elif line.startswith("## "):
            story.append(Paragraph(inline(line[3:]), HEADING))
        elif match := re.fullmatch(r"(\d+\.) (.+)", line):
            story.append(Paragraph(inline(match[2]), STEP, bulletText=match[1]))
        elif line.startswith("- "):
            story.append(Paragraph(inline(line[2:]), STEP, bulletText="\u2022"))
        elif line:
            story.append(Paragraph(inline(line), BODY))

    doc = SimpleDocTemplate(
        str(HERE / "Blessing Tree Gift Tag Printing Guide.pdf"),
        pagesize=letter, leftMargin=48, rightMargin=48, topMargin=40, bottomMargin=54,
        title="Blessing Tree: How to Print Gift Tags", author="Blessing Tree",
    )
    doc.build(story, onFirstPage=page_footer, onLaterPages=page_footer)


def add_screenshot(story, filename, caption):
    screenshot = Image(HERE / "screenshots" / filename, width=504, height=270, kind="proportional")
    screenshot.hAlign = "LEFT"
    story.extend([screenshot, Paragraph(inline(caption), CAPTION)])


if __name__ == "__main__":
    main()
