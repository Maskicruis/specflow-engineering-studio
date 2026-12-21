"""Column union volume and optional explicitly assumed reinforcement take-off."""
from __future__ import annotations

import math
from typing import Any

from foundation_calc.models import Column, InputIssues, Project, is_number


def validate_column(project: Project, errors: InputIssues) -> None:
    column = project.column
    if not isinstance(column, Column):
        errors.append("柱参数必须为有效的 Column 对象。")
        return
    if type(column.enabled) is not bool or type(column.rebar_enabled) is not bool:
        errors.append("柱及柱钢筋启用选项必须为布尔值。")
        return
    if not column.enabled:
        return
    for key, label in (("length_m", "截面长度"), ("width_m", "截面宽度"), ("height_m", "高度")):
        value = getattr(column, key)
        if not is_number(value) or value <= 0:
            errors.at(f"column.{key}", f"柱{label}必须为大于 0 的有限数值。")
    if not is_number(column.bottom_depth_m) or column.bottom_depth_m < 0:
        errors.at("column.bottom_depth_m", "柱底埋深必须为大于等于 0 的有限数值；从自然地面向下量至柱底。")
    if errors:
        return
    footing_top = project.excavation_depth_m - project.bedding_height_m - math.fsum(s.height_m for s in project.steps)
    footing_bottom = project.excavation_depth_m - project.bedding_height_m
    if column.length_m > project.steps[-1].length_m + 1e-10 or column.width_m > project.steps[-1].width_m + 1e-10:
        key = "length_m" if column.length_m > project.steps[-1].length_m + 1e-10 else "width_m"
        errors.at("column." + key, "柱截面长、宽不得超过最上级台阶。")
    if column.bottom_depth_m < footing_top - 1e-10:
        errors.at("column.bottom_depth_m", f"柱底悬空。柱底埋深至少为 {footing_top:.12g} m，也可勾选跟随基础顶面。")
    if column.bottom_depth_m > footing_bottom + 1e-10:
        errors.at("column.bottom_depth_m", "柱底不得穿过基础底面进入垫层；请核对柱底埋深。")
    if column.bottom_depth_m - column.height_m > footing_top + 1e-10:
        errors.at("column.height_m", "柱顶位于基础顶以下；请核对柱高度和柱底埋深。")
    if not column.rebar_enabled:
        return
    for key, label, positive in (
        ("cover_mm", "保护层", False),
        ("longitudinal_radius_mm", "纵筋半径", True),
        ("longitudinal_spacing_mm", "纵筋中心间距", True),
        ("longitudinal_extra_length_m", "纵筋每根附加长度", False),
        ("tie_radius_mm", "箍筋半径", True),
        ("tie_spacing_mm", "箍筋中心间距", True),
        ("tie_extra_length_m", "箍筋每根附加长度", False),
    ):
        value = getattr(column, key)
        if not is_number(value) or (value <= 0 if positive else value < 0):
            errors.at(f"column.{key}", f"柱{label}必须为{'大于 0' if positive else '大于等于 0'}的有限数值。")
    if type(column.longitudinal_count) is not int or (column.longitudinal_count != 0 and column.longitudinal_count < 4):
        errors.at("column.longitudinal_count", "柱纵筋根数须为 0（按周边间距推算），或大于等于 4 的整数。")
    for grade, label in ((column.longitudinal_grade, "纵筋"), (column.tie_grade, "箍筋")):
        if not isinstance(grade, str) or not grade.strip():
            errors.at('column.longitudinal_grade' if label == '纵筋' else 'column.tie_grade', f"柱{label}牌号不能为空。")
    if errors:
        return
    cover = column.cover_mm / 1000.0
    tie_radius = column.tie_radius_mm / 1000.0
    long_radius = column.longitudinal_radius_mm / 1000.0
    center_inset = cover + 2 * tie_radius + long_radius
    # Adjacent corner bars must be physically distinct inside the closed tie.
    if min(column.length_m, column.width_m) < 2 * (center_inset + long_radius):
        errors.at("column.cover_mm", "柱截面不足以容纳保护层、箍筋及对边纵筋，请核对尺寸和钢筋半径。")
    if column.height_m <= 2 * (cover + tie_radius):
        errors.at("column.height_m", "柱高度不足以容纳两端保护层与箍筋，请核对柱高度。")
    if column.longitudinal_spacing_mm < 2 * column.longitudinal_radius_mm:
        errors.at("column.longitudinal_spacing_mm", "柱纵筋中心间距小于直径，会造成重叠。")
    if column.tie_spacing_mm < 2 * column.tie_radius_mm:
        errors.at("column.tie_spacing_mm", "柱箍筋中心间距小于直径，会造成重叠。")
    if not errors and column.longitudinal_count == 0:
        x, y = column.length_m - 2 * center_inset, column.width_m - 2 * center_inset
        nx, ny = _intervals(x, column.longitudinal_spacing_mm / 1000.0), _intervals(y, column.longitudinal_spacing_mm / 1000.0)
        if min(x / nx, y / ny) < 2 * long_radius - 1e-12:
            errors.at("column.longitudinal_spacing_mm", "按间距等分后的柱纵筋实际间距小于直径，请调整截面或间距。")


def column_geometry(project: Project) -> dict[str, Any]:
    column = project.column
    geometry = {
        "column_enabled": column.enabled,
        "column_full_volume_m3": 0.0, "column_overlap_m3": 0.0, "column_net_volume_m3": 0.0,
        "column_buried_net_volume_m3": 0.0, "column_above_grade_volume_m3": 0.0,
        "column_bottom_depth_m": 0.0, "column_top_depth_m": 0.0,
    }
    if not column.enabled:
        return geometry
    area = column.length_m * column.width_m
    top, bottom = column.bottom_depth_m - column.height_m, column.bottom_depth_m
    step_bottom = project.excavation_depth_m - project.bedding_height_m
    overlap_heights = []
    for step in project.steps:
        step_top = step_bottom - step.height_m
        overlap_heights.append(max(0.0, min(bottom, step_bottom) - max(top, step_top)))
        step_bottom = step_top
    overlap_height = math.fsum(overlap_heights)
    if overlap_height <= 8 * math.ulp(project.excavation_depth_m):
        overlap_height = 0.0
    # Using height differences avoids cancellation from subtracting volumes.
    buried_height = min(column.height_m, max(0.0, bottom))
    above_height = column.height_m - buried_height
    geometry.update(
        column_full_volume_m3=area * column.height_m,
        column_overlap_m3=area * overlap_height,
        column_net_volume_m3=area * max(0.0, column.height_m - overlap_height),
        column_buried_net_volume_m3=area * max(0.0, buried_height - overlap_height),
        column_above_grade_volume_m3=area * above_height,
        column_bottom_depth_m=bottom,
        column_top_depth_m=top,
    )
    return geometry


def _intervals(span: float, spacing: float) -> int:
    ratio = span / spacing
    nearest = round(ratio)
    return max(1, nearest if math.isclose(ratio, nearest, rel_tol=1e-12, abs_tol=1e-12) else math.ceil(ratio))


def column_bars(project: Project) -> list[dict[str, Any]]:
    c = project.column
    if not c.enabled or not c.rebar_enabled:
        return []
    cover, tie_radius, long_radius = c.cover_mm / 1000.0, c.tie_radius_mm / 1000.0, c.longitudinal_radius_mm / 1000.0
    inset = cover + 2 * tie_radius + long_radius
    x, y = c.length_m - 2 * inset, c.width_m - 2 * inset
    nx, ny = _intervals(x, c.longitudinal_spacing_mm / 1000.0), _intervals(y, c.longitudinal_spacing_mm / 1000.0)
    long_count = c.longitudinal_count or (2 * nx + 2 * ny)
    long_length = c.height_m - 2 * cover + c.longitudinal_extra_length_m
    tie_span = c.height_m - 2 * (cover + tie_radius)
    tie_intervals = _intervals(tie_span, c.tie_spacing_mm / 1000.0)
    tie_count = tie_intervals + 1
    tie_length = 2 * ((c.length_m - 2 * (cover + tie_radius)) + (c.width_m - 2 * (cover + tie_radius))) + c.tie_extra_length_m

    def row(name, direction, grade, radius_mm, spacing_mm, n, length, span, actual_spacing_mm, extra):
        total_length = n * length
        volume = math.pi * (radius_mm / 1000.0)**2 * total_length
        weight = volume * project.steel_density_kg_m3
        return {
            "name": name, "step_index": -1, "direction": direction, "grade": grade.strip(),
            "radius_mm": radius_mm, "diameter_mm": 2 * radius_mm, "spacing_mm": spacing_mm, "mats": 1,
            "distribution_span_m": span, "actual_spacing_mm": actual_spacing_mm,
            "bar_count_per_mat": n, "bar_count_per_foundation": n, "bar_count_total": n * project.count,
            "single_bar_length_m": length, "extra_length_m": extra,
            "total_length_per_foundation_m": total_length, "total_length_m": total_length * project.count,
            "volume_per_foundation_m3": volume, "volume_m3": volume * project.count,
            "weight_per_foundation_kg": weight, "weight_kg": weight * project.count,
        }
    return [
        row("柱纵筋", "Z", c.longitudinal_grade, c.longitudinal_radius_mm, c.longitudinal_spacing_mm,
            long_count, long_length, 2 * (x + y), None if c.longitudinal_count else max(x / nx, y / ny) * 1000.0,
            c.longitudinal_extra_length_m),
        row("柱箍筋", "箍筋", c.tie_grade, c.tie_radius_mm, c.tie_spacing_mm,
            tie_count, tie_length, tie_span, tie_span / tie_intervals * 1000.0, c.tie_extra_length_m),
    ]
