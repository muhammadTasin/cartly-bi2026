"""Builds submission/Cartly-Financial-Model.xlsx from the inputs of the Python finance model.

The workbook repeats the model's arithmetic as live formulas. Python results appear only on the
Break points and Checks sheets, pasted and labelled. Run from the repo root:

    python3 -m workbook.build_workbook

Needs LibreOffice: the file shipped is LibreOffice's recalculated copy, so previewers show numbers.
"""
import json
import shutil
import subprocess
import tempfile
from dataclasses import asdict
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.page import PageMargins
from openpyxl.worksheet.pagebreak import Break

from finance.model import CASES, GATE_MONTHS, GATE_RUNNING, ONE_OFF, Inputs

ROOT = Path(__file__).resolve().parents[1]
MODEL_JSON = ROOT / "finance" / "out" / "model.json"
TEAM_JSON = ROOT / "team.json"
OUT = ROOT / "submission" / "Cartly-Financial-Model.xlsx"

# The inputs a case may change, in the order the scenario block and the Cases sheet show them.
LEVERS = ["effect_multiplier", "marketing_cut", "first_time_lost", "repeats_per_lost", "cod_fee_tk", "fee_leave",
          "seller_charge_share", "wrong_prevented", "good_orders_lost", "switch_to_prepaid"]
TEST_ONLY = ["effect_multiplier", "good_orders_lost", "switch_to_prepaid", "effects_on_prepaid"]
WHAT_IF_TITLE = "What if everything goes a little worse"
WHAT_IF = {"effect_multiplier": 0.9, "fee_leave": 0.03, "first_time_lost": 0.08}

# Where each case figure sits in docs/case/BI2026-Official-Business-Case.pdf.
SECTIONS = {
    "orders": "Section 1", "failed": "Section 2", "cod_orders": "Section 2", "cod_failure": "Section 2",
    "prepaid_orders": "Section 2", "prepaid_failure": "Section 2", "first_time_orders": "Section 2 (share of orders)",
    "first_time_failure": "Section 2", "repeat_failure": "Section 2", "delivered_tk": "Section 3",
    "failed_cost_tk": "Section 3", "marketing": "Section 3", "overheads": "Section 3 (salaries and other overheads)",
    "refused_share": "Section 2", "unreachable_share": "Section 2", "wrong_share": "Section 2",
    "fake_share": "Section 2", "ml_engineer_tk_month": "Section 4", "data_scientist_tk_month": "Section 4",
    "message_tk": "Section 4", "call_tk": "Sections 2 and 4", "address_tk": "Section 4"}

INK, MUTED, BLUE, WHITE = "17223B", "46536F", "2F5BD0", "FFFFFF"
# What a cell's fill says about its number.
FILLS = {"case": WHITE, "assumed": "FFF3CF", "calc": "ECECEC", "python": "DCE6FA"}
RULE = Side(style="thin", color="B9C6E3")
BOX = Border(left=RULE, right=RULE, top=RULE, bottom=RULE)
STRONG = Side(style="medium", color=INK)
CHANGED = Border(left=STRONG, right=STRONG, top=STRONG, bottom=STRONG)

CRORE_FMT, COUNT_FMT, SHARE_FMT = "0.00", "#,##0", "0.0%"


def is_formula(value) -> bool:
    return isinstance(value, str) and value.startswith("=")


def put(ws, row, col, value, kind=None, fmt=None, bold=False, wrap=False, align=None, colour=None):
    """One cell. `kind` picks the fill; a typed case figure or assumption is blue, so it reads as editable."""
    cell = ws.cell(row, col, value)
    editable = kind in ("case", "assumed") and not is_formula(value)
    cell.font = Font(name="Arial", size=10, bold=bold, color=colour or (BLUE if editable else INK))
    if kind:
        cell.fill = PatternFill("solid", fgColor=FILLS[kind])
        cell.border = BOX
    if fmt:
        cell.number_format = fmt
    cell.alignment = Alignment(vertical="center", horizontal=align, wrap_text=wrap)
    return cell


def title(ws, text):
    ws.cell(1, 1, text).font = Font(name="Arial", size=15, bold=True, color=INK)
    ws.row_dimensions[1].height = 24


def note(ws, row, text, columns, lines=1, bold=False, colour=MUTED):
    put(ws, row, 1, text, wrap=True, bold=bold, colour=colour)
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=columns)
    ws.row_dimensions[row].height = 14 * lines + 3


def section(ws, row, text, columns):
    for col in range(1, columns + 1):
        ws.cell(row, col).border = Border(bottom=Side(style="thin", color=INK))
    cell = ws.cell(row, 1, text)
    cell.font = Font(name="Arial", size=11, bold=True, color=INK)
    cell.alignment = Alignment(vertical="bottom")
    ws.row_dimensions[row].height = 21


def header(ws, row, names, lines=1):
    for col, name in enumerate(names, 1):
        cell = put(ws, row, col, name, bold=True, wrap=True, colour=WHITE, align="left" if col == 1 else "center")
        cell.fill = PatternFill("solid", fgColor=INK)
    ws.row_dimensions[row].height = 14 * lines + 4


def new_page_at(ws, row):
    ws.row_breaks.append(Break(id=row - 1))


def status_colours(ws, cells):
    """Green for Met and OK, red for Missed and CHECK. The word always says it too."""
    for words, text, tint in ((("Met", "OK"), "0A6B4A", "E2F4EC"), (("Missed", "CHECK"), "A82B17", "FCE9E5")):
        for word in words:
            ws.conditional_formatting.add(cells, CellIsRule(
                operator="equal", formula=[f'"{word}"'], font=Font(color=text, bold=True),
                fill=PatternFill("solid", bgColor=tint)))


def page(ws, widths, freeze=None, landscape=True, repeat=None):
    for col, width in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(col)].width = width
    ws.freeze_panes = freeze
    ws.sheet_view.showGridLines = False
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.fitToWidth, ws.page_setup.fitToHeight = 1, 0
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.orientation = "landscape" if landscape else "portrait"
    ws.page_margins = PageMargins(left=0.4, right=0.4, top=0.5, bottom=0.6, header=0.2, footer=0.3)
    ws.print_options.horizontalCentered = True
    if repeat:
        ws.print_title_rows = repeat
    ws.oddFooter.left.text = "&A"
    ws.oddFooter.right.text = "Page &P of &N"


def name_cell(wb, name, ws, row, col=2):
    """Lets formulas say `cod_orders` instead of a cell address."""
    target = f"'{ws.title}'!${get_column_letter(col)}${row}"
    wb.defined_names[name] = DefinedName(name, attr_text=target)


def input_format(value, unit) -> str:
    if unit == "share":
        return SHARE_FMT
    if unit == "orders":
        return COUNT_FMT if float(value).is_integer() else "0.000"
    if unit == "Tk":
        return COUNT_FMT if float(value).is_integer() else CRORE_FMT
    if unit in ("Tk crore", "multiple"):
        return CRORE_FMT
    return "0.0" if unit in ("messages", "attempts") else "0"


def inputs_sheet(wb, ws, model, labels, case_titles, changes):
    """The list of every input, then the scenario block. Returns the row of each lever in the block."""
    by_id = {x["id"]: x for x in model["inputs"]}
    last = 1 + len(case_titles)
    title(ws, "Inputs")
    note(ws, 2, "Change a blue number in the list: the Base column below and every case follow it. "
                "Amber is our assumption. White is a figure from the business case.", last)
    header(ws, 4, ["Input", "Value", "Unit", "Kind", "Case section"])

    listed, yes_no = {}, DataValidation(type="list", formula1='"Yes,No"', allow_blank=False)
    ws.add_data_validation(yes_no)
    groups = [("From the business case", [x["id"] for x in model["inputs"] if x["kind"] == "case"]),
              ("Our assumptions", [x["id"] for x in model["inputs"]
                                   if x["kind"] == "assumption" and x["id"] not in TEST_ONLY]),
              ("Neutral in the plan: change these only to test it", TEST_ONLY)]
    row = 5
    for heading, ids in groups:
        if heading == "Our assumptions":
            new_page_at(ws, row)
        section(ws, row, heading, 5)
        for input_id in ids:
            row += 1
            item = by_id[input_id]
            kind = "case" if item["kind"] == "case" else "assumed"
            value = item["value"]
            put(ws, row, 1, labels[input_id])
            if isinstance(value, bool):
                cell = put(ws, row, 2, "Yes" if value else "No", kind, align="right")
                yes_no.add(cell.coordinate)
            else:
                put(ws, row, 2, value, kind, input_format(value, item["unit"]))
            put(ws, row, 3, item["unit"], align="center")
            put(ws, row, 4, item["kind"], align="center")
            source = SECTIONS[input_id] if kind == "case" else "Our assumption"
            put(ws, row, 5, source + (". Pricing, not AI" if input_id == "cod_fee_tk" else ""))
            listed[input_id] = row
            if input_id not in LEVERS:
                name_cell(wb, input_id, ws, row)
        row += 1

    section(ws, row, "Board targets and units", 5)
    targets = model["targets"]
    for name, label, value, unit, kind, source, fmt in (
            ("target_loss", "Loss target at month 12, at most", targets["loss"], "Tk crore", "case", "Section 5",
             CRORE_FMT),
            ("target_delivered", "Delivered orders target a year, at least", targets["delivered"], "orders", "case",
             "Section 5", COUNT_FMT),
            ("budget_ceiling", "Budget ceiling, first 12 months", targets["budget"], "Tk crore", "case",
             "Sections 4 and 5", CRORE_FMT),
            ("months_in_year", "Months in a year", 12, "months", "unit", "Calendar", "0")):
        row += 1
        put(ws, row, 1, label)
        put(ws, row, 2, value, "case", fmt)
        put(ws, row, 3, unit, align="center")
        put(ws, row, 4, kind, align="center")
        put(ws, row, 5, source)
        name_cell(wb, name, ws, row)

    row += 2
    new_page_at(ws, row)
    section(ws, row, "Scenarios: the inputs each case changes", last)
    row += 1
    note(ws, row, "A bold value in a dark box is what that case changes. The other values copy the Base column, "
                  "and Base copies the list above.", last)
    row += 1
    header(ws, row, ["Input a case can change", *case_titles], lines=4)
    levers = {}
    for lever in LEVERS:
        row += 1
        item = by_id[lever]
        fmt = input_format(item["value"], item["unit"])
        put(ws, row, 1, labels[lever])
        for col, changed in enumerate(changes, 2):
            if lever in changed:
                put(ws, row, col, changed[lever], "assumed", fmt, bold=True).border = CHANGED
            else:
                source = f"=$B${listed[lever]}" if col == 2 else f"=$B{row}"
                put(ws, row, col, source, "assumed", fmt)
        levers[lever] = row
    page(ws, [58] + [15] * len(case_titles), freeze="B3")
    return levers


# The model, line by line, in the order finance/model.py works it out. {key} is that line in the same
# column; a bare name is a cell on Inputs. Entries with one item are headings.
CASE_LINES = [
    ("1. Ad cut",),
    ("first_lost", "First-time orders lost through the ad cut", "=first_time_orders*{first_time_lost}", COUNT_FMT),
    ("repeat_lost", "Repeat orders those customers would have placed", "={first_lost}*{repeats_per_lost}", COUNT_FMT),
    ("lost", "Orders lost through the ad cut", "={first_lost}+{repeat_lost}", COUNT_FMT),
    ("orders_after_cut", "Orders placed after the ad cut", "=orders-{lost}", COUNT_FMT),
    ("failed_after_cut", "Failed orders after the ad cut",
     "=failed-{first_lost}*first_time_failure-{repeat_lost}*repeat_failure", COUNT_FMT),
    ("cod_after_cut", "Cash on delivery orders after the ad cut", "=cod_orders-{lost}*cod_orders/orders", COUNT_FMT),
    ("2. Cash fee (pricing, not AI)",),
    ("fee_leavers", "Cash orders the fee drives off", "={cod_after_cut}*{fee_leave}", COUNT_FMT),
    ("orders_placed", "Orders placed", "={orders_after_cut}-{fee_leavers}", COUNT_FMT),
    ("failed_before", "Failed orders before any action", "={failed_after_cut}-{fee_leavers}*cod_failure", COUNT_FMT),
    ("delivered_before", "Delivered orders before any action", "={orders_placed}-{failed_before}", COUNT_FMT),
    ("3. Actions on the orders that remain",),
    ("reachable", "Failed orders the actions before dispatch can reach",
     '={failed_before}-IF(effects_on_prepaid="No",(prepaid_orders-{lost}*prepaid_orders/orders)*prepaid_failure,0)',
     COUNT_FMT),
    ("unreachable", "Unreachable failures turned into deliveries",
     "={reachable}*unreachable_share*unreachable_rescued*{effect_multiplier}", COUNT_FMT),
    ("refusals", "Refusals prevented", "={reachable}*refused_share*refusals_prevented*{effect_multiplier}", COUNT_FMT),
    ("fakes", "Fake orders stopped before dispatch",
     "={reachable}*fake_share*fakes_stopped*{effect_multiplier}", COUNT_FMT),
    ("wrong", "Wrong or damaged items prevented (seller checks)",
     "={failed_before}*wrong_share*{wrong_prevented}*{effect_multiplier}", COUNT_FMT),
    ("wrong_left", "Wrong or damaged items still failing", "={failed_before}*wrong_share-{wrong}", COUNT_FMT),
    ("rescued", "Failures turned into deliveries, wrong items included",
     "={unreachable}+{refusals}*refusals_delivered_share+{wrong}", COUNT_FMT),
    ("stopped", "Doomed orders cancelled before dispatch",
     "={refusals}*(1-refusals_delivered_share)+{fakes}", COUNT_FMT),
    ("4. Deliveries and income (Tk crore a year)",),
    ("delivered", "Delivered orders", "={delivered_before}+{rescued}-{good_orders_lost}", COUNT_FMT),
    ("failed_left", "Failed orders", "={failed_before}-{rescued}-{stopped}", COUNT_FMT),
    ("ship_failure", "Share of shipped orders that fail", "={failed_left}/({delivered}+{failed_left})", SHARE_FMT),
    ("contribution", "Contribution from orders, before the fee",
     "=({delivered}*delivered_tk-{failed_left}*failed_cost_tk)/10000000", CRORE_FMT),
    ("cod_share", "Cash on delivery share of deliveries",
     "=cod_orders*(1-cod_failure)/(orders-failed)", SHARE_FMT),
    ("fee_income", "Cash fee income (pricing, not AI)",
     "={delivered}*{cod_share}*{cod_fee_tk}*(1-{switch_to_prepaid})/10000000", CRORE_FMT),
    ("seller_recovery", "Charges recovered from sellers",
     "={wrong_left}*{seller_charge_share}*seller_charge_tk/10000000", CRORE_FMT),
    ("5. Running costs and loss (Tk crore a year)",),
    ("team", "New hires",
     "=(ml_engineers*ml_engineer_tk_month+data_scientists*data_scientist_tk_month)*months_in_year/10000000",
     CRORE_FMT),
    ("messages", "SMS and WhatsApp messages", "={orders_placed}*messages_per_order*message_tk/10000000", CRORE_FMT),
    ("calls", "Agent calls", "=call_orders*call_attempts*call_tk/10000000", CRORE_FMT),
    ("address", "Address checks", "=address_checks*address_tk/10000000", CRORE_FMT),
    ("cloud_cost", "Cloud, model API and monitoring", "=cloud", CRORE_FMT),
    ("running", "Running costs", "=SUM({team},{messages},{calls},{address},{cloud_cost})", CRORE_FMT),
    ("marketing_after", "Marketing after the cut", "=marketing*(1-{marketing_cut})", CRORE_FMT),
    ("other_overheads", "Salaries and other overheads today", "=overheads", CRORE_FMT),
    ("loss", "Loss: marketing + overheads + running costs, less income",
     "={marketing_after}+{other_overheads}+{running}-{contribution}-{fee_income}-{seller_recovery}", CRORE_FMT),
    ("Against the board targets",),
    ("result_loss", "Operating loss at month 12, Tk crore", "={loss}", CRORE_FMT),
    ("result_delivered", "Delivered orders at month 12", "={delivered}", COUNT_FMT),
    ("loss_met", "Loss target", '=IF({loss}<=target_loss,"Met","Missed")', None),
    ("volume_met", "Volume target", '=IF({delivered}>=target_delivered,"Met","Missed")', None),
    ("loss_room", "Room left under the loss target, Tk crore (minus = over)", "=target_loss-{loss}", CRORE_FMT),
    ("delivered_room", "Deliveries to spare above the volume target (minus = short)",
     "={delivered}-target_delivered", COUNT_FMT),
]
# Lines that only copy one input keep that input's colour.
COPIES = {"cloud_cost": "assumed", "other_overheads": "case"}


def cases_sheet(ws, model, labels, case_titles, levers):
    """One column per case. Returns the row of each line."""
    last = 1 + len(case_titles)
    title(ws, "Cases: month 12, one column per case")
    note(ws, 2, "Amber rows are our assumptions, copied from Inputs. Grey cells are formulas. "
                "The order of the lines is the order of the calculation.", last)
    header(ws, 4, ["Line", *case_titles], lines=4)

    by_id = {x["id"]: x for x in model["inputs"]}
    rows, row = {}, 5
    section(ws, row, "Assumptions used in each case", last)
    for lever in LEVERS:
        row += 1
        rows[lever] = row
    lines = []
    for line in CASE_LINES:
        row += 1
        if len(line) == 1:
            if line[0].startswith("5."):
                new_page_at(ws, row)
            section(ws, row, line[0], last)
        else:
            rows[line[0]] = row
            lines.append(line)

    for col in range(2, last + 1):
        letter = get_column_letter(col)
        here = {key: f"{letter}{line_row}" for key, line_row in rows.items()}
        for lever in LEVERS:
            fmt = input_format(by_id[lever]["value"], by_id[lever]["unit"])
            put(ws, rows[lever], col, f"=Inputs!{letter}{levers[lever]}", "assumed", fmt)
        for key, _, formula, fmt in lines:
            put(ws, rows[key], col, formula.format(**here), COPIES.get(key, "calc"), fmt,
                bold=key in ("loss", "delivered"), align="right")
    for lever in LEVERS:
        put(ws, rows[lever], 1, labels[lever])
    for key, label, _, _ in lines:
        put(ws, rows[key], 1, label, bold=key.startswith("result_"))
    status_colours(ws, f"B{rows['loss_met']}:{get_column_letter(last)}{rows['volume_met']}")
    page(ws, [58] + [15] * len(case_titles), freeze="B5", repeat="4:4")
    return rows


def bridge_sheet(ws, model, at, no_fee_loss, no_fee_status):
    """Last year to month 12, from the Base column. `at` gives the Base column cell of a Cases line."""
    title(ws, "Bridge: from last year's loss to month 12")
    note(ws, 2, "Base case, Tk crore a year. A minus sign means the loss falls. "
                "The cash fee is pricing, not AI.", 4)
    header(ws, 4, ["Step", "Lever", "Tk crore", "Loss after this step"])

    result = "(delivered_tk*(1-{0}_failure)-failed_cost_tk*{0}_failure)"   # Tk earned by one order placed
    formulas = {
        "today": "=marketing+overheads-((orders-failed)*delivered_tk-failed*failed_cost_tk)/10000000",
        "dispatch": f"=-(({at('rescued')}-{at('wrong')})*(delivered_tk+failed_cost_tk)"
                    f"+{at('stopped')}*failed_cost_tk)/10000000",
        "ads": f"=-(marketing*{at('marketing_cut')}-({at('first_lost')}*{result.format('first_time')}"
               f"+{at('repeat_lost')}*{result.format('repeat')})/10000000)",
        "fee": f"=-({at('fee_income')}-{at('fee_leavers')}*{result.format('cod')}/10000000)",
        "sellers": f"=-({at('wrong')}*(delivered_tk+failed_cost_tk)/10000000+{at('seller_recovery')})",
        "running": f"={at('running')}",
        "month12": f"={at('loss')}"}
    # Labels that carry a number follow the input.
    live_labels = {"fee": f'="Tk "&TEXT({at("cod_fee_tk")},"#,##0")&" cash fee (pricing, not AI)"',
                   "sellers": '="Seller checks and Tk "&TEXT(seller_charge_tk,"#,##0")&" charge"'}
    # Not one of the five steps: nothing is counted in the plan, but without it a tried value would not add up.
    put_off = {"id": "put_off", "label": "Good orders put off by our checks (none counted in the plan)",
               "kind": "step", "lever": "cost"}
    steps = model["bridge"][:-1] + [put_off] + model["bridge"][-1:]
    formulas["put_off"] = f"={at('good_orders_lost')}*delivered_tk/10000000"

    row, rows = 4, {}
    for step in steps:
        row += 1
        rows[step["id"]] = row
        level = step["kind"] == "level"
        put(ws, row, 1, live_labels.get(step["id"], step["label"]), bold=level)
        put(ws, row, 2, step.get("lever", "level"), align="center")
        put(ws, row, 3, formulas[step["id"]], "calc", CRORE_FMT, bold=level)
        put(ws, row, 4, f"=C{row}" if level else f"=D{row - 1}+C{row}", "calc", CRORE_FMT, bold=level)
    row += 1
    put(ws, row, 1, "Steps add up to month 12")
    put(ws, row, 3, f'=IF(ABS(D{row - 2}-C{row - 1})<1/10000000,"Yes","No")', "calc", align="right")

    row += 2
    put(ws, row, 1, "Loss without the cash fee, Tk crore, and the loss target")
    put(ws, row, 3, f"=Cases!{no_fee_loss}", "calc", CRORE_FMT)
    put(ws, row, 4, f"=Cases!{no_fee_status}", "calc", align="center")
    status_colours(ws, f"D{row}")
    page(ws, [66, 11, 13, 21], freeze="A5", landscape=False)
    return rows


def budget_sheet(ws, model, at):
    """Spend by gate (ours), the unspent part of the ceiling and the yearly running costs."""
    gates = len(GATE_MONTHS)
    total = gates + 2
    last_gate = get_column_letter(gates + 1)
    title(ws, "Budget: the first 12 months")
    note(ws, 2, "Tk crore. The spend and its split by gate are our assumption. Money is released gate by gate.",
         total)
    header(ws, 4, ["Item", *(f"Months {months}" for months in GATE_MONTHS), "Total"])

    def row_total(row, kind="calc", bold=False):
        put(ws, row, total, f"=SUM(B{row}:{last_gate}{row})", kind, CRORE_FMT, bold=bold)

    section(ws, 5, "One-off costs", total)
    row = 5
    for _, label, by_gate in ONE_OFF:
        row += 1
        put(ws, row, 1, label)
        for col, value in enumerate(by_gate, 2):
            put(ws, row, col, value, "assumed", CRORE_FMT)
        row_total(row)
    last_item = row
    row += 1
    one_off = row
    put(ws, row, 1, "One-off costs, total", bold=True)
    for col in range(2, total + 1):
        letter = get_column_letter(col)
        put(ws, row, col, f"=SUM({letter}6:{letter}{last_item})", "calc", CRORE_FMT, bold=True)

    row += 1
    section(ws, row, "Running costs while building", total)
    row += 1
    ramp = row
    put(ws, row, 1, "Running costs during the ramp")
    for col, value in enumerate(GATE_RUNNING, 2):
        put(ws, row, col, value, "assumed", CRORE_FMT)
    row_total(row)
    row += 1
    asked = row
    put(ws, row, 1, "Asked by gate", bold=True)
    for col in range(2, total + 1):
        letter = get_column_letter(col)
        put(ws, row, col, f"={letter}{one_off}+{letter}{ramp}", "calc", CRORE_FMT, bold=True)

    row += 2
    section(ws, row, f"Against the Tk {model['targets']['budget']:g} crore budget", total)
    row += 1
    ceiling = row
    put(ws, row, 1, "Budget ceiling, first 12 months")
    put(ws, row, 2, "=budget_ceiling", "case", CRORE_FMT)
    row += 1
    total_asked = row
    put(ws, row, 1, "Total asked", bold=True)
    put(ws, row, 2, f"={get_column_letter(total)}{asked}", "calc", CRORE_FMT, bold=True)
    row += 1
    put(ws, row, 1, "Left unspent, stays as runway")
    put(ws, row, 2, f"=B{ceiling}-B{total_asked}", "calc", CRORE_FMT)
    row += 1
    met = row
    put(ws, row, 1, "Budget target")
    put(ws, row, 2, f'=IF(B{total_asked}<=B{ceiling},"Met","Missed")', "calc", align="right")
    status_colours(ws, f"B{met}")

    row += 2
    section(ws, row, "Running costs a year from month 12 (Base case, counted in the loss)", total)
    row += 1
    header(ws, row, ["Yearly running cost", "Tk crore"])
    parts = {}
    for part in model["running_costs"]:
        row += 1
        parts[part["id"]] = row
        key = "cloud_cost" if part["id"] == "cloud" else part["id"]
        put(ws, row, 1, part["label"])
        put(ws, row, 2, f"=Cases!{at(key, absolute=False)}", COPIES.get(key, "calc"), CRORE_FMT)
    row += 1
    put(ws, row, 1, "Running costs from month 12, total", bold=True)
    put(ws, row, 2, f"=SUM(B{min(parts.values())}:B{max(parts.values())})", "calc", CRORE_FMT, bold=True)
    note(ws, row + 2, "No money is added to the budget for the cash fee (pricing, not AI). "
                      "The app and trial lines cover it.", total)
    page(ws, [50] + [12] * gates + [10], freeze="B5", landscape=False)
    return {"one_off_rows": range(6, last_item + 1), "one_off": one_off, "ramp": ramp, "asked": asked,
            "total_asked": total_asked, "parts": parts, "total_col": get_column_letter(total)}


def break_points_sheet(ws, model, labels, at):
    title(ws, "Break points: how far an assumption can move")
    note(ws, 2, "The two Python columns are pasted from the Python finance model, worked out for the plan as "
                "submitted with everything else at base. They do not recalculate when you change an input.",
         5, lines=2)
    put(ws, 3, 1, '=IF(Checks!$A$3="","",IF(COUNTIF(Checks!$F:$F,"CHECK")=0,'
                  '"The workbook still gives the submitted results.",'
                  '"An input has changed: the Python columns describe the submitted plan only."))', bold=True)
    header(ws, 4, ["What breaks it", "Measured in", "Plan (from Inputs)",
                   "Delivery target missed beyond (Python)", "Loss target missed beyond (Python)"], lines=2)
    breaks = model["breaks"]
    rows = [
        ("effect_shortfall", "Failure effects weaker than assumed", "share weaker",
         f"=1-Cases!{at('effect_multiplier', absolute=False)}", "assumed", SHARE_FMT, SHARE_FMT),
        ("fee_leave", "Cash orders the fee drives off (pricing, not AI)", "share of cash orders", None, "assumed",
         SHARE_FMT, SHARE_FMT),
        ("first_time_lost", labels["first_time_lost"], "share", None, "assumed", SHARE_FMT, SHARE_FMT),
        ("repeats_per_lost", labels["repeats_per_lost"], "orders", None, "assumed", "0.000", CRORE_FMT),
        ("good_orders_lost", labels["good_orders_lost"], "orders", None, "assumed", COUNT_FMT, COUNT_FMT),
        ("switch_to_prepaid", "Cash customers who switch to prepaid, with no fall in failures",
         "share of paid cash deliveries", None, "assumed", SHARE_FMT, SHARE_FMT)]
    for row, (key, label, unit, plan, kind, plan_fmt, fmt) in enumerate(rows, 5):
        put(ws, row, 1, label)
        put(ws, row, 2, unit)
        put(ws, row, 3, plan or f"=Cases!{at(key, absolute=False)}", kind, plan_fmt)
        volume = breaks[key].get("volume", "no effect on deliveries")
        put(ws, row, 4, volume, "python", fmt, align="right")
        put(ws, row, 5, breaks[key]["loss"], "python", fmt, align="right")
    note(ws, 12, "How to read a row: move that one assumption past the value shown and the target is missed. "
                 "Deliveries are the tighter target.", 5)
    page(ws, [62, 28, 18, 22, 22], freeze="B5")


def checks_sheet(ws, model, case_at, bridge, budget):
    """Every result of the workbook beside the Python value of the same thing."""
    rows = []   # label, workbook formula, python value, allowed difference, number format
    for col, case in enumerate(model["cases"], 2):
        name = case["label"]
        rows += [
            (f"{name}: operating loss, Tk crore", case_at("loss", col), case["loss"], 0.001, "0.0000"),
            (f"{name}: delivered orders", case_at("delivered", col), case["delivered"], 1, COUNT_FMT),
            (f"{name}: loss target", case_at("loss_met", col), "Met" if case["meets_loss"] else "Missed", None, None),
            (f"{name}: volume target", case_at("volume_met", col), "Met" if case["meets_volume"] else "Missed",
             None, None)]
    base = model["base"]
    for key, label, tolerance, fmt in (
            ("rescued", "failures turned into deliveries", 1, COUNT_FMT),
            ("stopped", "doomed orders stopped", 1, COUNT_FMT),
            ("ship_failure", "share of shipped orders that fail", 0.0001, "0.00%"),
            ("contribution", "contribution, Tk crore", 0.001, "0.0000"),
            ("fee_income", "cash fee income (pricing), Tk crore", 0.001, "0.0000"),
            ("seller_recovery", "seller charges, Tk crore", 0.001, "0.0000"),
            ("running", "running costs, Tk crore", 0.001, "0.0000"),
            ("first_lost", "first-time orders lost", 1, COUNT_FMT),
            ("repeat_lost", "repeat orders lost", 1, COUNT_FMT),
            ("fee_leavers", "cash orders driven off by the fee", 1, COUNT_FMT)):
        rows.append((f"Base: {label}", case_at(key, 2), base[key], tolerance, fmt))
    rows += [("Base: room under the loss target, Tk crore", case_at("loss_room", 2), model["headroom"]["loss"],
              0.001, "0.0000"),
             ("Base: deliveries to spare", case_at("delivered_room", 2), model["headroom"]["delivered"], 1, COUNT_FMT)]
    for step in model["bridge"]:
        rows.append((f"Bridge: {step['label']}, Tk crore", f"=Bridge!C{bridge[step['id']]}", step["value"],
                     0.001, "0.0000"))
    for part in model["running_costs"]:
        rows.append((f"Running cost: {part['label']}, Tk crore", f"=Budget!B{budget['parts'][part['id']]}",
                     part["value"], 0.001, "0.0000"))
    total = budget["total_col"]
    for budget_row, item in zip(budget["one_off_rows"], model["budget"]["one_off"]):
        rows.append((f"Budget: {item['label']}, Tk crore", f"=Budget!{total}{budget_row}", item["value"],
                     0.001, "0.0000"))
    for col, gate in enumerate(model["budget"]["gates"], 2):
        rows.append((f"Budget: asked in months {gate['months']}, Tk crore",
                     f"=Budget!{get_column_letter(col)}{budget['asked']}", gate["total"], 0.001, "0.0000"))
    for label, cell, key in (("one-off total", f"{total}{budget['one_off']}", "one_off_total"),
                             ("running costs during the ramp", f"{total}{budget['ramp']}", "ramp_running"),
                             ("total asked", f"B{budget['total_asked']}", "ask")):
        rows.append((f"Budget: {label}, Tk crore", f"=Budget!{cell}", model["budget"][key], 0.001, "0.0000"))

    title(ws, "Checks: this workbook against the Python model")
    note(ws, 2, "The Python column is pasted from finance/out/model.json and does not recalculate. "
                "CHECK is expected after you change an input.", 6)
    first, last = 6, 5 + len(rows)
    put(ws, 3, 1, f'=IF(COUNTIF(F{first}:F{last},"CHECK")=0,'
                  '"All checks pass: the workbook gives the same results as the Python model.",'
                  '"Some results differ from the Python model. This is expected if you changed an input.")',
        bold=True)
    header(ws, 5, ["Result", "Workbook", "Python (pasted)", "Difference", "Allowed difference", "Status"], lines=2)
    for row, (label, formula, python, tolerance, fmt) in enumerate(rows, first):
        put(ws, row, 1, label)
        put(ws, row, 2, formula, "calc", fmt, align="right")
        put(ws, row, 3, python, "python", fmt, align="right")
        if tolerance is None:
            ok = f"B{row}=C{row}"
        else:
            put(ws, row, 4, f"=B{row}-C{row}", "calc", fmt)
            put(ws, row, 5, tolerance, fmt="0.####" if tolerance < 1 else "0")
            ok = f"ABS(D{row})<=E{row}"
        put(ws, row, 6, f'=IF({ok},"OK","CHECK")', "calc", align="center")
    status_colours(ws, f"F{first}:F{last}")
    page(ws, [84, 14, 16, 13, 12, 10], freeze="B6", repeat="5:5")


def read_me_sheet(ws, team, targets):
    """`targets` rows: label, board limit formula, workbook value, status formula, number format."""
    title(ws, "Cartly Order Trust Engine: financial model")
    name = team.get("team_name")
    members = ", ".join(m["name"] + (f" ({m['role']})" if m.get("role") else "") for m in team.get("members", []))
    note(ws, 2, f"Team {name}: {members}" if name else "[TEAM NAME]", 4, colour=INK if name else "A82B17")

    section(ws, 4, "What this is", 4)
    note(ws, 5, "Cartly's operating loss and delivered orders at month 12, for our plan and for stress cases.", 4,
         colour=INK)
    note(ws, 6, "Change a blue number on the Inputs sheet. The other sheets follow, except the figures pasted "
                "from the Python model.", 4, lines=2, colour=INK)
    note(ws, 7, "Tk crore unless stated. 1 crore is 10,000,000.", 4, colour=INK)
    note(ws, 8, "The cash fee is pricing, not AI. Without it the plan misses the loss target.", 4, bold=True,
         colour=INK)

    section(ws, 10, "The three board targets, and the loss without the fee", 4)
    header(ws, 11, ["Target", "Board limit", "This workbook", "Status"])
    for row, (label, limit, value, status, fmt) in enumerate(targets, 12):
        put(ws, row, 1, label)
        put(ws, row, 2, limit, "case", fmt)
        put(ws, row, 3, value, "calc", fmt, bold=True)
        put(ws, row, 4, status, "calc", align="center")
    status_colours(ws, f"D12:D{11 + len(targets)}")
    put(ws, 17, 1, "=Checks!A3", bold=True)

    section(ws, 19, "Colour key", 4)
    for row, (kind, text) in enumerate((("case", "Figure from the business case"), ("assumed", "Our assumption"),
                                        ("calc", "Worked out by a formula"),
                                        ("python", "Pasted from the Python model; it does not recalculate")), 20):
        put(ws, row, 1, text, kind, colour=INK)
    note(ws, 24, "Blue text is typed in and can be changed. Black text in a filled cell is a formula or a "
                 "pasted figure.", 4, lines=2, colour=INK)

    section(ws, 26, "Sheets", 4)
    for row, text in enumerate((
            "Inputs: every input once, then the inputs each case changes",
            "Cases: the model line by line, one column per case",
            "Bridge: from last year's loss to month 12",
            "Budget: the 12-month spend by gate and the yearly running costs",
            "Break points: how far an assumption can move before a target is missed",
            "Checks: this workbook against the Python model"), 27):
        note(ws, row, text, 4, colour=INK)
    page(ws, [66, 14, 16, 11], landscape=False)


def assemble(model: dict, team: dict) -> Workbook:
    if [case["id"] for case in model["cases"]] != [case_id for case_id, _, _ in CASES]:
        raise ValueError("model.json is out of date: run python3 -m finance.model")
    plan = asdict(Inputs())
    changes = [{k: v for k, v in asdict(inputs).items() if v != plan[k]} for _, _, inputs in CASES] + [WHAT_IF]
    if any(set(changed) - set(LEVERS) for changed in changes):
        raise ValueError("a case changes an input the scenario block does not show")
    case_titles = [case["label"] for case in model["cases"]] + [WHAT_IF_TITLE]
    labels = {x["id"]: x["label"] for x in model["inputs"]}
    labels["cod_fee_tk"] += " (pricing, not AI)"

    wb = Workbook()
    wb.active.title = "Read me"
    read_me = wb.active
    inputs, cases, bridge, budget, breaks, checks = (
        wb.create_sheet(name) for name in ("Inputs", "Cases", "Bridge", "Budget", "Break points", "Checks"))

    levers = inputs_sheet(wb, inputs, model, labels, case_titles, changes)
    lines = cases_sheet(cases, model, labels, case_titles, levers)

    def case_at(key, col):
        return f"=Cases!{get_column_letter(col)}{lines[key]}"

    def base_at(key, absolute=True):
        return f"Cases!$B${lines[key]}" if absolute else f"B{lines[key]}"

    def column_of_case(case_id, key):
        col = 2 + [case["id"] for case in model["cases"]].index(case_id)
        return f"{get_column_letter(col)}{lines[key]}"

    steps = bridge_sheet(bridge, model, base_at, column_of_case("no_fee", "loss"),
                         column_of_case("no_fee", "loss_met"))
    spend = budget_sheet(budget, model, base_at)
    break_points_sheet(breaks, model, labels, base_at)
    checks_sheet(checks, model, case_at, steps, spend)
    read_me_sheet(read_me, team, [
        ("Operating loss at month 12, Tk crore a year (at most)", "=target_loss",
         f"=Cases!{column_of_case('base', 'loss')}", f"=Cases!{column_of_case('base', 'loss_met')}", CRORE_FMT),
        ("Delivered orders a year at month 12 (at least)", "=target_delivered",
         f"=Cases!{column_of_case('base', 'delivered')}", f"=Cases!{column_of_case('base', 'volume_met')}", COUNT_FMT),
        ("Budget asked in the first 12 months, Tk crore (at most)", "=budget_ceiling",
         f"=Budget!B{spend['total_asked']}",
         f'=IF(Budget!B{spend["total_asked"]}<=budget_ceiling,"Met","Missed")', CRORE_FMT),
        ("Loss without the cash fee, Tk crore a year (at most)", "=target_loss",
         f"=Cases!{column_of_case('no_fee', 'loss')}", f"=Cases!{column_of_case('no_fee', 'loss_met')}", CRORE_FMT)])

    wb.properties.title = "Cartly Order Trust Engine: financial model"
    wb.properties.creator = team.get("team_name") or "Cartly case team"
    return wb


def recalculate(source: Path, folder: Path) -> Path:
    """LibreOffice opens the file, works out every formula and saves a copy that holds the values."""
    subprocess.run(["soffice", f"-env:UserInstallation={(folder / 'profile').as_uri()}", "--headless",
                    "--convert-to", "xlsx", "--outdir", str(folder / "done"), str(source)],
                   check=True, capture_output=True, timeout=180)
    done = folder / "done" / source.name
    if not done.exists():
        raise RuntimeError("LibreOffice did not write the recalculated workbook")
    return done


def build(out: Path = OUT) -> Path:
    model = json.loads(MODEL_JSON.read_text(encoding="utf-8"))
    team = json.loads(TEAM_JSON.read_text(encoding="utf-8"))
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        draft = folder / out.name
        assemble(model, team).save(draft)
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(recalculate(draft, folder), out)
    return out


if __name__ == "__main__":
    print(build())
