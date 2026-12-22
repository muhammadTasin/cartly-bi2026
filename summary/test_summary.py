"""Compliance checks for the executive summary: the case's typing rules, the page budget and the figures."""
import json
import re
import subprocess
import zipfile
from pathlib import Path
from xml.etree import ElementTree

import pytest
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.shared import Mm, Pt, RGBColor
from pypdf import PdfReader

from summary import build_summary, content

ROOT = Path(__file__).resolve().parent.parent
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
FONT = "Times New Roman"
MUST_CONTAIN = ["33.98", "23.95%", "25.69", "1,904,143", "4,143", "26.46", "28.62", "26.04", "3.5", "1.64",
                "our assumptions", "pricing, not AI", "earn almost nothing", "and order again?", "27.60", "1.82 million",
                "no more than 2.3% of cash orders", "no more than 6.5% of first-time orders",
                "30% of unreachable, 20% of refused and 40% of fake orders"]
# Numbers that are not in model.json: the case's 14 engineers, the policy and roadmap choices from the design spec, the
# legal limit on advance payment (10%), the year of the data protection Act, and one Indian seller's published results.
TYPED = {"100", "14", "9", "12", "20%", "40%", "70,000", "10%", "2026", "12.6%", "56%"}


@pytest.fixture(scope="module")
def model_and_team():
    return content.load()


@pytest.fixture(scope="module")
def built(tmp_path_factory):
    return build_summary.build(tmp_path_factory.mktemp("summary"))


@pytest.fixture(scope="module")
def doc(built):
    return Document(built[0])


def xml_parts(docx_path):
    with zipfile.ZipFile(docx_path) as z:
        return {n: z.read(n).decode("utf-8") for n in z.namelist() if n.endswith((".xml", ".rels"))}


def page_lines(pdf_path, page):
    out = subprocess.run(["pdftotext", "-layout", "-f", str(page), "-l", str(page), str(pdf_path), "-"],
                         check=True, capture_output=True, text=True).stdout
    return [line.strip() for line in out.splitlines() if line.strip()]


def full_text(doc):
    return " ".join(p.text for p in doc.paragraphs).replace("\xa0", " ")


def numbers(text):
    return re.findall(r"\d+(?:,\d{3})*(?:\.\d+)?%?", text)


def test_every_font_slot_names_times_new_roman(built, doc):
    slots = [W + s for s in ("ascii", "hAnsi", "cs", "eastAsia")]
    found = 0
    for name, xml in xml_parts(built[0]).items():
        assert "Theme=" not in xml.replace("cstheme=", "Theme="), name
        for other in ("Calibri", "Cambria\"", "Courier", "MS Mincho", "MS Gothic"):
            assert other not in xml, (name, other)
        if not name.endswith(".xml"):
            continue
        for fonts in ElementTree.fromstring(xml.encode()).iter(W + "rFonts"):
            found += 1
            assert fonts.attrib == {slot: FONT for slot in slots}, (name, fonts.attrib)
    assert found
    for p in doc.paragraphs:
        for run in p.runs:
            fonts = run._r.rPr.find(W + "rFonts")
            assert fonts is not None and all(fonts.get(slot) == FONT for slot in slots), run.text
    assert doc.styles["Normal"].font.name == FONT


def test_every_paragraph_is_12_pt_justified_and_double_spaced(doc):
    assert doc.styles["Normal"].font.size == Pt(12)
    for p in doc.paragraphs:
        f = p.paragraph_format
        assert p.text.strip(), "no empty spacer paragraphs"
        assert f.alignment == WD_ALIGN_PARAGRAPH.JUSTIFY, p.text
        assert f.line_spacing == 2.0 and f.line_spacing_rule == WD_LINE_SPACING.DOUBLE, p.text
        assert f.space_before == 0 and f.space_after == 0 and f.widow_control is False, p.text
        assert p.runs and all(run.font.size == Pt(12) for run in p.runs), p.text


def test_headings_are_bold_and_keep_with_next(doc):
    headings = [p for p in doc.paragraphs if p.style.name == "Heading 1"]
    assert [p.text for p in headings] == ["The problem", "The plan", "The cost", "The return"]
    assert doc.styles["Heading 1"].paragraph_format.keep_with_next
    assert all(p.paragraph_format.keep_with_next is not False and all(run.bold for run in p.runs) for p in headings)


def test_a4_with_inch_margins_and_nothing_but_text(built, doc):
    (section,) = doc.sections
    for actual, want in [(section.page_width, Mm(210)), (section.page_height, Mm(297)), (section.left_margin, Mm(25.4)),
                         (section.right_margin, Mm(25.4)), (section.top_margin, Mm(25.4)), (section.bottom_margin, Mm(25.4))]:
        assert abs(actual - want) <= Mm(0.02)
    assert not doc.tables and not doc.inline_shapes
    assert not any(re.search(r"header|footer|footnote|endnote", name) for name in zipfile.ZipFile(built[0]).namelist())


def test_core_properties_name_the_team_not_the_tool(built, doc, model_and_team):
    team = model_and_team[1]["team_name"]
    assert doc.core_properties.author == team and doc.core_properties.last_modified_by == team
    assert doc.core_properties.title == content.TITLE
    assert not any("python-docx" in xml for xml in xml_parts(built[0]).values())


def test_exactly_two_pages_within_the_line_budget(built):
    assert len(PdfReader(built[1]).pages) == 2
    first, second = page_lines(built[1], 1), page_lines(built[1], 2)
    assert 24 <= len(first) <= 26, len(first)
    assert 18 <= len(second) <= 22, len(second)
    assert first[-1] not in ("The problem", "The plan", "The cost", "The return")


def test_still_two_pages_with_three_lines_less_on_each(tmp_path, model_and_team):
    """Word may break lines differently from LibreOffice, so the two pages need room to spare."""
    path = build_summary.write_docx(tmp_path / "short.docx", *model_and_team)
    short = Document(path)
    (section,) = short.sections
    section.bottom_margin += Pt(3 * 27.6)           # three double-spaced lines of 12 pt
    short.save(path)
    assert len(PdfReader(build_summary.render_pdf(path)).pages) == 2


def test_text_states_the_figures_in_plain_punctuation(doc):
    text = full_text(doc)
    for wanted in MUST_CONTAIN:
        assert wanted in text, wanted
    assert "\u2014" not in text and "\u2013" not in text
    assert 600 <= len(text.split()) <= 680, len(text.split())    # the cap guards the two pages


def test_no_model_figure_is_typed(model_and_team):
    """Change every number in model.json: only the typed numbers may stay as they were."""
    model, team = model_and_team

    def shifted(value):
        if isinstance(value, bool) or value is None or isinstance(value, str):
            return value
        if isinstance(value, dict):
            return {k: shifted(v) for k, v in value.items()}
        if isinstance(value, list):
            return [shifted(v) for v in value]
        return type(value)(value * 1.37)

    before = numbers(" ".join(t for _, t in content.paragraphs(model, team)))
    after = numbers(" ".join(t for _, t in content.paragraphs(shifted(model), team)))
    assert len(before) == len(after)
    assert {b for b, a in zip(before, after) if a == b} <= TYPED


def test_team_line_names_every_member(doc, model_and_team):
    line = doc.paragraphs[1].text
    assert model_and_team[1]["team_name"] in line
    for member in model_and_team[1]["members"]:
        assert member["name"] in line
    assert "Tasfiq Tasin (Team Leader)" in line


def test_missing_team_name_prints_a_red_placeholder(tmp_path, model_and_team):
    model = model_and_team[0]
    path = build_summary.write_docx(tmp_path / "x.docx", model, {"team_name": None, "members": []})
    red = [r for r in Document(path).paragraphs[1].runs if r.text == "[TEAM NAME]"]
    assert red and red[0].font.color.rgb == RGBColor(0xC0, 0x00, 0x00)


def test_committed_files_are_current(doc):
    committed = Document(ROOT / "submission" / "Cartly-Executive-Summary.docx")
    assert [p.text for p in committed.paragraphs] == [p.text for p in doc.paragraphs]
    assert len(PdfReader(ROOT / "submission" / "Cartly-Executive-Summary.pdf").pages) == 2
