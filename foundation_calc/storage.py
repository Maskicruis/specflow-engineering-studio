"""Validated project persistence and spreadsheet-safe, auditable CSV reports."""

from __future__ import annotations

import csv
import io
import json
import os
from pathlib import Path
import tempfile
from typing import Any

from . import __version__
from .models import Project
from .calculators import calculate


def _atomic_write(path: str | Path, writer, *, encoding: str = "utf-8") -> None:
    destination = Path(path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w", encoding=encoding, newline="", delete=False,
            dir=destination.parent, prefix=f".{destination.name}.", suffix=".tmp",
        ) as handle:
            temporary = Path(handle.name)
            writer(handle)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, destination)
        temporary = None
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def save_project(path: str | Path, project: Project) -> None:
    """Validate before replacing the user's file; JSON stores inputs only."""
    calculate(project)
    data = project.to_dict()
    _atomic_write(path, lambda handle: json.dump(
        data, handle, ensure_ascii=False, indent=2, allow_nan=False,
    ))


def load_project(path: str | Path) -> Project:
    """Return a complete validated project, leaving caller state untouched."""
    source = Path(path)
    if source.stat().st_size > 5_000_000:
        raise ValueError("项目文件过大（最大 5 MB）。")
    try:
        with source.open("r", encoding="utf-8-sig") as handle:
            data = json.load(handle)
    except (json.JSONDecodeError, UnicodeError) as exc:
        raise ValueError("项目文件不是有效的 UTF-8 JSON。") from exc
    project = Project.from_dict(data)
    calculate(project)
    return project


def spreadsheet_cell(value: Any) -> Any:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "是" if value else "否"
    if isinstance(value, (int, float)):
        return value
    value = str(value)
    # Preserve user-entered labels without allowing Excel to execute formulas.
    if value.lstrip().startswith(("=", "+", "-", "@")) or value.startswith(("\t", "\r", "\n")):
        return "'" + value
    return value


def _flatten(data: Any, prefix: str = ""):
    if isinstance(data, dict):
        for key, value in data.items():
            yield from _flatten(value, f"{prefix}.{key}" if prefix else str(key))
    elif isinstance(data, list):
        if not data:
            yield prefix, "[]"
        for index, value in enumerate(data):
            yield from _flatten(value, f"{prefix}[{index}]")
    else:
        yield prefix, data


_LABELS = {
    "excavation_m3": "开挖量 (m³)", "backfill_m3": "净回填量 (m³)",
    "c30_m3": "C30 混凝土合计 (m³)", "c20_m3": "C20 垫层混凝土 (m³)",
    "c30_footing_m3": "C30 台阶基础 (m³)", "c30_column_m3": "C30 立柱净增量 (m³)",
    "rebar_m3": "钢筋体积 (m³)", "rebar_kg": "钢筋质量 (kg)",
    "name": "名称", "grade": "钢筋牌号", "radius_mm": "半径 (mm)",
    "diameter_mm": "直径 (mm)", "spacing_mm": "间距 (mm)",
    "direction": "方向", "step_index": "构件 / 台阶（从下到上）",
    "mats": "网片层数", "count": "数量", "bar_count": "单网根数",
    "length_m": "长度 (m)", "bar_length_m": "单根长度 (m)",
    "total_length_m": "总长度 (m)", "volume_m3": "体积 (m³)",
    "weight_kg": "质量 (kg)", "mass_kg": "质量 (kg)",
    "actual": "计算值", "baseline": "基准值", "difference": "差值",
    "difference_percent": "偏差 (%)", "metric": "指标",
    "bar_count_per_mat": "每层根数", "bar_count_per_foundation": "单基根数",
    "bar_count_total": "全部基础根数", "single_bar_length_m": "单根长度 (m)",
    "total_length_per_foundation_m": "单基总长 (m)",
    "volume_per_foundation_m3": "单基钢筋体积 (m³)",
    "weight_per_foundation_kg": "单基钢筋质量 (kg)",
    "distribution_span_m": "布筋中心线跨度 (m)", "actual_spacing_mm": "实际等分间距 (mm)",
    "extra_length_m": "每根附加长度 (m)", "reference": "基准值",
    "delta": "计算值减基准值", "delta_percent": "偏差 (%)",
    "key": "指标代码", "label": "项目", "unit": "单位",
    "column_enabled": "启用立柱", "column_full_volume_m3": "整柱体积 (m³)",
    "column_overlap_m3": "立柱与台阶重叠体积 (m³)",
    "column_net_volume_m3": "立柱净增体积 (m³)",
    "column_buried_net_volume_m3": "地下立柱净占位 (m³)",
    "column_above_grade_volume_m3": "地上立柱体积 (m³)",
    "column_bottom_depth_m": "柱底埋深，向下为正 (m)",
    "column_top_depth_m": "柱顶深度，负值表示地上 (m)",
    "footing_concrete_m3": "台阶基础混凝土 (m³)",
    "buried_concrete_m3": "地下混凝土净占位 (m³)",
    "bedding_length_m": "垫层长度 (m)", "bedding_width_m": "垫层宽度 (m)",
    "bedding_height_m": "垫层厚度 (m)", "excavation_depth_m": "开挖深度 (m)",
    "pit_bottom_length_m": "坑底长度 (m)", "pit_bottom_width_m": "坑底宽度 (m)",
    "pit_top_length_m": "坑口长度 (m)", "pit_top_width_m": "坑口宽度 (m)",
    "slope_ratio": "放坡系数（水平 / 竖向）", "footing_height_m": "台阶总高 (m)",
    "footing_top_depth_m": "基础顶埋深 (m)", "other_buried_volume_per_foundation_m3": "其他埋置物 (m³)",
}


def _table(rows: list[dict], write_row) -> None:
    if not rows:
        write_row(["无记录"])
        return
    keys = list(dict.fromkeys(key for row in rows for key in row))
    write_row([_LABELS.get(key, key) for key in keys])
    for item in rows:
        cells = []
        for key in keys:
            value = item.get(key, "")
            if key == "step_index" and type(value) is int:
                value = "立柱" if value == -1 else f"第 {value + 1} 级台阶"
            cells.append(value)
        write_row(cells)


def export_csv(path: str | Path, project: Project, result=None) -> None:
    """Write full input audit, totals, BBS and benchmarks as UTF-8 BOM CSV.

    Recompute at export, so an old UI result cannot become a stale report.
    The result argument is retained for the UI API and extension clients.
    """
    _atomic_write(path, _report_writer(project), encoding="utf-8-sig")


def csv_text(project: Project) -> str:
    """The same CSV for SpecFlow, without a user-controlled filesystem path."""
    output = io.StringIO(newline="")
    _report_writer(project)(output)
    return output.getvalue()


def _report_writer(project: Project):
    data = calculate(project).to_dict()

    def write(handle):
        writer = csv.writer(handle, lineterminator="\n")

        def row(values):
            writer.writerow([spreadsheet_cell(value) for value in values])

        row(["工程量统计", f"v{__version__}"])
        row(["工程名称", project.name])
        row(["同型基础数量 (座)", project.count])
        row(["计入柱混凝土", project.column.enabled, "计入柱筋", project.column.enabled and project.column.rebar_enabled])
        row([])
        row(["工程量汇总"])
        row(["项目", "单个基础", "全部基础"])
        def quantities(keys):
            for key in keys:
                row([_LABELS.get(key, key), data["per_foundation"].get(key), data["totals"][key]])

        components = ("c30_footing_m3", "c30_column_m3")
        quantities(key for key in data["totals"] if key not in components)
        row([])
        row(["C30 分解（已计入合计）", "单个基础", "全部基础"])
        quantities(key for key in components if key in data["totals"])
        geometry = data.get("geometry", {})
        if "step_volumes_m3" in geometry:
            row([])
            row(["台阶（自下而上）", "长度 X (m)", "宽度 Y (m)", "高度 (m)", "单座 C30 (m³)", "合计 C30 (m³)"])
            for i, (step, volume) in enumerate(zip(project.steps, geometry["step_volumes_m3"]), 1):
                row([f"第 {i} 级", step.length_m, step.width_m, step.height_m, volume, volume*project.count])
        row([])
        row(["基准对比（基准为全部基础合计）"])
        _table(data.get("benchmarks", []), row)
        row([])
        row(["钢筋逐组明细"])
        _table(data.get("bars", []), row)
        row([])
        row(["按牌号 / 半径统计"])
        _table(data.get("steel_schedule", []), row)
        row([])
        row(["几何计算中间值（单座）"])
        for key, value in _flatten({k: v for k, v in geometry.items() if k != "step_volumes_m3"}):
            row([_LABELS.get(key, key), value])
        row([])
        row(["计量约定", "几何尺寸 m，半径、间距、保护层 mm，体积 m³，钢筋质量 kg。"])
        row(["说明", "混凝土不扣钢筋。损耗、搭接、弯钩及土方松实系数需按图纸或计量约定另计。"])
        row(["立柱计量", "C30 合计包含地上及地下立柱净增体积。与基础重叠部分只计一次，回填仅扣地下净占位。"])
        row([])
        row(["计算公式"])
        for formula in data.get("formulas", []):
            row([formula])
        row([])
        row(["计算提示"])
        for warning in data.get("warnings", []):
            row([warning])
        row([])
        row(["项目输入（用于复算）"])
        row(["参数路径", "值"])
        for key, value in _flatten(project.to_dict()):
            row([key, value])

    return write
