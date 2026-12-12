"""Rebuild the downloadable broker workbook with Python and XlsxWriter."""
from datetime import datetime
from pathlib import Path

import xlsxwriter


destination = Path(__file__).resolve().parents[2] / "public" / "electric-referral-review.xlsx"
book = xlsxwriter.Workbook(destination)
book.set_properties({"title": "Commercial electricity referral review", "created": datetime(2026, 12, 11)})
sheet = book.add_worksheet("Decision")
sheet.hide_gridlines(2)
sheet.set_column("A:A", 36)
sheet.set_column("B:B", 23)
sheet.set_column("C:C", 24)
sheet.set_column("D:D", 25)

def style(**properties):
    return book.add_format({"font_name": "Calibri", "font_size": 11, "valign": "vcenter", **properties})

heading = style(bold=True, font_size=18, font_color="white", bg_color="#23473D")
bar = style(bold=True, text_wrap=True, font_color="white", bg_color="#315E52")
label = style(bold=True, text_wrap=True, font_color="#243C35")
prose = style(text_wrap=True, font_color="#334940")
entry = style(text_wrap=True, bg_color="#FFF3D5", border=1, border_color="#A7AAA4")
date_entry = style(bg_color="#FFF3D5", border=1, border_color="#A7AAA4", num_format="yyyy-mm-dd")
number = style(bold=True, bg_color="#EAF2EE", num_format="0")
decision = style(bold=True, text_wrap=True, font_color="#143B31", bg_color="#DDEEE5")

def line(row, message, fmt=prose, height=28):
    sheet.merge_range(f"A{row}:D{row}", message, fmt)
    sheet.set_row(row - 1, height)

def wide_entry(row, prompt):
    sheet.write(f"A{row}", prompt, label)
    sheet.merge_range(f"B{row}:D{row}", "", entry)
    sheet.set_row(row - 1, 30)

def output_line(row, formula, initial):
    sheet.merge_range(f"A{row}:D{row}", "", decision)
    sheet.write_formula(f"A{row}", formula, decision, initial)
    sheet.set_row(row - 1, 30)

def check_dates(cell):
    return f"AND(ISNUMBER({cell}),{cell}=INT({cell}),{cell}>=DATE(1900,3,1),{cell}<=TODAY())"

line(1, "Which referral source produced more eligible inquiries?", heading, 35)
line(2, "Ohio Edison  /  Commercial electricity  /  One inquiry period", label, 21)
line(3, "Fill the shaded cells in Excel or LibreOffice using permitted aggregate counts. Keep names, addresses and account details out. Save a local copy before editing.", prose, 34)
sheet.write("A5", "First inquiry date", label)
sheet.write_blank("B5", None, date_entry)
sheet.write("C5", "Last inquiry date", label)
sheet.write_blank("D5", None, date_entry)
wide_entry(6, "Eligibility rule and dated record")
wide_entry(7, "Evidence used to identify each source")
sheet.write("A8", "Evidence reviewed on", label)
sheet.write_blank("B8", None, date_entry)
sheet.write("C8", "Unique inquiries reviewed", label)
sheet.write_blank("D8", None, entry)
sheet.write("A9", "Permission to use totals confirmed?", label)
sheet.write_blank("B9", None, entry)
sheet.data_validation("B9", {"validate": "list", "source": ["Yes", "No"]})
sheet.merge_range("C9:D9", "Keep records with unclear permission out of the total and the table.", prose)
sheet.set_row(8, 32)
line(10, "Count each inquiry once across both sources. Use the same period, territory and rule. Exclude known unrelated sources. If a shared phone number is the only evidence, use Unknown source. Treat uncertain fuel or eligibility as Unresolved.", prose, 44)
sheet.write("A11", "Classifications checked against evidence?", label)
sheet.write_blank("B11", None, entry)
sheet.data_validation("B11", {"validate": "list", "source": ["Yes", "No"]})
sheet.merge_range("C11:D11", "Confirm each assigned source has evidence and each resolved eligibility count follows the dated rule.", prose)
sheet.set_row(10, 39)

sheet.write_row("A12", ["Source alias", "Confirmed eligible", "Ruled out", "Unresolved"], bar)
for row in (13, 14, 15):
    if row == 15:
        sheet.write("A15", "Unknown source", label)
    else:
        sheet.write_blank(f"A{row}", None, entry)
    for column in "BCD":
        sheet.write_blank(f"{column}{row}", None, entry)
    sheet.set_row(row - 1, 26)

for target in ("D8", "B13:D15"):
    sheet.data_validation(target, {"validate": "integer", "criteria": "between", "minimum": 0,
                                   "maximum": 999999999, "error_message": "Enter a whole count from 0 to 999999999."})
line(16, "Enter a verified zero as 0. Leave unavailable counts blank. The nine counts must add up to the independent total for these two potential sources, including the unknown-source row.", prose, 32)

def missing_reference(cell):
    unknown = ("unknown", "none", "n/a", "not available", "unverified", "tbd", "?")
    placeholders = ",".join(f'TRIM({cell})="{value}"' for value in unknown)
    return f'OR(NOT(ISTEXT({cell})),LEN(TRIM({cell}))=0,{placeholders})'

# Each check is also enforced in formulas because pasting can bypass input validation.
checks = [
    ('B9<>"Yes"', "Confirm permission to use the aggregates."),
    (f"NOT(AND({check_dates('B5')},{check_dates('D5')},{check_dates('B8')},B5<=D5,D5<=B8))",
     "Check both inquiry dates and the review date. Use a closed period."),
    (f'OR({missing_reference("B6")},{missing_reference("B7")})',
     "Record the dated eligibility rule and how each source was identified."),
    ('B11<>"Yes"', "Check the classifications. Move unsupported counts to Unresolved or Unknown source before confirming."),
    ('OR(NOT(ISTEXT(A13)),NOT(ISTEXT(A14)),LEN(TRIM(A13))=0,LEN(TRIM(A14))=0,TRIM(A13)=TRIM(A14),TRIM(A13)="Unknown source",TRIM(A14)="Unknown source")',
     "Enter two distinct source aliases. Keep the unknown-source bucket separate."),
    ('OR(COUNT(B13:D15)<>9,NOT(ISNUMBER(D8)))', "Enter all nine counts and the independent total, including verified zeros."),
    ('OR(MIN(B13:D15,D8)<0,MAX(B13:D15,D8)>999999999,SUMPRODUCT(--(MOD(B13:D15,1)<>0))>0,MOD(D8,1)<>0)',
     "Correct the counts. Each must be a nonnegative whole number within the stated limit."),
    ('SUM(B13:D15)<>D8', "Reconcile the nine counts to the independent total."),
]
status = '"Counts reconcile"'
for condition, message in reversed(checks):
    status = f'IF({condition},"{message}",{status})'
output_line(18, f'=IFERROR({status},"Check input types and dates.")', checks[0][1])

line(19, "Possible eligible inquiry counts by source", bar, 22)
sheet.write_row("A20", ["Source", "At least", "At most", "Attributed inquiries"], label)
ready = '$A$18="Counts reconcile"'
for source, row in ((13, 21), (14, 22)):
    for col, expression in (("A", f"A{source}"), ("B", f"B{source}"),
                            ("C", f"B{source}+D{source}+$B$15+$D$15"), ("D", f"SUM(B{source}:D{source})")):
        sheet.write_formula(f"{col}{row}", f'=IF({ready},{expression},"")', label if col == "A" else number, "")

outcome = ('IF(D8=0,"No inquiries in scope.",IF(MAX(C21:C22)=0,"No eligible or potentially eligible inquiries.",'
           'IF(B21>C22,A21&" leads even if all unresolved records favor the other source.",'
           'IF(B22>C21,A22&" leads even if all unresolved records favor the other source.",'
           'IF(AND(B21=C21,B22=C22,B21=B22),"Equal eligible counts.",'
           '"No secure lead. The missing evidence permits a tie or a different leader.")))))')
output_line(24, f'=IF({ready},{outcome},"Decision pending. Resolve the check above.")',
            "Decision pending. Resolve the check above.")
line(25, "Each upper bound assigns all potentially eligible, unattributed inquiries to that source. The two upper bounds can count the same inquiries. Compare each source’s minimum with the other’s maximum.", prose, 37)
line(26, "If the ranges overlap, resolve the source or eligibility of an uncertain group and recalculate. This measures eligible inquiry volume. Revenue, completion rate and the effect of moving budget require separate evidence.", prose, 37)
tie_check = ('IF(B21=B22,"Both sources have the same confirmed eligible count.",'
             'IF(B21<B22,A21,A22)&" would need "&ABS(B21-B22)&" more eligible inquiries to tie if the leader gains none. Up to "&'
             'IF(B21<B22,C21-B21,C22-B22)&" are available in the unresolved counts for that source.")')
output_line(27, f'=IF({ready},{tie_check},"")', "")
wide_entry(28, "Memo revision / correction or next action")
line(29, "Save a dated copy to preserve the decision. To correct it, reopen that copy, revise the inputs and save a new revision. Print or export this sheet for review. A fresh download restores the blank template.", prose, 34)
sheet.freeze_panes(3, 0)
sheet.set_landscape()
sheet.set_paper(1)
sheet.fit_to_pages(1, 1)
sheet.print_area("A1:D29")
sheet.set_margins(0.32, 0.32, 0.32, 0.32)
book.close()
