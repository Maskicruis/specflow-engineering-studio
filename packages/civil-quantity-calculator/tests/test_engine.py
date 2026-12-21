"""Independent arithmetic cases for quantity take-off and malformed inputs."""
from copy import deepcopy
import json
import math
import unittest

from foundation_calc.models import Column, Project, RebarGroup, Step, ValidationError, default_project
from foundation_calc.calculators import available_calculators, calculate


class SpreadFootingTests(unittest.TestCase):
    def test_default_hand_calculation(self):
        result = calculate(default_project())
        self.assertAlmostEqual(result.totals["c30_m3"], 3 * 3 * .4 + 2.4 * 2.4 * .35 + 1.8 * 1.8 * .3)
        self.assertAlmostEqual(result.totals["c20_m3"], 3.2 * 3.2 * .1)
        self.assertAlmostEqual(result.totals["excavation_m3"], 34.9647264)
        self.assertAlmostEqual(result.totals["backfill_m3"], 27.3527264)
        self.assertEqual([row["bar_count_per_mat"] for row in result.bars], [21, 21])
        expected_volume = math.pi * .006**2 * 42 * 2.92
        self.assertAlmostEqual(result.totals["rebar_m3"], expected_volume)
        self.assertAlmostEqual(result.totals["rebar_kg"], expected_volume * 7850)
        self.assertAlmostEqual(result.geometry["footing_top_depth_m"], .65)

    def test_rectangular_sloping_excavation_against_prismoid(self):
        project = Project(steps=[Step(4, 2, .5)], excavation_depth_m=2, slope_ratio=.5)
        result = calculate(project)
        # Independent Simpson/prismoid calculation of linearly expanding lengths.
        a, b, h, slope = 4.8, 2.8, 2, .5
        bottom_area, mid_area, top_area = a*b, (a+slope*h)*(b+slope*h), (a+2*slope*h)*(b+2*slope*h)
        self.assertAlmostEqual(result.per_foundation["excavation_m3"], h/6*(bottom_area+4*mid_area+top_area))

    def test_vertical_excavation_and_other_displacement(self):
        project = Project(steps=[Step(2, 1, .4)], excavation_depth_m=1, slope_ratio=0,
                          working_space_m=0, other_buried_volume_m3=.2)
        result = calculate(project)
        self.assertAlmostEqual(result.totals["excavation_m3"], 2.2*1.2)
        self.assertAlmostEqual(result.totals["backfill_m3"], 2.2*1.2 - .8 - .264 - .2)
        self.assertAlmostEqual(result.totals["c30_m3"], .8)

    def test_radius_not_diameter_and_distribution_axis(self):
        project = Project(steps=[Step(2, 1, .4)], excavation_depth_m=1,
                          rebar_groups=[RebarGroup(radius_mm=5,spacing_mm=200)])
        row = calculate(project).bars[0]
        # Cross span .91 m at max .2 m -> 5 intervals, 6 bars.
        self.assertEqual(row["bar_count_per_mat"], 6)
        self.assertEqual(row["diameter_mm"], 10)
        self.assertAlmostEqual(row["single_bar_length_m"], 1.92)
        self.assertAlmostEqual(row["volume_m3"], 6 * 1.92 * math.pi * .005**2)
        self.assertLessEqual(row["actual_spacing_mm"], 200)

    def test_exact_spacing_boundary_no_extra_bar(self):
        project = Project(steps=[Step(2, 1.29, .4)], excavation_depth_m=1,
                          rebar_groups=[RebarGroup(radius_mm=5, spacing_mm=150)])
        # (1.29 - 2*(.04+.005))/.15 == 8, despite binary roundoff.
        row = calculate(project).bars[0]
        self.assertEqual(row["bar_count_per_mat"], 9)
        self.assertAlmostEqual(row["actual_spacing_mm"], 150)
        project.steps[0].width_m += .00001
        self.assertEqual(calculate(project).bars[0]["bar_count_per_mat"], 10)

    def test_y_direction_mats_extra_length(self):
        project = Project(steps=[Step(2, 1, .4)], excavation_depth_m=1,
                          rebar_groups=[RebarGroup(direction="Y", radius_mm=5, spacing_mm=200,
                                                   mats=2, extra_length_m=.3)])
        row = calculate(project).bars[0]
        self.assertEqual(row["bar_count_per_mat"], 11)
        self.assertEqual(row["bar_count_per_foundation"], 22)
        self.assertAlmostEqual(row["single_bar_length_m"], 1.22)

    def test_foundation_count_applied_once_to_all(self):
        one = default_project()
        baseline = calculate(one)
        one.count = 7
        result = calculate(one)
        for key, value in baseline.totals.items():
            self.assertAlmostEqual(result.totals[key], 7 * value)
            self.assertAlmostEqual(result.per_foundation[key], value)
        for row, original in zip(result.bars, baseline.bars):
            self.assertEqual(row["bar_count_total"], 7 * original["bar_count_total"])
            self.assertAlmostEqual(row["weight_kg"], 7 * original["weight_kg"])
            self.assertAlmostEqual(row["volume_m3"], 7 * original["volume_m3"])
        self.assertEqual(result.steel_schedule[0]["bar_count_per_foundation"], 42)
        self.assertEqual(result.steel_schedule[0]["bar_count_total"], 294)

    def test_schedule_grouping_by_grade_and_radius(self):
        project = default_project()
        project.rebar_groups += [RebarGroup(radius_mm=8), RebarGroup(grade="HPB300")]
        result = calculate(project)
        self.assertEqual(len(result.steel_schedule), 3)
        self.assertAlmostEqual(sum(row["weight_kg"] for row in result.steel_schedule), result.totals["rebar_kg"])
        self.assertEqual(sum(row["bar_count_total"] for row in result.steel_schedule), 84)

    def test_benchmarks_compare_total_and_zero_has_no_percentage(self):
        project = default_project()
        project.count = 2
        project.benchmarks = {"c30_m3": 10, "rebar_kg": 0}
        rows = {row["key"]: row for row in calculate(project).benchmarks}
        self.assertAlmostEqual(rows["c30_m3"]["delta"], 3.176)
        self.assertAlmostEqual(rows["c30_m3"]["delta_percent"], 31.76)
        self.assertIsNone(rows["rebar_kg"]["delta_percent"])

    def test_tiny_benchmark_cannot_produce_nonfinite_output(self):
        project = default_project()
        project.benchmarks = {"c30_m3": 1e-320}
        with self.assertRaisesRegex(ValidationError, "基准过小"):
            calculate(project)

    def test_empty_reinforcement_and_zero_backfill(self):
        project = Project(steps=[Step(1, 1, .4)], bedding_extension_m=0,
                          bedding_height_m=.1, excavation_depth_m=.5, working_space_m=0, slope_ratio=0)
        result = calculate(project)
        self.assertEqual(result.totals["backfill_m3"], 0)
        self.assertEqual(result.totals["rebar_kg"], 0)
        self.assertTrue(any("未填写钢筋组" in message for message in result.warnings))
        project.other_buried_volume_m3 = 1e-10
        with self.assertRaisesRegex(ValidationError, "净回填量为负"):
            calculate(project)

    def test_reject_bad_geometry(self):
        cases = [
            ("count", 0), ("count", True), ("count", 1.5), ("steps", []),
            ("steps", [Step(1,1,.5), Step(2,1,.3)]),
            ("steps", [Step(-1,1,.5)]), ("steps", [Step(1,1,float("nan"))]),
            ("excavation_depth_m", .5), ("bedding_height_m", 0),
            ("working_space_m", -.1), ("slope_ratio", -.1),
            ("other_buried_volume_m3", 100), ("steel_density_kg_m3", 0),
            ("cover_mm", float("inf")), ("slope_ratio", float("nan")),
        ]
        for field, value in cases:
            with self.subTest(field=field, value=value):
                project = default_project()
                setattr(project, field, value)
                with self.assertRaises(ValidationError):
                    calculate(project)

    def test_reject_invalid_rebar(self):
        cases = [("step_index", -1), ("step_index", 3), ("direction", "Z"),
                 ("radius_mm", 0), ("radius_mm", 2000), ("spacing_mm", 0),
                 ("spacing_mm", 5), ("mats", 0), ("mats", 100),
                 ("extra_length_m", -1), ("grade", ""), ("radius_mm", float("nan"))]
        for field, value in cases:
            with self.subTest(field=field, value=value):
                project = default_project()
                setattr(project.rebar_groups[0], field, value)
                with self.assertRaises(ValidationError):
                    calculate(project)

    def test_bad_baseline_and_unavailable_foundation(self):
        project = default_project()
        project.benchmarks = {"c30_m3": -1}
        with self.assertRaises(ValidationError):
            calculate(project)
        project.benchmarks = {}
        project.foundation_type = "pile"
        with self.assertRaisesRegex(ValidationError, "尚未实现"):
            calculate(project)
        self.assertIn("spread_footing", available_calculators())

    def test_large_and_tiny_numeric_inputs_are_guarded(self):
        project = default_project()
        project.slope_ratio = 1e200
        with self.assertRaises(ValidationError):
            calculate(project)
        project = default_project()
        project.count = 10**500
        with self.assertRaises(ValidationError):
            calculate(project)
        project = default_project()
        project.rebar_groups[0].spacing_mm = 1e-300
        with self.assertRaises(ValidationError):
            calculate(project)
        project = Project(steps=[Step(.10000000000001,.10000000000001,.2)],
                          excavation_depth_m=1, rebar_groups=[RebarGroup(radius_mm=10)])
        self.assertEqual(calculate(project).bars[0]["bar_count_per_mat"], 2)


class DocumentTests(unittest.TestCase):
    def test_roundtrip_json_preserves_calculation(self):
        project = default_project()
        project.name = "测试桥梁 F1"
        project.count = 3
        project.benchmarks = {"c30_m3": 20}
        document = json.loads(json.dumps(project.to_dict(), ensure_ascii=False, allow_nan=False))
        restored = Project.from_dict(document)
        self.assertEqual(restored, project)
        self.assertEqual(calculate(restored).to_dict(), calculate(project).to_dict())

    def test_reject_malformed_documents(self):
        data = default_project().to_dict()
        cases = []
        for field, value in [("schema_version", 2), ("schema_version", True), ("count", "3"),
                             ("count", True), ("cover_mm", "40"), ("slope_ratio", float("nan")),
                             ("bedding_height_m", 10**500), ("steps", "oops"),
                             ("rebar_groups", [None]), ("benchmarks", []),
                             ("benchmarks", {"unknown": 1}), ("benchmarks", {"c30_m3": float("inf")}),
                             ("unexpected", 1)]:
            case = deepcopy(data)
            case[field] = value
            cases.append(case)
        case = deepcopy(data)
        case["steps"][0].pop("length_m")
        cases.append(case)
        case = deepcopy(data)
        case["rebar_groups"][0]["mats"] = 1.5
        cases.append(case)
        cases.extend([[], None])
        for case in cases:
            with self.subTest(case=case):
                with self.assertRaises(ValidationError):
                    Project.from_dict(case)


class ColumnTests(unittest.TestCase):
    def test_column_crossing_grade_uses_full_c30_but_only_buried_backfill(self):
        project = default_project()
        project.column = Column(enabled=True)
        result = calculate(project)
        self.assertAlmostEqual(result.totals["c30_footing_m3"], 6.588)
        self.assertAlmostEqual(result.totals["c30_column_m3"], .6 * .6 * 1.2)
        self.assertAlmostEqual(result.totals["c30_m3"], 7.020)
        self.assertAlmostEqual(result.totals["backfill_m3"], 27.3527264 - .6 * .6 * .65)
        self.assertAlmostEqual(result.geometry["column_top_depth_m"], -.55)
        self.assertAlmostEqual(result.geometry["column_buried_net_volume_m3"], .234)
        self.assertAlmostEqual(result.geometry["column_above_grade_volume_m3"], .198)
        self.assertAlmostEqual(result.geometry["column_overlap_m3"], 0)
        self.assertEqual(len(result.bars), 2)

    def test_column_entirely_below_grade(self):
        project = default_project()
        project.column = Column(enabled=True, height_m=.5)
        result = calculate(project)
        self.assertAlmostEqual(result.totals["c30_column_m3"], .18)
        self.assertAlmostEqual(result.geometry["column_buried_net_volume_m3"], .18)
        self.assertEqual(result.geometry["column_above_grade_volume_m3"], 0)
        self.assertAlmostEqual(result.totals["backfill_m3"], 27.3527264 - .18)

    def test_column_overlap_across_steps_is_counted_once(self):
        project = default_project()
        project.column = Column(enabled=True, height_m=1.8, bottom_depth_m=1.3)
        result = calculate(project)
        # Topstep overlap .30 m, middle overlap .35 m, lowest .00 m.
        full, overlap, buried = .36*1.8, .36*(.30+.35), .36*1.3
        self.assertAlmostEqual(result.geometry["column_full_volume_m3"], full)
        self.assertAlmostEqual(result.geometry["column_overlap_m3"], overlap)
        self.assertAlmostEqual(result.totals["c30_column_m3"], full-overlap)
        self.assertAlmostEqual(result.totals["c30_m3"], 6.588+full-overlap)
        self.assertAlmostEqual(result.totals["backfill_m3"], 27.3527264-(buried-overlap))
        # Move column bottom through whole footing, keeping column top fixed.
        project.column.bottom_depth_m = 1.7
        project.column.height_m = 2.2
        deep = calculate(project)
        self.assertAlmostEqual(deep.geometry["column_overlap_m3"], .36*(.4+.35+.3))
        self.assertAlmostEqual(deep.totals["c30_m3"], result.totals["c30_m3"])
        self.assertAlmostEqual(deep.totals["backfill_m3"], result.totals["backfill_m3"])

    def test_column_contained_in_footing_adds_no_duplicate_concrete(self):
        project = default_project()
        project.column = Column(enabled=True, height_m=.45, bottom_depth_m=1.1)
        result = calculate(project)
        self.assertAlmostEqual(result.totals["c30_column_m3"], 0)
        self.assertAlmostEqual(result.totals["c30_m3"], 6.588)
        self.assertAlmostEqual(result.totals["backfill_m3"], 27.3527264)

    def test_column_auto_reinforcement_independent_formula(self):
        project = default_project()
        project.column = Column(enabled=True, rebar_enabled=True)
        result = calculate(project)
        long, tie = result.bars[-2:]
        self.assertEqual((long["name"], tie["name"]), ("柱纵筋", "柱箍筋"))
        self.assertEqual((long["step_index"], tie["step_index"]), (-1, -1))
        self.assertEqual(long["bar_count_per_foundation"], 12)
        self.assertAlmostEqual(long["single_bar_length_m"], 1.12)
        self.assertAlmostEqual(long["volume_per_foundation_m3"], math.pi*.008**2*12*1.12)
        self.assertEqual(tie["bar_count_per_foundation"], 9)
        self.assertAlmostEqual(tie["single_bar_length_m"], 2.048)
        self.assertAlmostEqual(tie["volume_per_foundation_m3"], math.pi*.004**2*9*2.048)
        column_volume = math.pi*.008**2*12*1.12 + math.pi*.004**2*9*2.048
        footing_volume = calculate(default_project()).totals["rebar_m3"]
        self.assertAlmostEqual(result.totals["rebar_m3"], footing_volume+column_volume)
        self.assertAlmostEqual(result.totals["rebar_kg"], (footing_volume+column_volume)*7850)
        self.assertEqual(len(result.steel_schedule), 3)

    def test_column_manual_longitudinal_count_extras_and_multiplier(self):
        project = default_project()
        project.column = Column(enabled=True, rebar_enabled=True, longitudinal_count=8,
                                longitudinal_extra_length_m=.4, tie_extra_length_m=.2)
        project.count = 3
        result = calculate(project)
        long, tie = result.bars[-2:]
        self.assertEqual(long["bar_count_per_foundation"], 8)
        self.assertEqual(long["bar_count_total"], 24)
        self.assertIsNone(long["actual_spacing_mm"])
        self.assertAlmostEqual(long["single_bar_length_m"], 1.52)
        self.assertAlmostEqual(tie["single_bar_length_m"], 2.248)
        for key in result.totals:
            self.assertAlmostEqual(result.totals[key], result.per_foundation[key]*3)
        self.assertAlmostEqual(sum(row["weight_kg"] for row in result.steel_schedule), result.totals["rebar_kg"])

    def test_column_exact_reinforcement_spacing_boundaries(self):
        project = default_project()
        # q=.056, lengths of centreline sides are1.2 and.6; six + three intervals.
        # Tie vertical centreline span1.2 ->8 intervals,9ties.
        project.column = Column(enabled=True, rebar_enabled=True, length_m=1.312,
                                width_m=.712, height_m=1.288)
        long, tie = calculate(project).bars[-2:]
        self.assertEqual(long["bar_count_per_foundation"], 18)
        self.assertEqual(tie["bar_count_per_foundation"], 9)

    def test_column_bad_geometry_and_reinforcement_rejected(self):
        cases = [("enabled", 1), ("length_m", 0), ("width_m", 2), ("height_m", -.1),
                 ("bottom_depth_m", -.1), ("bottom_depth_m", .5), ("bottom_depth_m", 1.8),
                 ("height_m", .0001), ("bottom_depth_m", float("nan")),
                 ("longitudinal_count", 3), ("longitudinal_count", 5.5),
                 ("cover_mm", -.1), ("cover_mm", 400), ("longitudinal_radius_mm", 0),
                 ("tie_radius_mm", 0), ("tie_spacing_mm", 0), ("tie_spacing_mm", 1),
                 ("longitudinal_spacing_mm", 1), ("longitudinal_extra_length_m", -.1),
                 ("tie_extra_length_m", -.1), ("longitudinal_grade", ""), ("tie_grade", "")]
        for field, value in cases:
            with self.subTest(field=field, value=value):
                project = default_project()
                project.column = Column(enabled=True, rebar_enabled=True)
                setattr(project.column, field, value)
                with self.assertRaises(ValidationError):
                    calculate(project)
        project = default_project()
        project.column = Column(enabled=True,height_m=.2,bottom_depth_m=1.1)
        with self.assertRaisesRegex(ValidationError, "柱顶"):
            calculate(project)

    def test_column_json_and_backward_compatibility(self):
        project = default_project()
        old = project.to_dict()
        old.pop("column")
        self.assertEqual(Project.from_dict(old), project)
        project.column = Column(enabled=True,rebar_enabled=True)
        loaded = Project.from_dict(json.loads(json.dumps(project.to_dict())))
        self.assertEqual(loaded, project)
        self.assertEqual(calculate(loaded).to_dict(), calculate(project).to_dict())
        for key, value in [("enabled", "yes"), ("longitudinal_count", True),
                           ("height_m", float("inf")), ("extra_unknown", 2),
                           ("tie_grade", 123)]:
            bad = deepcopy(project.to_dict())
            bad["column"][key] = value
            with self.subTest(field=key):
                with self.assertRaises(ValidationError):
                    Project.from_dict(bad)


if __name__ == "__main__":
    unittest.main()
