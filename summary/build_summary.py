"""Write the executive summary as a docx, then render it to PDF with LibreOffice.

Run `python3 -m summary.build_summary`. The docx is the master. This machine has no Times New Roman, so the PDF
made here embeds Liberation Serif, which has the same letter widths; the final PDF is exported from Word.
"""
import datetime
import subprocess
import tempfile
from pathlib import Path

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor

from summary import content

NAME = "Cartly-Executive-Summary"
FONT, SIZE = "Times New Roman", Pt(12)
RED = RGBColor(0xC0, 0x00, 0x00)
BLACK = RGBColor(0, 0, 0)
KEPT_STYLES = {"Normal", "Heading1", "DefaultParagraphFont", "TableNormal", "NoList"}
# Template parts that name other fonts or carry the template's own leftovers.
DROPPED_PARTS = ("theme", "fontTable", "stylesWithEffects", "numbering", "customXml", "webSettings")


def _set_font(rpr):
    """Name the font in all four slots, with no theme reference."""
    fonts = rpr.get_or_add_rFonts()
    fonts.attrib.clear()
    for slot in ("ascii", "hAnsi", "cs", "eastAsia"):
        fonts.set(qn(f"w:{slot}"), FONT)


def _set_layout(paragraph_format):
    paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    paragraph_format.line_spacing_rule = WD_LINE_SPACING.DOUBLE
    paragraph_format.space_before = paragraph_format.space_after = Pt(0)
    paragraph_format.widow_control = False


def _strip_template(doc):
    styles = doc.styles.element
    for style in styles.findall(qn("w:style")):
        if style.get(qn("w:styleId")) not in KEPT_STYLES:
            styles.remove(style)
        for link in style.findall(qn("w:link")):     # points at a character style removed above
            style.remove(link)
    for rid, rel in list(doc.part.rels.items()):
        if rel.reltype.rsplit("/", 1)[-1] in DROPPED_PARTS:
            doc.part.drop_rel(rid)
    package_rels = doc.part.package.rels
    for rid, rel in list(package_rels.items()):
        if rel.reltype.endswith("/thumbnail"):
            del package_rels[rid]


def _set_styles(doc):
    defaults = doc.styles.element.find(qn("w:docDefaults"))
    default_rpr = defaults.find(qn("w:rPrDefault")).find(qn("w:rPr"))
    _set_font(default_rpr)
    for tag in ("w:sz", "w:szCs"):
        default_rpr.find(qn(tag)).set(qn("w:val"), "24")
    spacing = defaults.find(qn("w:pPrDefault")).find(qn("w:pPr")).find(qn("w:spacing"))
    for attribute, value in (("before", "0"), ("after", "0"), ("line", "480")):
        spacing.set(qn(f"w:{attribute}"), value)
    for style in doc.styles:
        if style.type != WD_STYLE_TYPE.PARAGRAPH:
            continue
        rpr = style.element.get_or_add_rPr()
        for child in list(rpr):
            rpr.remove(child)
        _set_font(rpr)
        style.font.size = SIZE
        style.font.color.rgb = BLACK
        _set_layout(style.paragraph_format)
    heading = doc.styles["Heading 1"]
    heading.font.bold = True
    heading.paragraph_format.keep_with_next = True


def _set_page(doc):
    section = doc.sections[0]
    section.page_width, section.page_height = Mm(210), Mm(297)
    section.left_margin = section.right_margin = section.top_margin = section.bottom_margin = Mm(25.4)
    compat = doc.settings.element.find(qn("w:compat"))
    for setting in compat.findall(qn("w:compatSetting")):
        if setting.get(qn("w:name")) == "compatibilityMode":
            setting.set(qn("w:val"), "15")          # open in current Word, not Compatibility Mode


def _add(doc, kind, text):
    paragraph = doc.add_paragraph(style="Heading 1" if kind == "heading" else "Normal")
    _set_layout(paragraph.paragraph_format)
    before, placeholder, after = text.partition(content.NO_TEAM_NAME)
    for piece, color in ((before, None), (placeholder, RED), (after, None)):
        if not piece:
            continue
        run = paragraph.add_run(piece)
        _set_font(run._r.get_or_add_rPr())
        run.font.size = SIZE
        if kind in ("title", "heading"):
            run.bold = True
        if color is not None:
            run.font.color.rgb = color


def write_docx(path: Path, model: dict, team: dict) -> Path:
    doc = Document()
    _strip_template(doc)
    _set_styles(doc)
    _set_page(doc)
    for kind, text in content.paragraphs(model, team):
        _add(doc, kind, text)
    name = team["team_name"] or content.NO_TEAM_NAME
    properties = doc.core_properties
    properties.title = content.TITLE
    properties.author = properties.last_modified_by = name
    properties.comments = ""
    properties.created = properties.modified = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0)
    doc.save(path)
    return path


def render_pdf(docx_path: Path) -> Path:
    pdf_path = docx_path.with_suffix(".pdf")
    pdf_path.unlink(missing_ok=True)
    # A profile of its own, so a LibreOffice already open elsewhere cannot swallow the job.
    with tempfile.TemporaryDirectory() as profile:
        subprocess.run(["soffice", f"-env:UserInstallation={Path(profile).as_uri()}", "--headless", "--convert-to", "pdf",
                        "--outdir", str(docx_path.parent), str(docx_path)], check=True, capture_output=True)
    if not pdf_path.exists():
        raise RuntimeError(f"LibreOffice did not write {pdf_path}")
    return pdf_path


def build(out_dir: Path) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    docx_path = write_docx(out_dir / f"{NAME}.docx", *content.load())
    return docx_path, render_pdf(docx_path)


def main() -> None:
    for path in build(content.ROOT / "submission"):
        print(path.relative_to(content.ROOT))


if __name__ == "__main__":
    main()
