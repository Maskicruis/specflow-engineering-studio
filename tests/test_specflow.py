from pathlib import Path
import tempfile
import unittest

from foundation_calc.calculators import calculate, available_calculators
from foundation_calc.models import ValidationError
from foundation_calc.storage import export_csv, load_project
from specflow_engine import handle


class StudioTests(unittest.TestCase):
    def test_reserved_types_never_compute_footing_quantities(self):
        catalog = handle({"op": "catalog"})
        for item in catalog["types"]:
            self.assertEqual(item["available"], item["id"] in available_calculators())
            if not item["available"]:
                data = dict(catalog["example"], foundation_type=item["id"])
                with self.assertRaises(ValidationError) as error:
                    handle({"op": "calculate", "project": data})
                self.assertEqual(error.exception.field, "foundation_type")

    def test_examples_match_native_report_and_all_results(self):
        for path in (Path(__file__).resolve().parents[1]/"examples").glob("*.json"):
            p = load_project(path)
            answer = handle({"op": "calculate", "project": p.to_dict()})
            self.assertEqual(answer["result"], calculate(p).to_dict())
            with tempfile.TemporaryDirectory() as folder:
                target = Path(folder)/"out.csv"
                export_csv(target, p)
                self.assertEqual(handle({"op": "report", "project": p.to_dict()})["csv"],
                                 target.read_bytes().decode("utf-8-sig"))

    def test_column_link_and_input_limits(self):
        data = handle({"op": "catalog"})["example"]
        data["column"]["enabled"] = True
        data["excavation_depth_m"] = 2
        response = handle({"op": "calculate", "project": data, "followTop": True})
        self.assertEqual(response["project"]["column"]["bottom_depth_m"], .85)
        data["rebar_groups"] *= 251
        with self.assertRaises(ValidationError):
            handle({"op": "calculate", "project": data})
        with self.assertRaises(ValidationError):
            handle({"op": "open", "path": "any.json"})
