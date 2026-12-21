"""Regression checks for editing without losing values or changing the v1 file format."""
import csv
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from foundation_calc.calculators import calculate
from foundation_calc.editor import History, filename, project_form, put_value, read_form
from foundation_calc.models import Column, default_project, ValidationError
from foundation_calc.storage import export_csv, load_project


class EditorTests(unittest.TestCase):
    def test_v1_examples_have_identical_results_after_editable_roundtrip(self):
        examples = Path(__file__).resolve().parents[1] / "examples"
        for name in ("spread-footing", "spread-footing-with-column"):
            project = load_project(examples / (name + ".json"))
            data = project_form(project)
            self.assertEqual(data["rebar_groups"][0]["step_index"], "1")
            self.assertEqual(read_form(data), project)
            self.assertEqual(calculate(read_form(data)), calculate(project))

    def test_follow_top_uses_all_steps_bedding_and_depth(self):
        data = project_form(default_project())
        data["column"]["enabled"] = True
        data["steps"][0]["height_m"] = "０．３"
        data["bedding_height_m"] = ".12"
        data["excavation_depth_m"] = "2"
        project = read_form(data)
        self.assertEqual(project.column.bottom_depth_m, .93)
        self.assertEqual(calculate(project).geometry["column_overlap_m3"], 0)
        self.assertNotIn("follow_top", project.to_dict())

    def test_an_opened_manual_depth_is_retained(self):
        project = default_project()
        project.column = Column(enabled=True, bottom_depth_m=1.2)
        data = project_form(project)
        self.assertFalse(data["follow_top"])
        data["excavation_depth_m"] = "1.9"
        self.assertEqual(read_form(data).column.bottom_depth_m, 1.2)

    def test_parse_errors_and_geometric_errors_locate_exact_input(self):
        for path, invalid in (("name", "  "), ("count", "3.5"), ("count", "-1"), ("slope_ratio", "nan"),
                              ("steps.1.width_m", "3.2"), ("steps.0.height_m", ""),
                              ("rebar_groups.0.spacing_mm", "2"), ("rebar_groups.1.radius_mm", "0"),
                              ("other_buried_volume_m3", "999"), ("benchmarks.c30_m3", "-1"),
                              ("benchmarks.rebar_kg", "1e-310"), ("excavation_depth_m", ".9"),
                              ("column.length_m", "2.1"), ("column.longitudinal_count", "2")):
            with self.subTest(path=path, value=invalid):
                data = project_form(default_project())
                data["column"].update(enabled=True, rebar_enabled=True)
                put_value(data, path, invalid)
                with self.assertRaises(ValidationError) as raised:
                    calculate(read_form(data))
                self.assertEqual(raised.exception.field, path)

    def test_inactive_column_draft_does_not_block_footing(self):
        data = project_form(default_project())
        data["column"]["tie_radius_mm"] = ""
        data["column"]["rebar_enabled"] = True
        self.assertEqual(calculate(read_form(data)).totals, calculate(default_project()).totals)
        data["column"]["enabled"] = True
        with self.assertRaises(ValidationError):
            read_form(data)
        self.assertEqual(data["column"]["tie_radius_mm"], "")

    def test_coalesced_typing_undo_redo_and_new_branch(self):
        history = History(default_project())
        with patch("foundation_calc.editor.monotonic", side_effect=[1, 1.1, 1.2]):
            for value in ("", "2", "25"):
                history.set("count", value)
        self.assertEqual(len(history.undo_stack), 1)
        self.assertTrue(history.move())
        self.assertFalse(history.dirty)
        self.assertTrue(history.move(redo=True))
        self.assertEqual(history.data["count"], "25")
        history.mark_saved()
        history.set("count", "")
        history.finish_typing()
        history.set("count", "3")
        history.move()
        self.assertEqual(history.data["count"], "")
        history.set("count", "25")
        self.assertFalse(history.dirty)
        self.assertFalse(history.move(redo=True))

    def test_safe_suggested_filenames(self):
        self.assertEqual(filename("A区/一号: 基础?. "), "A区_一号_ 基础_")
        self.assertEqual(filename("con"), "_con")
        self.assertEqual(filename("..."), "扩展基础")

    def test_report_summary_is_first_with_single_and_total_step_quantities(self):
        project = default_project()
        project.count = 3
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / "汇总.csv"
            export_csv(file, project)
            with file.open(encoding="utf-8-sig", newline="") as handle:
                rows = list(csv.reader(handle))
        self.assertIn(["同型基础数量 (座)", "3"], rows[:5])
        self.assertLess(rows.index(["工程量汇总"]), rows.index(["项目输入（用于复算）"]))
        steps = [r for r in rows if r and r[0].startswith("第 ") and r[0].endswith(" 级")]
        self.assertEqual(len(steps), 3)
        self.assertAlmostEqual(sum(float(row[5]) for row in steps), calculate(project).totals["c30_m3"])


if __name__ == "__main__":
    unittest.main()
