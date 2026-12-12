"""Recalculate the shipped XLSX in LibreOffice. Run with openpyxl and an optional downloaded workbook path."""
from datetime import date
from pathlib import Path
from shutil import which
from subprocess import run
from sys import argv
from tempfile import TemporaryDirectory

from openpyxl import load_workbook


workbook = Path(argv[1]) if len(argv) > 1 else Path(__file__).resolve().parents[2] / "public/electric-referral-review.xlsx"
default = {"B5": date(2026, 10, 1), "D5": date(2026, 10, 31), "B8": date(2026, 11, 15),
           "B6": "QA only: fictional commercial electricity rule v1, October 1.",
           "B7": "QA only: two explicit source labels. Shared-number calls are unknown.",
           "B9": "Yes", "B11": "Yes", "A13": "Example A", "A14": "Example B",
           "B13": 8, "C13": 1, "D13": 1, "B14": 5, "C14": 2, "D14": 2,
           "B15": 1, "C15": 1, "D15": 2, "D8": 23}
# (case, changed inputs, expected status prefix, decision prefix, ranges if valid)
cases = [
    ("overlap", {}, "Counts reconcile", "No secure lead", [8, 12, 5, 10]),
    ("resolved", {"B13": 10, "D13": 0, "B15": 0, "C15": 3, "D15": 0}, "Counts reconcile", "Example A leads", [10, 10, 5, 7]),
    ("second-source-leads", {"B13": 5, "B14": 11, "D8": 26}, "Counts reconcile", "Example B leads", [5, 9, 11, 16]),
    ("can-only-tie", {"D15": 0, "C15": 3}, "Counts reconcile", "No secure lead", [8, 10, 5, 8]),
    ("exact-tie", {"B14": 8, "D13": 0, "D14": 0, "B15": 0, "D15": 0, "D8": 20}, "Counts reconcile", "Equal eligible counts", [8, 8, 8, 8]),
    ("all-zero", {k: 0 for k in ("B13","C13","D13","B14","C14","D14","B15","C15","D15","D8")},
     "Counts reconcile", "No inquiries in scope", [0, 0, 0, 0]),
    ("all-ineligible", {"B13": 0,"D13": 0,"B14": 0,"D14": 0,"B15": 0,"D15": 0,"D8": 4},
     "Counts reconcile", "No eligible or potentially eligible", [0, 0, 0, 0]),
    ("unknown-source-only", {k: 0 for k in ("B13","C13","D13","B14","C14","D14")} | {"D8": 4},
     "Counts reconcile", "No secure lead", [0, 3, 0, 3]),
    ("no-permission", {"B9": "No"}, "Confirm permission", "Decision pending", None),
    ("missing-count", {"B15": None}, "Enter all nine", "Decision pending", None),
    ("unknown-total", {"D8": None}, "Enter all nine", "Decision pending", None),
    ("mismatch", {"D8": 24}, "Reconcile the nine", "Decision pending", None),
    ("fraction", {"D13": 0.5, "D8": 22.5}, "Correct the counts", "Decision pending", None),
    ("negative", {"C14": -1, "D8": 20}, "Correct the counts", "Decision pending", None),
    ("duplicate", {"A14": " EXAMPLE a "}, "Enter two distinct", "Decision pending", None),
    ("missing-evidence", {"B6": None}, "Record the dated", "Decision pending", None),
    ("unknown-rule", {"B6": " Unknown "}, "Record the dated", "Decision pending", None),
    ("unknown-source-evidence", {"B7": "unVERIFIED"}, "Record the dated", "Decision pending", None),
    ("classification-unchecked", {"B11": None}, "Check the classifications", "Decision pending", None),
    ("classification-declined", {"B11": "No"}, "Check the classifications", "Decision pending", None),
    ("review-too-early", {"B8": date(2026, 10, 30)}, "Check both inquiry dates", "Decision pending", None),
    ("text-count", {"D15": "unknown"}, "Enter all nine", "Decision pending", None),
]
engine = which("soffice") or which("libreoffice")
if engine is None:
    raise RuntimeError("LibreOffice is needed to recalculate Excel formulas.")

with TemporaryDirectory() as temp:
    root = Path(temp)
    results = root / "recalculated"
    results.mkdir()
    wb = load_workbook(workbook)
    template = wb["Decision"]
    for name, changes, _, _, _ in cases:
        ws = wb.copy_worksheet(template)
        ws.title = name
        for cell, value in (default | changes).items():
            ws[cell].value = value
    source = root / "cases.xlsx"
    wb.save(source)
    run([engine, f"-env:UserInstallation={(root / 'profile').as_uri()}", "--headless",
         "--convert-to", "xlsx", "--outdir", str(results), str(source)], check=True, capture_output=True, timeout=120)
    recalculated = load_workbook(results / source.name, data_only=True)
    assert recalculated["Decision"]["A24"].value.startswith("Decision pending")
    for name, _, status, outcome, bounds in cases:
        sheet = recalculated[name]
        assert str(sheet["A18"].value).startswith(status), (name, sheet["A18"].value)
        assert str(sheet["A24"].value).startswith(outcome), (name, sheet["A24"].value)
        values = [sheet[c].value for c in ("B21", "C21", "B22", "C22")]
        if bounds is None:
            assert all(value in (None, "") for value in values), (name, values)
        else:
            assert values == bounds, (name, values)
        if name == "overlap":
            assert "3 more eligible" in sheet["A27"].value and "Up to 5" in sheet["A27"].value
print(f"{len(cases)} recalculated qualification and recovery cases passed.")
