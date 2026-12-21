from __future__ import annotations

import csv
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from foundation_calc import distribution
from foundation_calc.calculators import calculate
from foundation_calc.models import Column, default_project, ValidationError
from foundation_calc.storage import _atomic_write, export_csv, load_project, save_project


class ProjectStorageTests(unittest.TestCase):
    def test_roundtrip_preserves_engine_inputs_and_results(self):
        project = default_project()
        project.name = "独立基础 / 测试"
        project.count = 7
        project.benchmarks = {"excavation_m3": 0, "rebar_kg": 200}
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "子目录" / "基础.json"
            save_project(path, project)
            restored = load_project(path)
            self.assertEqual(restored.to_dict(), project.to_dict())
            self.assertEqual(calculate(restored).totals, calculate(project).totals)
            self.assertIn("独立基础", path.read_text(encoding="utf-8"))

    def test_invalid_save_does_not_replace_existing_document(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "project.json"
            path.write_text("old document", encoding="utf-8")
            project = default_project()
            project.count = 0
            with self.assertRaises(ValidationError):
                save_project(path, project)
            self.assertEqual(path.read_text(encoding="utf-8"), "old document")

    def test_atomic_writer_failure_preserves_original_and_removes_temp(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "project.json"
            path.write_text("original", encoding="utf-8")

            def broken_writer(handle):
                handle.write("incomplete")
                raise OSError("simulated disk failure")

            with self.assertRaises(OSError):
                _atomic_write(path, broken_writer)
            self.assertEqual(path.read_text(encoding="utf-8"), "original")
            self.assertEqual(list(Path(folder).iterdir()), [path])

    def test_load_rejects_unknown_fields_and_malformed_json(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "project.json"
            data = default_project().to_dict()
            data["unrecognized"] = 5
            path.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaises(ValidationError):
                load_project(path)
            path.write_text("{", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "JSON"):
                load_project(path)

    def test_csv_escapes_user_formulas_and_recalculates_changed_inputs(self):
        project = default_project()
        original = calculate(project)
        project.name = " =SUM(1,2)"
        project.rebar_groups[0].name = "\t=HYPERLINK(\"bad\")"
        project.rebar_groups[0].grade = "+HRB400"
        project.count = 3
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "report.csv"
            export_csv(path, project, original)
            self.assertTrue(path.read_bytes().startswith(b"\xef\xbb\xbf"))
            with path.open(encoding="utf-8-sig", newline="") as handle:
                rows = list(csv.reader(handle))
            self.assertIn(["name", "' =SUM(1,2)"], rows)
            self.assertIn(["rebar_groups[0].name", "'\t=HYPERLINK(\"bad\")"], rows)
            self.assertIn(["rebar_groups[0].grade", "'+HRB400"], rows)
            c30 = next(row for row in rows if row and row[0] == "C30 混凝土合计 (m³)")
            self.assertAlmostEqual(float(c30[2]), original.totals["c30_m3"] * 3)
            self.assertTrue(any("每层根数" in row for row in rows))
            self.assertTrue(any("钢筋体积 (m³)" in row for row in rows))

    def test_column_roundtrip_and_report_keep_full_and_buried_scopes_distinct(self):
        project = default_project()
        project.count = 2
        project.column = Column(
            enabled=True, length_m=0.6, width_m=0.6, height_m=3.0,
            bottom_depth_m=1.2, rebar_enabled=True,
        )
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "column.json"
            report = Path(folder) / "column.csv"
            save_project(path, project)
            restored = load_project(path)
            self.assertEqual(restored.column, project.column)
            export_csv(report, restored)
            with report.open(encoding="utf-8-sig", newline="") as handle:
                rows = list(csv.reader(handle))
            self.assertIn(["column.bottom_depth_m", "1.2"], rows)
            column_total = next(row for row in rows if row and row[0] == "C30 立柱净增量 (m³)")
            # The 0.55 m embedded length is already counted in footing concrete.
            self.assertAlmostEqual(float(column_total[1]), 0.6 * 0.6 * (3.0 - 0.55))
            self.assertAlmostEqual(float(column_total[2]), float(column_total[1]) * 2)
            buried = next(row for row in rows if row and row[0] == "地下立柱净占位 (m³)")
            self.assertAlmostEqual(float(buried[1]), 0.6 * 0.6 * (1.2 - 0.55))
            self.assertTrue(any(row and row[0] == "柱纵筋" and "立柱" in row for row in rows))
            self.assertTrue(any(row and row[0] == "柱箍筋" and "立柱" in row for row in rows))
            self.assertFalse(any(row and row[0] in ("柱纵筋", "柱箍筋") and "-1" in row for row in rows))


class ReleaseUpdateTests(unittest.TestCase):
    def test_semver_numeric_and_prerelease_order(self):
        key = distribution._version_key
        self.assertGreater(key("1.10.0"), key("1.9.9"))
        self.assertGreater(key("1.0.0"), key("1.0.0-rc.10"))
        self.assertGreater(key("1.0.0-rc.10"), key("1.0.0-rc.2"))
        self.assertGreater(key("1.0.0-beta"), key("1.0.0-alpha"))
        self.assertEqual(key("v1.0.0+build.55"), key("1.0.0"))
        with self.assertRaises(ValueError):
            key("banana")

    def test_update_result_uses_trusted_repo_not_remote_url(self):
        release = {"tag_name": "v1.10.0", "html_url": "https://bad.example/execute"}
        with patch.object(distribution, "urlopen", return_value=io.BytesIO(json.dumps(release).encode())):
            result = distribution.check_for_updates()
        self.assertTrue(result.update_available)
        self.assertEqual(result.current, distribution.__version__)
        self.assertEqual(result.latest, "1.10.0")
        self.assertEqual(result.url, distribution.RELEASES_URL + "/tag/v1.10.0")

    def test_no_update_and_offline_errors(self):
        with patch.object(distribution, "urlopen", return_value=io.BytesIO(b'{"tag_name":"v1.0.0"}')):
            self.assertFalse(distribution.check_for_updates().update_available)
        with patch.object(distribution, "urlopen", side_effect=URLError("offline")):
            with self.assertRaisesRegex(RuntimeError, "无法连接 GitHub"):
                distribution.check_for_updates()
        not_found = HTTPError("https://api.github.com", 404, "Not found", {}, None)
        with patch.object(distribution, "urlopen", side_effect=not_found):
            with self.assertRaisesRegex(RuntimeError, "尚无正式发行版"):
                distribution.check_for_updates()


class WindowsInstallTests(unittest.TestCase):
    def test_frozen_install_copies_executable_and_creates_shortcuts(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            exe = root / "source.exe"
            exe.write_bytes(b"test binary")
            with patch.object(distribution.sys, "platform", "win32"), \
                    patch.object(distribution.sys, "frozen", True, create=True), \
                    patch.object(distribution.sys, "executable", str(exe)), \
                    patch.dict(distribution.os.environ, {"LOCALAPPDATA": str(root / "local")}), \
                    patch.object(distribution, "_create_shortcuts") as shortcuts:
                installed = distribution.install_app()
            self.assertEqual(installed.name, "CivilQuantityCalculator.exe")
            self.assertEqual(installed.read_bytes(), b"test binary")
            shortcuts.assert_called_once_with(installed, "", installed.parent)

    def test_source_install_copies_runtime_but_no_project_files(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            source = root / "source"
            package = source / "foundation_calc"
            package.mkdir(parents=True)
            (package / "__init__.py").write_text("", encoding="utf-8")
            (package / "__pycache__").mkdir()
            (package / "__pycache__" / "module.pyc").write_bytes(b"cache")
            (source / "run.py").write_text("pass", encoding="utf-8")
            (source / "private-project.json").write_text("private", encoding="utf-8")
            python = root / "python.exe"
            pythonw = root / "pythonw.exe"
            python.write_bytes(b"python")
            pythonw.write_bytes(b"pythonw")
            with patch.object(distribution.sys, "platform", "win32"), \
                    patch.object(distribution.sys, "frozen", False, create=True), \
                    patch.object(distribution.sys, "executable", str(python)), \
                    patch.object(distribution, "__file__", str(package / "distribution.py")), \
                    patch.dict(distribution.os.environ, {"LOCALAPPDATA": str(root / "local")}), \
                    patch.object(distribution, "_create_shortcuts") as shortcuts:
                installed = distribution.install_app()
            self.assertEqual(installed.read_text(encoding="utf-8"), "pass")
            self.assertFalse((installed.parent / "private-project.json").exists())
            self.assertFalse((installed.parent / "foundation_calc" / "__pycache__").exists())
            shortcuts.assert_called_once_with(pythonw, f'"{installed}"', installed.parent)


if __name__ == "__main__":
    unittest.main()
