"""Integration tests for the desktop workspace, with dialogs and clipboard isolated."""
import csv
from pathlib import Path
import sys
import tempfile
import tkinter as tk
import unittest
from unittest.mock import patch

from foundation_calc.models import default_project
from foundation_calc.storage import load_project
from foundation_calc.ui import Application


class WorkspaceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            cls.app = Application()
        except tk.TclError as exc:
            if sys.platform != "win32" and "display" in str(exc).lower():
                raise unittest.SkipTest("Tk display unavailable") from exc
            raise
        cls.app.withdraw()
        cls.addClassCleanup(cls.app.destroy)

    def setUp(self):
        self.callbacks = []
        self.app.report_callback_exception = lambda kind, exc, tb: self.callbacks.append(exc)
        self.app._load(default_project())
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "基础.json"

    def tearDown(self):
        self.app.update_idletasks()
        self.assertEqual(self.callbacks, [])

    def edit(self, path, value):
        self.app.forms.variables[path].set(value)
        self.app.update_idletasks()

    def save_new(self):
        with patch("foundation_calc.ui.filedialog.asksaveasfilename", return_value=str(self.path)):
            self.assertTrue(self.app.save())

    def test_invalid_edit_clears_all_results_and_prevents_save_export(self):
        a = self.app
        self.save_new()
        original = self.path.read_bytes()
        self.edit("rebar_groups.1.radius_mm", "")
        self.assertIsNone(a._result)
        self.assertIsNone(a.preview.result)
        self.assertEqual(a.summary.cells["c30_m3"][1].cget("text"), "—")
        self.assertFalse(a.details.steel.get_children())
        self.assertTrue(a.forms.fields["rebar_groups.1.radius_mm"].instate(["invalid"]))
        self.assertFalse(a.save())
        self.assertFalse(a.export())
        self.assertEqual(a.notebook.select(), str(a.input_pages[2]))
        self.assertEqual(self.path.read_bytes(), original)
        a.undo()
        self.assertFalse(a.history.dirty)
        self.assertAlmostEqual(a._result.totals["rebar_kg"], 108.88151925)
        a.redo()
        self.assertIsNone(a._result)

    def test_direct_bar_edit_is_used_even_before_pending_refresh(self):
        a = self.app
        self.save_new()
        a.forms.variables["rebar_groups.0.radius_mm"].set("８")
        self.assertTrue(a.save())
        self.assertEqual(load_project(self.path).rebar_groups[0].radius_mm, 8)
        self.assertEqual(a._result.bars[0]["diameter_mm"], 16)
        self.assertFalse(a.history.dirty)

    def test_undo_bar_removal_and_block_orphan_step(self):
        a = self.app
        a.forms.add_group(0)
        self.edit("rebar_groups.2.step_index", "3")
        a.forms.levels.set("2")
        a.forms._resize_steps()
        self.assertEqual(len(a.history.data["steps"]), 3)
        self.assertEqual(a.forms.levels.get(), "3")
        a.forms.remove_group(2)
        self.assertEqual(len(a._result.bars), 2)
        a.forms.levels.set("2")
        a.forms._resize_steps()
        self.assertEqual(len(a.history.data["steps"]), 2)
        a.undo()
        a.undo()
        self.assertEqual(a._result.bars[2]["step_index"], 2)
        self.assertEqual(len(a.history.data["steps"]), 3)

    def test_column_follow_then_fixed_depth_with_overlap(self):
        a = self.app
        self.edit("column.enabled", True)
        self.edit("column.rebar_enabled", True)
        self.edit("excavation_depth_m", "2")
        self.assertEqual(a._project.column.bottom_depth_m, .85)
        self.assertEqual(len(a._result.bars), 4)
        self.edit("follow_top", False)
        self.edit("excavation_depth_m", "1.8")
        self.assertEqual(a._project.column.bottom_depth_m, .85)
        self.assertAlmostEqual(a._result.geometry["column_overlap_m3"], .072)
        self.save_new()
        self.assertEqual(load_project(self.path).column, a._project.column)

    def test_snapshot_preserves_precision_and_can_be_cleared_then_undone(self):
        a = self.app
        a.capture_benchmark()
        exact = a._result.totals["rebar_kg"]
        self.assertTrue(all(row["delta"] == 0 for row in a._result.benchmarks))
        path = "benchmarks.rebar_kg"
        a.forms._show_reference(path, True)
        self.assertEqual(float(a.forms.variables[path].get()), exact)
        a.forms._show_reference(path)
        self.edit("count", "２")
        self.assertEqual(a._project.benchmarks["rebar_kg"], exact)
        self.assertTrue(all(row["delta_percent"] == 100 for row in a._result.benchmarks))
        a.set_benchmark({})
        self.assertFalse(a._result.benchmarks)
        a.undo()
        self.assertEqual(len(a._result.benchmarks), 5)
        self.save_new()
        self.assertEqual(load_project(self.path).benchmarks["rebar_kg"], exact)

    def test_cancelled_save_on_new_and_malformed_open_keep_draft(self):
        a = self.app
        self.edit("name", "未保存的图纸")
        with patch("foundation_calc.ui.messagebox.askyesnocancel", return_value=True), \
                patch("foundation_calc.ui.filedialog.asksaveasfilename", return_value=""):
            a.new()
        self.assertTrue(a.history.dirty)
        self.path.write_text("{}", encoding="utf-8")
        with patch("foundation_calc.ui.messagebox.askyesnocancel", return_value=False), \
                patch("foundation_calc.ui.filedialog.askopenfilename", return_value=str(self.path)), \
                patch("foundation_calc.ui.messagebox.showerror") as error:
            a.open_project()
        error.assert_called_once()
        self.assertEqual(a._project.name, "未保存的图纸")
        self.assertTrue(a.history.dirty)

    def test_external_change_prompts_and_preserves_both_versions(self):
        a = self.app
        self.save_new()
        self.edit("count", "5")
        self.path.write_text("external version", encoding="utf-8")
        copy = self.path.with_name("副本.json")
        with patch("foundation_calc.ui.messagebox.askyesno", return_value=True), \
                patch("foundation_calc.ui.filedialog.asksaveasfilename", return_value=str(copy)):
            self.assertTrue(a.save())
        self.assertEqual(self.path.read_text(encoding="utf-8"), "external version")
        self.assertEqual(load_project(copy).count, 5)
        self.assertEqual(a._path, copy)

    def test_report_and_copy_use_current_count_and_leave_draft_unsaved(self):
        a = self.app
        self.edit("count", "3")
        with patch.object(a, "clipboard_clear"), patch.object(a, "clipboard_append") as clip:
            a.copy_totals()
        table = clip.call_args.args[0].splitlines()
        self.assertEqual(len(table), 7)
        self.assertAlmostEqual(float(table[3].split("\t")[3]), 3 * 6.588)
        report = self.path.with_suffix(".csv")
        with patch("foundation_calc.ui.filedialog.asksaveasfilename", return_value=str(report)):
            self.assertTrue(a.export())
        with report.open(encoding="utf-8-sig", newline="") as f:
            self.assertIn(["同型基础数量 (座)", "3"], list(csv.reader(f)))
        self.assertTrue(a.history.dirty)

    def test_disabled_invalid_input_is_restored_when_reenabled(self):
        self.edit("column.enabled", True)
        self.edit("column.height_m", "unfinished")
        self.assertIsNone(self.app._result)
        self.edit("column.enabled", False)
        self.assertIsNotNone(self.app._result)
        self.edit("column.enabled", True)
        self.assertEqual(self.app._error_field, "column.height_m")

    def test_each_rebuild_releases_old_input_traces(self):
        old = self.app.forms.variables["count"]
        self.app.forms.add_group()
        self.assertFalse(old.trace_info())
        old.set("99")
        self.assertEqual(self.app.history.data["count"], "1")

    def test_type_directory_switches_drafts_and_never_estimates_reserved_types(self):
        forms = self.app.forms
        forms.catalog_btn.invoke()
        self.assertEqual(forms.catalog_items.winfo_manager(), "pack")
        buttons = [b for b in forms.catalog_items.winfo_children() if b.winfo_class() == "TRadiobutton"]
        self.assertEqual(len(buttons), 10)
        for button in buttons[1:]:
            button.invoke()
            self.app.check()
            self.assertIsNone(self.app._result)
            self.assertIn(button.cget("text").split("（")[0], forms.reserved_label.cget("text"))
        buttons[0].invoke()
        self.app.check()
        self.assertAlmostEqual(self.app._result.totals["c30_m3"], 6.588)
        forms.catalog_btn.invoke()
        self.assertEqual(forms.catalog_items.winfo_manager(), "")

    def test_reserved_type_hides_results_without_dropping_the_draft(self):
        self.edit("count", "4")
        self.edit("foundation_type", "筏板基础（预留）")
        self.assertIsNone(self.app._result)
        self.assertFalse(self.app.save())
        self.assertEqual(self.app.notebook.tab(1, "state"), "disabled")
        self.app.undo()
        self.assertEqual(self.app._result.count, 4)
        self.assertEqual(self.app.notebook.tab(1, "state"), "normal")

    def test_plan_renders_non_square_steps_and_column(self):
        from unittest.mock import Mock
        from foundation_calc.drawing import draw_section
        self.edit("column.enabled", True)
        self.edit("steps.0.width_m", "4")
        canvas = Mock()
        canvas.winfo_width.return_value = 600
        canvas.winfo_height.return_value = 400
        draw_section(canvas, self.app._project, self.app._result, "plan")
        self.assertEqual(canvas.create_rectangle.call_count, 7)
        left, top, right, bottom = canvas.create_rectangle.call_args_list[3].args
        self.assertAlmostEqual((right-left)/(bottom-top), .75)


if __name__ == "__main__":
    unittest.main()
