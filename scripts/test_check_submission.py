"""Each group of checks passes on good input and fails on an altered copy of it."""
import copy
import json
import shutil
import subprocess
from pathlib import Path

import openpyxl
import pytest
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Mm, Pt

import check_submission as check
from summary import build_summary, content

ROOT = Path(__file__).resolve().parent.parent
MODEL = json.loads((ROOT / "finance" / "out" / "model.json").read_text(encoding="utf-8"))
TEAM = {"team_name": "Test Team", "members": [{"name": "A Person"}]}
WORKBOOK = ROOT / "submission" / "Cartly-Financial-Model.xlsx"


def fails(results):
    return [text for status, text in results if status == "FAIL"]


# --- figures across documents ------------------------------------------------------------------------------------

def passage(model):
    """A stand-in document that states every required figure next to its words."""
    cases = {c["id"]: c for c in model["cases"]}
    room, alone, breaks = model["headroom"], model["alternatives"]["fee_without_engine"], model["breaks"]
    return " ".join([
        f"On our assumptions the loss at month 12 is Tk {cases['base']['loss']:.2f} crore, with "
        f"{cases['base']['delivered']:,} deliveries, and only Tk {room['loss']:.2f} crore and "
        f"{room['delivered']:,} deliveries to spare.",
        f"We ask for a budget of Tk {model['budget']['ask']:.2f} crore. From month 12 it costs "
        f"Tk {model['base']['running']:.2f} crore a year.",
        f"If actions are a quarter weaker the loss is {cases['effects_75']['loss']:.2f}.",
        f"Without the fee, which is pricing, not AI, the loss is {cases['no_fee']['loss']:.2f}.",
        f"Without the seller charge it is {cases['no_seller_charge']['loss']:.2f}.",
        f"With no engine it is {alone['loss']:.2f} crore and {alone['delivered'] / 1e6:.2f} million deliveries.",
        f"The fee test stops if it drives off more than {breaks['fee_leave']['volume']:.1%} of cash orders.",
        f"Restore spending if the cut loses more than {breaks['first_time_lost']['volume']:.1%} of first-time orders.",
    ])


def documents(deck=None, summary=None):
    good = passage(MODEL)
    return {"deck": [deck or good], "summary docx": [summary or good], "summary PDF": [good]}


def test_documents_that_agree_with_the_model_pass():
    assert fails(check.check_figures(documents(), MODEL)) == []


@pytest.mark.parametrize("old, new, shown", [
    (f"{MODEL['cases'][0]['loss']:.2f}", "25.96", "25.96"),
    (f"{MODEL['cases'][0]['delivered']:,}", "1,904,999", "1,904,999"),
    (f"and {MODEL['headroom']['delivered']:,} deliveries", "and 4,999 deliveries", "4,999"),
    (f"{MODEL['breaks']['fee_leave']['volume']:.1%}", "2.9%", "2.9"),
    (f"{MODEL['alternatives']['fee_without_engine']['delivered'] / 1e6:.2f} million", "1.11 million", "1.11"),
    (f"Tk {MODEL['budget']['ask']:.2f} crore", "Tk 3.9 crore", "3.9"),
])
def test_one_changed_number_fails_and_names_the_deck_and_the_number(old, new, shown):
    good = passage(MODEL)
    assert old in good
    found = fails(check.check_figures(documents(deck=good.replace(old, new, 1)), MODEL))
    assert any(f"deck page 1 shows {shown}," in text for text in found), found
    assert not any("summary" in text for text in found), found


def test_a_number_changed_to_another_model_figure_is_still_missed_from_the_deck():
    cases = {c["id"]: c for c in MODEL["cases"]}
    deck = passage(MODEL).replace(f"{cases['base']['loss']:.2f}", f"{cases['cut_loses_10']['loss']:.2f}")
    found = fails(check.check_figures(documents(deck=deck), MODEL))
    assert any("base loss" in text and "deck" in text for text in found), found


@pytest.mark.parametrize("words", ["fee test stops", "Restore spending", "With no engine", "Without the seller"])
def test_a_missing_figure_fails(words):
    summary = " ".join(s for s in passage(MODEL).split(". ") if words not in s)
    found = fails(check.check_figures(documents(summary=summary), MODEL))
    assert found and all("summary docx" in text for text in found), found


def test_a_changed_model_names_every_file_still_showing_the_old_number():
    model = copy.deepcopy(MODEL)
    model["alternatives"]["fee_without_engine"]["loss"] = 99.99
    found = " / ".join(fails(check.check_figures(documents(), model)))
    old = f"{MODEL['alternatives']['fee_without_engine']['loss']:.2f}"
    for name in ("deck", "summary docx", "summary PDF"):
        assert f"{name} page 1 shows {old}," in found, found


@pytest.mark.parametrize("old, new", [
    ("With no engine", "Without any AI engine"),
    ("With no engine", "With the engine switched off, so no AI engine,"),
    ("are a quarter weaker", "work a quarter less well"),
    ("which is pricing, not AI,", "which is pricing. Not AI,"),
])
def test_other_wordings_of_the_same_claim_still_pass(old, new):
    reworded = passage(MODEL).replace(old, new)
    assert reworded != passage(MODEL)
    documents_ = documents(deck=reworded)
    assert fails(check.check_figures(documents_, MODEL) + check.check_words(documents_, TEAM)) == []


# --- words --------------------------------------------------------------------------------------------------------

def test_good_words_pass():
    assert fails(check.check_words(documents(), TEAM)) == []


@pytest.mark.parametrize("old, new, expect", [
    ("which is pricing, not AI,", "which is pricing,", "not AI"),
    ("Restore spending", "[TEAM NAME] Restore spending", "TEAM NAME"),
    ("Restore spending", "Wait \u2014 restore spending", "em dash"),
])
def test_bad_words_fail_and_name_the_file(old, new, expect):
    found = fails(check.check_words(documents(deck=passage(MODEL).replace(old, new)), TEAM))
    assert len(found) == 1 and "deck" in found[0] and expect in found[0], found


def test_not_ai_far_from_the_fee_does_not_count():
    deck = "The fee is charged. " + "word " * 80 + "This is not AI."
    assert any("not AI" in text for text in fails(check.check_words(documents(deck=deck), TEAM)))


@pytest.mark.parametrize("team", [{"team_name": None, "members": TEAM["members"]}, {"team_name": "T", "members": []}])
def test_unfilled_team_json_fails(team):
    assert any("team.json" in text for text in fails(check.check_words(documents(), team)))


# --- deck ---------------------------------------------------------------------------------------------------------

def deck_facts():
    pages = ["Cover"] + [f"{topic}\nbody" for topic in check.TOPICS]
    pages += ["more", "more", "How we used AI tools. SalesBondhu, an earlier product."]
    return pages, [(960.0, 540.0)] * 12, [("AAAAAA+ArchivoNarrow-Bold", True), ("BAAAAA+AnekBanglaMedium-Medium", True)]


def test_a_good_deck_passes():
    assert fails(check.check_deck(*deck_facts())) == []


@pytest.mark.parametrize("spoil, expect", [
    (lambda p, s, f: (p + ["extra SalesBondhu AI tools"], s + [s[0]], f), "12 pages"),
    (lambda p, s, f: (p, s[:-1] + [(842.0, 595.0)], f), "16:9"),
    (lambda p, s, f: (p, s, f + [("CAAAAA+DejaVuSans", True)]), "DejaVuSans"),
    (lambda p, s, f: (p, s, f + [("CAAAAA+Archivo-Regular", False)]), "Archivo-Regular"),
    (lambda p, s, f: (p[:4] + [p[5], p[4]] + p[6:], s, f), "topics"),
    (lambda p, s, f: (p[:-1] + ["How we used AI tools."], s, f), "SalesBondhu"),
    (lambda p, s, f: (p[:-1] + ["SalesBondhu."], s, f), "AI tools"),
])
def test_a_spoiled_deck_fails(spoil, expect):
    found = fails(check.check_deck(*spoil(*deck_facts())))
    assert any(expect in text for text in found), found


# --- summary ------------------------------------------------------------------------------------------------------

@pytest.fixture(scope="module")
def built(tmp_path_factory):
    model, _ = content.load()
    return build_summary.write_docx(tmp_path_factory.mktemp("docx") / "s.docx", model, TEAM)


def altered(built, tmp_path, change):
    doc = Document(built)
    change(doc)
    path = tmp_path / "altered.docx"
    doc.save(path)
    return path


def test_the_built_docx_passes_and_has_two_pages(built):
    assert fails(check.check_docx(built, TEAM)) == []
    assert check.docx_pages(built) == 2


@pytest.mark.parametrize("change, expect", [
    (lambda d: setattr(d.paragraphs[3].runs[0].font, "name", "Calibri"), "Times New Roman"),
    (lambda d: setattr(d.paragraphs[3].runs[0].font, "size", Pt(11)), "12 pt"),
    (lambda d: setattr(d.paragraphs[3].paragraph_format, "alignment", WD_ALIGN_PARAGRAPH.LEFT), "justified"),
    (lambda d: setattr(d.paragraphs[3].paragraph_format, "line_spacing", 1.5), "double"),
    (lambda d: setattr(d.paragraphs[3].paragraph_format, "space_after", Pt(6)), "space"),
    (lambda d: setattr(d.paragraphs[3].paragraph_format, "widow_control", True), "widow"),
    (lambda d: setattr(d.paragraphs[2].paragraph_format, "keep_with_next", False), "keep with next"),
    (lambda d: setattr(d.sections[0], "left_margin", Mm(20)), "A4"),
    (lambda d: d.add_table(rows=1, cols=1), "table"),
    (lambda d: setattr(d.sections[0].header, "is_linked_to_previous", False), "header"),
    (lambda d: setattr(d.core_properties, "author", "python-docx"), "properties"),
])
def test_a_spoiled_docx_fails(built, tmp_path, change, expect):
    found = fails(check.check_docx(altered(built, tmp_path, change), TEAM))
    assert any(expect in text for text in found), found


def test_saving_the_docx_in_word_under_your_own_name_is_fine(built, tmp_path):
    path = altered(built, tmp_path, lambda d: setattr(d.core_properties, "last_modified_by", "Tasfiq"))
    assert not fails(check.check_docx(path, TEAM))


def test_a_docx_that_runs_past_two_pages_is_counted(built, tmp_path):
    path = altered(built, tmp_path, lambda d: [d.add_paragraph("more words " * 60) for _ in range(5)])
    assert check.docx_pages(path) > 2


def test_times_new_roman_passes_liberation_waits_for_the_owner_and_others_fail():
    def font_status(*names):
        results = check.check_summary_pdf(2, [(name, True) for name in names], "same words", "same words")
        return [status for status, text in results if "font" in text]

    assert font_status("ABCDEE+TimesNewRomanPSMT", "BCDEEE+TimesNewRomanPS-BoldMT") == ["PASS"]
    assert font_status("BAAAAA+LiberationSerif-Bold", "CAAAAA+LiberationSerif") == ["OWNER"]
    assert font_status("BAAAAA+LiberationSerif", "CAAAAA+Calibri") == ["FAIL"]
    assert font_status() == ["FAIL"]


def test_a_summary_pdf_with_three_pages_or_other_words_fails():
    fonts = [("A+TimesNewRomanPSMT", True)]
    assert fails(check.check_summary_pdf(2, fonts, "Tk 1\ncrore", "Tk 1 crore")) == []
    assert any("two pages" in text for text in fails(check.check_summary_pdf(3, fonts, "a", "a")))
    assert any("same words" in text for text in fails(check.check_summary_pdf(2, fonts, "old words", "new words")))


# --- workbook -----------------------------------------------------------------------------------------------------

def test_the_workbook_passes():
    assert fails(check.check_workbook(WORKBOOK, MODEL)) == []


@pytest.mark.parametrize("path, expect", [
    (("cases", 0, "loss"), "base loss"), (("cases", 0, "delivered"), "base deliveries"),
    (("headroom", "loss"), "room under"), (("headroom", "delivered"), "to spare"),
    (("budget", "ask"), "budget"), (("base", "running"), "running"), (("cases", 1, "loss"), "quarter weaker"),
    (("cases", 7, "loss"), "without the fee"), (("cases", 6, "loss"), "seller charge"),
    (("breaks", "fee_leave", "volume"), "fee test"), (("breaks", "first_time_lost", "volume"), "ad test"),
])
def test_a_workbook_that_shows_an_old_figure_fails(path, expect):
    model = copy.deepcopy(MODEL)
    target = model
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] += 2
    found = fails(check.check_workbook(WORKBOOK, model))
    assert len(found) == 1 and "workbook" in found[0] and expect in found[0], found


def test_a_workbook_saved_without_values_fails(tmp_path):
    openpyxl.load_workbook(WORKBOOK).save(tmp_path / "w.xlsx")        # openpyxl drops every cached value
    assert any("cached" in text for text in fails(check.check_workbook(tmp_path / "w.xlsx", MODEL)))


def test_a_workbook_with_an_error_value_fails(tmp_path):
    book = openpyxl.load_workbook(WORKBOOK)
    book["Read me"]["F5"] = "#REF!"
    book.save(tmp_path / "w.xlsx")
    assert any("#REF!" in text for text in fails(check.check_workbook(tmp_path / "w.xlsx", MODEL)))


# --- client names and commits -------------------------------------------------------------------------------------

def git(repo, *args, name="Tasfiq Tasin"):
    subprocess.run(["git", "-C", str(repo), "-c", f"user.name={name}", "-c", "user.email=t@example.com",
                    "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", *args], check=True,
                   capture_output=True)


@pytest.fixture
def repo(tmp_path):
    git(tmp_path, "init")
    (tmp_path / "ok.txt").write_text("An aquarium for the elitist.\n")
    (tmp_path / "docs" / "superpowers").mkdir(parents=True)
    (tmp_path / "docs" / "superpowers" / "plan.md").write_text("Never copy " + "Aq" + "ua.\n")
    git(tmp_path, "add", ".")
    git(tmp_path, "commit", "-m", "first")
    return tmp_path


def test_a_clean_repo_passes(repo):
    assert fails(check.check_names(repo, []) + check.check_commits(repo)) == []


def test_a_client_name_in_a_tracked_file_fails(repo):
    (repo / "a.ts").write_text("const client = '" + "Eli" + "te'\n")
    git(repo, "add", "a.ts")
    (found,) = fails(check.check_names(repo, []))
    assert "a.ts" in found and "plan.md" not in found


def test_a_client_name_split_across_runs_in_an_untracked_submission_file_fails(repo):
    doc = Document()
    paragraph = doc.add_paragraph()
    paragraph.add_run("Built for Aq")
    paragraph.add_run("ua last year")
    doc.save(repo / "s.docx")
    (found,) = fails(check.check_names(repo, [repo / "s.docx"]))
    assert "s.docx" in found


def test_the_lock_file_word_leaves_beside_an_open_docx_is_not_a_failure(repo):
    (repo / "~$s.docx").write_bytes(b"\x0cA Person")
    assert fails(check.check_names(repo, [repo / "~$s.docx"])) == []


def test_a_sentence_that_mentions_generated_with_is_not_an_attribution_line(repo):
    git(repo, "commit", "--allow-empty", "-m", "x\n\nThe orders are generated with a fixed seed.")
    assert fails(check.check_commits(repo)) == []


@pytest.mark.parametrize("message, name", [
    ("x\n\nCo-Authored-By: Someone <a@b.c>", "Tasfiq Tasin"),
    ("x\n\n\U0001F916 Generated with [Claude Code](https://claude.com)", "Tasfiq Tasin"),
    ("x\n\nClaude-Session: https://claude.ai/code/session_1", "Tasfiq Tasin"),
    ("x\n\nGenerated with Some Other Tool", "Tasfiq Tasin"),
    ("x", "Claude"),
])
def test_a_commit_with_another_author_or_an_ai_line_fails(repo, message, name):
    git(repo, "commit", "--allow-empty", "-m", message, name=name)
    git(repo, "commit", "--allow-empty", "-m", "a later clean commit")
    (found,) = fails(check.check_commits(repo))
    assert "1 commit" in found


def test_a_merge_made_on_the_github_website_passes(repo, monkeypatch):
    monkeypatch.setenv("GIT_COMMITTER_NAME", "GitHub")
    git(repo, "commit", "--allow-empty", "-m", "Merge pull request 1", name="muhammadTasin")
    assert not fails(check.check_commits(repo))


# --- the whole script ---------------------------------------------------------------------------------------------

def test_missing_files_fail_and_the_owner_reminders_still_print(tmp_path, capsys):
    assert check.main(["--submission", str(tmp_path)]) == 1
    out = capsys.readouterr().out
    for name in ("Cartly-Pitch-Deck.pdf", "Cartly-Executive-Summary.docx", "Cartly-Executive-Summary.pdf",
                 "Cartly-Financial-Model.xlsx"):
        assert any(line.startswith("FAIL") and name in line for line in out.splitlines()), name
    assert "OWNER  slide 12" in out and "OWNER  export the summary PDF from Word" in out
    assert all(line.split()[0] in ("PASS", "FAIL", "OWNER") for line in out.splitlines() if line.strip())


def test_a_damaged_file_is_a_fail_line_not_a_crash(tmp_path, capsys):
    shutil.copy(WORKBOOK, tmp_path)
    (tmp_path / "Cartly-Pitch-Deck.pdf").write_text("not a pdf")
    assert check.main(["--submission", str(tmp_path)]) == 1
    assert any(line.startswith("FAIL") and "deck" in line for line in capsys.readouterr().out.splitlines())
