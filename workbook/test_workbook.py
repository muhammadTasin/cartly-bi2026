"""Checks on the submitted workbook. Run from the repo root: python3 -m pytest workbook"""
import json
import subprocess
import tempfile
from dataclasses import asdict, replace
from pathlib import Path

import openpyxl
import pytest
from openpyxl.formula.tokenizer import Tokenizer

from finance.model import CASES, Inputs, _bridge, _running_parts, run

ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / "submission" / "Cartly-Financial-Model.xlsx"
MODEL = json.loads((ROOT / "finance" / "out" / "model.json").read_text(encoding="utf-8"))
TEAM = json.loads((ROOT / "team.json").read_text(encoding="utf-8"))

SHEETS = ["Read me", "Inputs", "Cases", "Bridge", "Budget", "Break points", "Checks"]
WHAT_IF = "What if everything goes a little worse"
AMBER = "FFF3CF"
ERRORS = ("#REF!", "#DIV/0!", "#VALUE!", "#NAME?", "#N/A", "#NUM!", "#NULL!", "Err:")
FEE_SENTENCE = "The cash fee is pricing, not AI. Without it the plan misses the loss target."
FEE = "Cash fee per delivered COD order (pricing, not AI)"
RESULT_ROWS = {"loss": "Operating loss at month 12, Tk crore", "delivered": "Delivered orders at month 12",
               "loss_met": "Loss target", "volume_met": "Volume target",
               "loss_room": "Room left under the loss target, Tk crore (minus = over)",
               "delivered_room": "Deliveries to spare above the volume target (minus = short)"}
LABELS = {x["id"]: x["label"] for x in MODEL["inputs"]} | {"cod_fee_tk": FEE}


def recalculated(*changes):
    """The submitted file after `changes`, with every formula worked out afresh by LibreOffice.

    Saving through openpyxl drops the stored values, so LibreOffice cannot pass old numbers through.
    """
    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        wb = openpyxl.load_workbook(BOOK)
        for change in changes:
            change(wb)
        wb.save(tmp / "copy.xlsx")
        subprocess.run(["soffice", f"-env:UserInstallation={(tmp / 'profile').as_uri()}", "--headless",
                        "--convert-to", "xlsx", "--outdir", str(tmp / "out"), str(tmp / "copy.xlsx")],
                       check=True, capture_output=True, timeout=180)
        return openpyxl.load_workbook(tmp / "out" / "copy.xlsx", data_only=True)


def row_of(ws, label, after=0):
    for row in range(after + 1, ws.max_row + 1):
        if ws.cell(row, 1).value == label:
            return row
    raise KeyError(f"{ws.title}: no row {label!r} after row {after}")


def cell_of(ws, value):
    for row in ws.iter_rows():
        for cell in row:
            if cell.value == value:
                return cell
    raise KeyError(f"{ws.title}: no cell {value!r}")


def set_input(input_id, value):
    """Type a new value in the Inputs list."""
    def change(wb):
        ws = wb["Inputs"]
        ws.cell(row_of(ws, LABELS[input_id]), 2).value = value
    return change


def set_scenario(case, input_id, value):
    """Type a new value in one column of the scenario block."""
    def change(wb):
        ws = wb["Inputs"]
        head = cell_of(ws, case)
        ws.cell(row_of(ws, LABELS[input_id], head.row), head.column).value = value
    return change


def case_results(wb):
    ws = wb["Cases"]
    head = cell_of(ws, "Base")
    rows = {key: row_of(ws, label, head.row) for key, label in RESULT_ROWS.items()}
    return {ws.cell(head.row, col).value: {key: ws.cell(row, col).value for key, row in rows.items()}
            for col in range(head.column, ws.max_column + 1) if ws.cell(head.row, col).value}


def table(ws, header):
    """The rows under a header row, as {column A: {header: value}}, up to the first blank row."""
    head = cell_of(ws, header)
    names = {cell.column: cell.value for cell in ws[head.row] if cell.value}
    rows = {}
    for row in range(head.row + 1, ws.max_row + 1):
        label = ws.cell(row, 1).value
        if label is None:
            break
        rows[label] = {name: ws.cell(row, col).value for col, name in names.items()}
    return rows


def is_formula(value):
    return isinstance(value, str) and value.startswith("=")


def is_amber(cell):
    return cell.fill.fill_type == "solid" and cell.fill.fgColor.rgb.endswith(AMBER)


def strings(wb):
    return [(ws.title, cell.coordinate, cell.value) for ws in wb for row in ws.iter_rows()
            for cell in row if isinstance(cell.value, str)]


def word(met):
    return "Met" if met else "Missed"


def test_no_hardcoded_results():
    wb = openpyxl.load_workbook(BOOK)
    formulas = 0
    for name in ("Cases", "Bridge", "Budget"):
        for row in wb[name].iter_rows():
            for cell in row:
                value = cell.value
                if is_formula(value):
                    literals = {float(t.value) for t in Tokenizer(value).items
                                if t.type == "OPERAND" and t.subtype == "NUMBER"}
                    assert literals <= {0.0, 1.0, 10_000_000.0}, (name, cell.coordinate, value)
                    formulas += 1
                elif isinstance(value, (int, float)):
                    # The only numbers typed outside Inputs are the assumed spend by gate.
                    assert name == "Budget" and is_amber(cell), (name, cell.coordinate, value)
    assert formulas > 500


def test_budget_totals_are_formulas():
    ws = openpyxl.load_workbook(BOOK)["Budget"]
    gates = table(ws, "Item")
    assert gates
    total = cell_of(ws, "Total").column
    items = [row for row in range(1, ws.max_row + 1) if isinstance(ws.cell(row, 2).value, (int, float))]
    assert len(items) == 9          # typed by gate: eight one-off items and the running costs of the ramp
    assert all(is_formula(ws.cell(row, total).value) for row in items)
    for label in ("One-off costs, total", "Asked by gate"):
        row = row_of(ws, label)
        assert all(is_formula(ws.cell(row, col).value) for col in range(2, total + 1)), label
    for label in ("Total asked", "Left unspent, stays as runway", "Running costs from month 12, total"):
        assert is_formula(ws.cell(row_of(ws, label), 2).value), label


def test_libreoffice_agrees_with_python():
    wb = recalculated()
    got = case_results(wb)
    assert list(got) == [c["label"] for c in MODEL["cases"]] + [WHAT_IF]
    for case in MODEL["cases"]:
        result = got[case["label"]]
        assert result["loss"] == pytest.approx(case["loss"], abs=0.001), case["id"]
        assert result["delivered"] == pytest.approx(case["delivered"], abs=1), case["id"]
        assert (result["loss_met"], result["volume_met"]) == (word(case["meets_loss"]), word(case["meets_volume"]))
        assert result["loss_room"] == pytest.approx(MODEL["targets"]["loss"] - case["loss"], abs=0.001)
        assert result["delivered_room"] == pytest.approx(case["delivered"] - MODEL["targets"]["delivered"], abs=1)
    assert got[WHAT_IF]["loss"] == pytest.approx(26.10, abs=0.005)
    assert got[WHAT_IF]["delivered"] == pytest.approx(1_863_131, abs=1)
    checks = table(wb["Checks"], "Result")
    assert len(checks) > 70
    assert {label: row["Status"] for label, row in checks.items() if row["Status"] != "OK"} == {}


def test_checks_compare_with_pasted_python_values_and_can_fail():
    formulas = openpyxl.load_workbook(BOOK)["Checks"]
    rows = table(formulas, "Result")
    assert all(not is_formula(row["Python (pasted)"]) and row["Python (pasted)"] is not None for row in rows.values())
    assert all(is_formula(row["Workbook"]) and is_formula(row["Status"]) for row in rows.values())
    assert rows["Base: operating loss, Tk crore"]["Python (pasted)"] == MODEL["cases"][0]["loss"]
    changed = table(recalculated(set_input("cod_fee_tk", 25))["Checks"], "Result")
    assert changed["Base: operating loss, Tk crore"]["Status"] == "CHECK"


def test_recalculates_after_a_change():
    wb = recalculated(set_scenario("Base", "cod_fee_tk", 0), set_scenario("Base", "fee_leave", 0))
    base = case_results(wb)["Base"]
    assert base["loss"] == pytest.approx(28.62, abs=0.005)
    assert base["delivered"] == pytest.approx(1_934_812, abs=1)


def test_a_change_in_the_inputs_list_reaches_every_case_as_in_python():
    changed = {"fee_leave": 0.03, "refusals_prevented": 0.10, "call_orders": 300_000, "effects_on_prepaid": False}
    typed = changed | {"effects_on_prepaid": "No"}
    got = case_results(recalculated(*(set_input(key, value) for key, value in typed.items())))
    plan = asdict(Inputs())
    for cid, label, inputs in CASES:
        own = {key: value for key, value in asdict(inputs).items() if value != plan[key]}
        expected = run(replace(Inputs(**changed), **own))
        label = next(c["label"] for c in MODEL["cases"] if c["id"] == cid)
        assert got[label]["loss"] == pytest.approx(expected.loss, abs=1e-6), cid
        assert got[label]["delivered"] == pytest.approx(expected.delivered, abs=1e-3), cid


def test_every_input_is_wired_as_in_the_python_model():
    """Give every input its own new value at once: a formula that reads the wrong cell then disagrees."""
    changed, typed = {}, {}
    for n, (key, value) in enumerate(asdict(Inputs()).items(), 1):
        if isinstance(value, bool):
            changed[key], typed[key] = False, "No"
        else:
            changed[key] = typed[key] = value * (1 + n / 100) if value else {"good_orders_lost": 3_000}.get(key, 0.07)
    wb = recalculated(*(set_input(key, value) for key, value in typed.items()))
    got = case_results(wb)

    plan = asdict(Inputs())
    columns = {next(c["label"] for c in MODEL["cases"] if c["id"] == cid):
               {key: value for key, value in asdict(inputs).items() if value != plan[key]}
               for cid, _, inputs in CASES}
    columns[WHAT_IF] = {"effect_multiplier": 0.9, "fee_leave": 0.03, "first_time_lost": 0.08}
    for label, own in columns.items():
        expected = run(replace(Inputs(**changed), **own))
        assert got[label]["loss"] == pytest.approx(expected.loss, abs=1e-6), label
        assert got[label]["delivered"] == pytest.approx(expected.delivered, abs=1e-3), label

    i = Inputs(**changed)
    r = run(i)
    bridge = list(table(wb["Bridge"], "Step").values())
    steps = [row for row in bridge if isinstance(row["Tk crore"], (int, float))]
    put_off = steps.pop(-2)
    assert put_off["Tk crore"] == pytest.approx(3_000 * i.delivered_tk / 10_000_000, abs=1e-9)
    assert [row["Tk crore"] for row in steps] == pytest.approx([x["value"] for x in _bridge(i, r)], abs=1e-6)
    ws = wb["Budget"]
    running = [row["Tk crore"] for row in table(ws, "Yearly running cost").values()]
    parts = list(_running_parts(i, r.orders).values())
    assert running == pytest.approx(parts + [sum(parts)], abs=1e-9)


def test_inputs_lists_every_input_once_and_marks_assumptions():
    ws = openpyxl.load_workbook(BOOK)["Inputs"]
    scenarios = cell_of(ws, "Base").row
    listed = [ws.cell(row, 1).value for row in range(1, scenarios)]
    for item in MODEL["inputs"]:
        assert listed.count(LABELS[item["id"]]) == 1, item["id"]
        row = row_of(ws, LABELS[item["id"]])
        value = ws.cell(row, 2)
        shown = ("Yes" if item["value"] else "No") if isinstance(item["value"], bool) else item["value"]
        assert value.value == shown, item["id"]
        assert is_amber(value) == (item["kind"] == "assumption"), item["id"]
        assert ws.cell(row, 3).value == item["unit"] and ws.cell(row, 4).value == item["kind"]
        assert ws.cell(row, 5).value.startswith("Section" if item["kind"] == "case" else "Our assumption"), item["id"]


def test_what_if_column_is_preset():
    ws = openpyxl.load_workbook(BOOK)["Inputs"]
    head = cell_of(ws, WHAT_IF)
    preset = {"effect_multiplier": 0.9, "fee_leave": 0.03, "first_time_lost": 0.08}
    levers = ["effect_multiplier", "marketing_cut", "first_time_lost", "repeats_per_lost", "cod_fee_tk", "fee_leave",
              "seller_charge_share", "wrong_prevented", "good_orders_lost", "switch_to_prepaid"]
    for key in levers:
        cell = ws.cell(row_of(ws, LABELS[key], head.row), head.column)
        assert is_amber(cell), key
        assert cell.value == preset[key] if key in preset else is_formula(cell.value), key


def test_bridge_matches_python_and_adds_up():
    values = table(recalculated()["Bridge"], "Step")
    put_off = values.pop("Good orders put off by our checks (none counted in the plan)")
    assert put_off["Tk crore"] == 0
    steps = list(values.items())[:len(MODEL["bridge"])]
    assert len(steps) == len(MODEL["bridge"])
    for step, (label, row) in zip(MODEL["bridge"], steps):
        assert label.startswith(step["label"]), step["id"]
        assert row["Tk crore"] == pytest.approx(step["value"], abs=0.001), step["id"]
        assert row["Lever"] == step.get("lever", "level"), step["id"]
    assert values["Steps add up to month 12"]["Tk crore"] == "Yes"
    assert "(pricing, not AI)" in next(label for label in values if "cash fee" in label)


def test_bridge_still_adds_up_when_good_orders_are_put_off():
    rows = table(recalculated(set_input("good_orders_lost", 5_000))["Bridge"], "Step")
    assert rows["Steps add up to month 12"]["Tk crore"] == "Yes"
    expected = run(Inputs(good_orders_lost=5_000))
    assert rows["Month 12"]["Tk crore"] == pytest.approx(expected.loss, abs=1e-6)


def test_budget_matches_python():
    ws = recalculated()["Budget"]
    budget = MODEL["budget"]
    total = cell_of(ws, "Total").column
    for item in budget["one_off"]:
        assert ws.cell(row_of(ws, item["label"]), total).value == pytest.approx(item["value"])
    asked = row_of(ws, "Asked by gate")
    by_gate = [ws.cell(asked, col).value for col in range(2, total)]
    assert by_gate == pytest.approx([g["total"] for g in budget["gates"]])
    assert ws.cell(row_of(ws, "Total asked"), 2).value == pytest.approx(budget["ask"])
    unspent = ws.cell(row_of(ws, "Left unspent, stays as runway"), 2).value
    assert unspent == pytest.approx(MODEL["targets"]["budget"] - budget["ask"])


def test_break_points_are_the_python_values_and_say_so():
    ws = openpyxl.load_workbook(BOOK)["Break points"]
    rows = list(table(ws, "What breaks it").values())
    order = ["effect_shortfall", "fee_leave", "first_time_lost", "repeats_per_lost", "good_orders_lost",
             "switch_to_prepaid"]
    assert len(rows) == len(order)
    for key, row in zip(order, rows):
        assert is_formula(row["Plan (from Inputs)"]), key
        assert row["Loss target missed beyond (Python)"] == MODEL["breaks"][key]["loss"], key
        volume = MODEL["breaks"][key].get("volume", "no effect on deliveries")
        assert row["Delivery target missed beyond (Python)"] == volume, key
    text = " ".join(value for sheet, _, value in strings(ws.parent) if sheet == "Break points")
    assert "Python" in text and "do not recalculate" in text


def test_read_me_states_the_essentials():
    wb = openpyxl.load_workbook(BOOK, data_only=True)
    text = [value for sheet, _, value in strings(wb) if sheet == "Read me"]
    assert FEE_SENTENCE in text
    joined = " ".join(text)
    assert "Tk crore unless stated" in joined and TEAM["team_name"] in joined
    assert all(member["name"] in joined for member in TEAM["members"])
    for key in ("Figure from the business case", "Our assumption", "Worked out by a formula"):
        assert any(value.startswith(key) for value in text), key
    ws = wb["Read me"]
    targets = table(ws, "Target")
    assert [row["Board limit"] for row in targets.values()] == [26, 1_900_000, 6, 26]
    assert [row["Status"] for row in targets.values()] == ["Met", "Met", "Met", "Missed"]


def test_submitted_file_has_cached_values():
    formulas = openpyxl.load_workbook(BOOK)
    values = openpyxl.load_workbook(BOOK, data_only=True)
    assert formulas.sheetnames == SHEETS
    worked_out = 0
    for ws in formulas:
        for row in ws.iter_rows():
            for cell in row:
                value = values[ws.title][cell.coordinate].value
                if is_formula(cell.value):
                    assert value is not None, (ws.title, cell.coordinate, cell.value)
                    worked_out += 1
                assert not (isinstance(value, str) and value.startswith(ERRORS)), (ws.title, cell.coordinate, value)
    assert worked_out > 800


def test_layout_is_set_for_screen_and_print():
    wb = openpyxl.load_workbook(BOOK)
    for ws in wb:
        assert ws.sheet_properties.pageSetUpPr.fitToPage, ws.title
        assert (ws.page_setup.fitToWidth, ws.page_setup.fitToHeight) == (1, 0), ws.title
        assert ws.column_dimensions["A"].width > 20, ws.title
        if ws.title != "Read me":
            assert ws.freeze_panes, ws.title


def test_plain_punctuation():
    dashes = [(sheet, cell, value) for sheet, cell, value in strings(openpyxl.load_workbook(BOOK))
              if "\u2014" in value or "\u2013" in value]
    assert dashes == []


def test_submitted_file_is_what_the_builder_writes(tmp_path):
    from workbook.build_workbook import build

    def cells(wb):
        return {(ws.title, c.coordinate): c.value for ws in wb for row in ws.iter_rows() for c in row
                if c.value is not None}

    fresh = build(tmp_path / "fresh.xlsx")
    assert cells(openpyxl.load_workbook(fresh)) == cells(openpyxl.load_workbook(BOOK))
