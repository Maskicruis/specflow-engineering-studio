"""Quantity take-off for concentric rectangular stepped spread footings.

This module measures user-specified geometry and reinforcement; it does not
design reinforcement, verify soil bearing capacity or certify code compliance.
"""
from __future__ import annotations

import math
from typing import Any

from foundation_calc.models import CalculationResult, InputIssues, Project, RebarGroup, Step, ValidationError, is_number
from foundation_calc.calculators.column import column_bars, column_geometry, validate_column


QUANTITIES = {
    "excavation_m3": ("开挖土方", "m³"),
    "backfill_m3": ("净回填土方", "m³"),
    "c30_m3": ("C30 基础及柱混凝土", "m³"),
    "c20_m3": ("C20 垫层混凝土", "m³"),
    "rebar_kg": ("钢筋重量", "kg"),
}


def _validate(project: Project) -> None:
    errors = InputIssues()
    if not isinstance(project.name, str) or not project.name.strip():
        errors.at("name", "工程名称不能为空。")
    if type(project.count) is not int or project.count < 1:
        errors.at("count", "基础数量必须为大于等于 1 的整数。")
    if not isinstance(project.steps, list) or not 1 <= len(project.steps) <= 10:
        errors.append("请选择 1～10 级台阶，并按从下到上顺序填写。")
    numeric_fields = (
        ("bedding_extension_m", "垫层每侧外伸", False),
        ("bedding_height_m", "垫层厚度", True),
        ("excavation_depth_m", "开挖深度", True),
        ("working_space_m", "每侧工作面", False),
        ("slope_ratio", "放坡系数（水平/竖直）", False),
        ("other_buried_volume_m3", "其他地下占位体积", False),
        ("cover_mm", "混凝土保护层厚度", False),
        ("steel_density_kg_m3", "钢筋密度", True),
    )
    for field, label, positive in numeric_fields:
        value = getattr(project, field)
        if not is_number(value) or (value <= 0 if positive else value < 0):
            errors.at(field, f"{label}必须为{'大于 0' if positive else '大于等于 0'}的有限数值。")
    # Validate basic types first: never continue into arithmetic with malformed data.
    if not isinstance(project.rebar_groups, list):
        errors.append("钢筋组必须为列表。")
    if errors:
        raise ValidationError(errors)
    previous = None
    for i, step in enumerate(project.steps):
        if not isinstance(step, Step):
            errors.append(f"第 {i + 1} 级台阶格式不正确。")
            continue
        for key, label in (("length_m", "长度"), ("width_m", "宽度"), ("height_m", "高度")):
            value = getattr(step, key)
            if not is_number(value) or value <= 0:
                errors.at(f"steps.{i}.{key}", f"第 {i + 1} 级台阶{label}必须大于 0。")
            elif previous and key != "height_m" and is_number(getattr(previous, key)):
                limit = getattr(previous, key)
                if value > limit + 1e-10:
                    errors.at(f"steps.{i}.{key}", f"第 {i + 1} 级{label}不能超过第 {i} 级的 {limit:g} m。")
        previous = step
    if errors:
        raise ValidationError(errors)
    stack_height = math.fsum(step.height_m for step in project.steps) + project.bedding_height_m
    if stack_height > project.excavation_depth_m + 1e-10:
        errors.at("excavation_depth_m", f"开挖深度至少需要 {stack_height:.12g} m，才能容纳全部台阶和垫层。")
    for i, group in enumerate(project.rebar_groups):
        label = f"第 {i + 1} 组钢筋"
        if not isinstance(group, RebarGroup):
            errors.append(f"{label}格式不正确。")
            continue
        if type(group.step_index) is not int or not 0 <= group.step_index < len(project.steps):
            errors.at(f"rebar_groups.{i}.step_index", f"{label}须选择有效的台阶编号。")
        if group.direction not in ("X", "Y"):
            errors.at(f"rebar_groups.{i}.direction", f"{label}方向只能为 X 或 Y。")
        if not is_number(group.radius_mm) or group.radius_mm <= 0:
            errors.at(f"rebar_groups.{i}.radius_mm", f"{label}半径（不是直径）必须为大于 0 的有限数值。")
        if not is_number(group.spacing_mm) or group.spacing_mm <= 0:
            errors.at(f"rebar_groups.{i}.spacing_mm", f"{label}中心间距必须为大于 0 的有限数值。")
        if type(group.mats) is not int or group.mats < 1:
            errors.at(f"rebar_groups.{i}.mats", f"{label}层数必须为大于等于 1 的整数。")
        if not isinstance(group.grade, str) or not group.grade.strip():
            errors.at(f"rebar_groups.{i}.grade", f"{label}钢筋牌号不能为空。")
        if not isinstance(group.name, str):
            errors.at(f"rebar_groups.{i}.name", f"{label}名称必须为文本。")
        if not is_number(group.extra_length_m) or group.extra_length_m < 0:
            errors.at(f"rebar_groups.{i}.extra_length_m", f"{label}每根附加长度必须为大于等于 0 的有限数值。")
    if not isinstance(project.benchmarks, dict):
        errors.append("基准数量必须为对象。")
    else:
        for key, value in project.benchmarks.items():
            if key not in QUANTITIES:
                errors.append(f"不支持的基准项目：{key}。")
            elif not is_number(value) or value < 0:
                errors.at(f"benchmarks.{key}", f"{QUANTITIES[key][0]}基准必须为大于等于 0 的有限数值。")
    validate_column(project, errors)
    if errors:
        raise ValidationError(errors)
    cover = project.cover_mm / 1000.0
    # Model mats as repeated horizontal sets. Their detailed elevations remain a
    # drawing input; this checks physical envelope fit only, without spacing rules.
    envelopes: dict[int, dict[str, list[RebarGroup]]] = {}
    for i, group in enumerate(project.rebar_groups):
        step = project.steps[group.step_index]
        radius = group.radius_mm / 1000.0
        if min(step.length_m, step.width_m) <= 2 * (cover + radius):
            errors.at(f"rebar_groups.{i}.radius_mm", f"第 {i + 1} 组钢筋所在台阶长、宽不足以容纳保护层及钢筋半径。")
        if group.spacing_mm < 2 * group.radius_mm:
            errors.at(f"rebar_groups.{i}.spacing_mm", f"第 {i + 1} 组钢筋间距小于直径，会造成同向钢筋重叠。")
        envelopes.setdefault(group.step_index, {}).setdefault(group.direction, []).append(group)
    for index, by_direction in envelopes.items():
        # Multiple groups in the same direction can be alternative bar marks in
        # one mat. Use largest required diameter sum per direction, rather than
        # adding every mark as an extra mat.
        depth = math.fsum(max(2 * g.radius_mm / 1000.0 * g.mats for g in groups)
                          for groups in by_direction.values())
        if 2 * cover + depth > project.steps[index].height_m + 1e-10:
            errors.at(f"steps.{index}.height_m", f"第 {index + 1} 级台阶厚度不足以容纳保护层及所填钢筋层数；请核对台阶厚度和层数。")
    if errors:
        raise ValidationError(errors)


def calculate_spread_footing(project: Project) -> CalculationResult:
    try:
        _validate(project)
        return _calculate(project)
    except (OverflowError, ZeroDivisionError) as exc:
        raise ValidationError("输入量级过大或过小，无法可靠计算。请核对单位和数值。") from exc


def _calculate(project: Project) -> CalculationResult:
    base = project.steps[0]
    h, slope = project.excavation_depth_m, project.slope_ratio
    bed_l = base.length_m + 2 * project.bedding_extension_m
    bed_w = base.width_m + 2 * project.bedding_extension_m
    a, b = bed_l + 2 * project.working_space_m, bed_w + 2 * project.working_space_m
    excavation = a * b * h + slope * (a + b) * h**2 + (4.0 / 3.0) * slope**2 * h**3
    footing_concrete = math.fsum(step.length_m * step.width_m * step.height_m for step in project.steps)
    column = column_geometry(project)
    concrete = math.fsum((footing_concrete, column["column_net_volume_m3"]))
    buried_concrete = math.fsum((footing_concrete, column["column_buried_net_volume_m3"]))
    bedding = bed_l * bed_w * project.bedding_height_m
    displaced = math.fsum((buried_concrete, bedding, project.other_buried_volume_m3))
    backfill = excavation - displaced
    roundoff = 4 * math.ulp(max(abs(excavation), abs(displaced)))
    if backfill < -roundoff:
        raise ValidationError(f"净回填量为负。其他埋置物每座最多可填 {excavation - buried_concrete - bedding:.12g} m³。",
                              "other_buried_volume_m3")
    # Floating-point cancellation at exact zero is not negative physical volume.
    if abs(backfill) <= roundoff:
        backfill = 0.0
    bars: list[dict[str, Any]] = []
    cover = project.cover_mm / 1000.0
    for i, group in enumerate(project.rebar_groups):
        step = project.steps[group.step_index]
        along, across = ((step.length_m, step.width_m) if group.direction == "X"
                         else (step.width_m, step.length_m))
        radius_m = group.radius_mm / 1000.0
        span = across - 2 * (cover + radius_m)
        ratio = span / (group.spacing_mm / 1000.0)
        # Treat a mathematically integral quotient as integral despite roundoff.
        nearest = round(ratio)
        intervals = max(1, nearest if math.isclose(ratio, nearest, rel_tol=1e-12, abs_tol=1e-12) else math.ceil(ratio))
        per_mat = intervals + 1
        length = along - 2 * cover + group.extra_length_m
        n = per_mat * group.mats
        total_length = n * length
        volume = math.pi * radius_m**2 * total_length
        weight = volume * project.steel_density_kg_m3
        bars.append({
            "name": group.name.strip() or f"钢筋组 {i + 1}", "step_index": group.step_index,
            "direction": group.direction, "grade": group.grade.strip(), "radius_mm": group.radius_mm,
            "diameter_mm": 2 * group.radius_mm, "spacing_mm": group.spacing_mm, "mats": group.mats,
            "distribution_span_m": span, "actual_spacing_mm": span / intervals * 1000.0,
            "bar_count_per_mat": per_mat, "bar_count_per_foundation": n, "bar_count_total": n * project.count,
            "single_bar_length_m": length, "extra_length_m": group.extra_length_m,
            "total_length_per_foundation_m": total_length, "total_length_m": total_length * project.count,
            "volume_per_foundation_m3": volume, "volume_m3": volume * project.count,
            "weight_per_foundation_kg": weight, "weight_kg": weight * project.count,
        })
    bars.extend(column_bars(project))
    steel_volume = math.fsum(row["volume_per_foundation_m3"] for row in bars)
    steel_weight = math.fsum(row["weight_per_foundation_kg"] for row in bars)
    per_foundation = {
        "excavation_m3": excavation, "backfill_m3": backfill,
        "c30_m3": concrete, "c20_m3": bedding, "rebar_m3": steel_volume, "rebar_kg": steel_weight,
        "c30_footing_m3": footing_concrete, "c30_column_m3": column["column_net_volume_m3"],
    }
    totals = {key: value * project.count for key, value in per_foundation.items()}
    if not all(math.isfinite(v) for v in (*per_foundation.values(), *totals.values())):
        raise ValidationError("输入量级超出可计算范围。请核对单位和数值。")
    grouped: dict[tuple[str, float], dict[str, Any]] = {}
    sum_keys = ("bar_count_per_foundation", "bar_count_total", "total_length_per_foundation_m", "total_length_m",
                "volume_per_foundation_m3", "volume_m3", "weight_per_foundation_kg", "weight_kg")
    for row in bars:
        key = (row["grade"], row["radius_mm"])
        if key not in grouped:
            grouped[key] = {"grade": key[0], "radius_mm": key[1], "diameter_mm": 2 * key[1],
                            **{field: 0 for field in sum_keys}}
        for field in sum_keys:
            grouped[key][field] += row[field]
    benchmarks = []
    for key, (label, unit) in QUANTITIES.items():
        if key in project.benchmarks:
            reference = project.benchmarks[key]
            actual = totals[key]
            delta = actual - reference
            percentage = delta / reference * 100 if reference else None
            if percentage is not None and not math.isfinite(percentage):
                raise ValidationError(f"{label}基准过小，差异百分比超出可计算范围。请核对基准及单位。",
                                      f"benchmarks.{key}")
            benchmarks.append({"key": key, "label": label, "unit": unit, "actual": actual,
                               "reference": reference, "delta": delta,
                               "delta_percent": percentage})
    warnings = [
        "本模块按给定尺寸统计工程量，不进行承载力、配筋设计或规范符合性验算。",
        "开挖及回填采用几何净体积；未计松胀、压实、超挖和施工损耗。",
        "C30 数量不扣钢筋体积；启用的柱按完整高度计入 C30 并扣除与基础的重叠，回填只扣其地下净体积。",
        "其他地下占位体积仅扣减回填、不计入 C30；请勿再次填入本模块已计算的柱体积，以免重复扣减。",
        "钢筋按各组所选台阶的矩形整网计量；锚固、弯钩、搭接、插筋及损耗须按图另填附加长度或另行统计。",
        "各钢筋组均独立累加；同一台阶、方向重复录入会重复计量。层数只作数量倍数，布置标高需按图核对。",
    ]
    if project.cover_mm < 40:
        warnings.append("保护层小于本程序默认 40 mm，请按设计图纸及适用标准确认。")
    if not bars:
        warnings.append("未填写钢筋组；当前钢筋工程量为 0。")
    for i, row in enumerate(bars):
        spacing = row["actual_spacing_mm"]
        if spacing is not None and spacing < row["diameter_mm"] - 1e-9:
            label = row["name"] if row["step_index"] == -1 else f"第 {i+1} 组钢筋"
            warnings.append(f"{label}实际等分间距小于直径，存在重叠，请核对尺寸和间距。")
    if any(row["single_bar_length_m"] > 12 for row in bars):
        warnings.append("存在单根长度超过 12 m 的钢筋；本程序未自动计入接头搭接长度。")
    if any(g.mats > 1 for g in project.rebar_groups):
        warnings.append("多层钢筋未自动计算层间净距或马凳筋，请按图补充。")
    if project.column.enabled:
        warnings.append("柱按居中矩形截面计量；柱底埋深从自然地面向下量，完整柱高可包含地上和地下部分。与基础重叠的混凝土只计一次。")
        if not project.column.rebar_enabled:
            warnings.append("柱钢筋未启用，钢筋合计不含柱纵筋和箍筋。")
        else:
            warnings.append("柱钢筋为数量假设：纵筋按周边均匀布置或手填根数；箍筋按矩形中心线周长加附加长度。未自动计算弯曲调整、加密区、拉筋、搭接或插筋。")
            if project.column.longitudinal_count:
                warnings.append("柱纵筋采用手填根数，中心间距未用于推算根数；程序不校核手填纵筋的具体位置及净距。")
    formulas = [
        "台阶从下到上、同心叠放；X 沿长度方向，Y 沿宽度方向。",
        "C30 单基体积 = Σ(台阶长 × 宽 × 高) + 启用柱的完整体积 − 柱与台阶重叠体积，不扣钢筋体积。",
        "C20 单基体积 = (底级长 + 2×每侧外伸) × (底级宽 + 2×每侧外伸) × 垫层厚度。",
        "基坑底长 a = 垫层长 + 2×工作面；底宽 b = 垫层宽 + 2×工作面。",
        "开挖深度 H 从原地面量至垫层底；放坡 m 为水平距离/竖直距离；坑顶长宽分别为 a+2mH、b+2mH。",
        "单基开挖 = a·b·H + m·(a+b)·H² + (4/3)·m²·H³（矩形基坑沿高度积分的精确式）。",
        "单基净回填 = 开挖 − 台阶基础体积 − 柱地下净体积 − C20 垫层 − 其他地下占位体积；柱地上部分不扣回填。",
        "钢筋 r = 输入半径(mm)/1000；s = 中心间距(mm)/1000；c = 保护层(mm)/1000。",
        "每层根数 N = ceil[(横向尺寸 − 2(c+r))/s] + 1；两端设筋，实际等分间距不大于输入值。",
        "单根长度 ℓ = 顺筋方向尺寸 − 2c + 每根附加长度；单基总长 = N×层数×ℓ。",
        "单基钢筋体积 = Σ(πr²×单基总长)；重量 = 钢筋体积×密度（默认 7850 kg/m³）。",
        "工程合计 = 单基数量×基础个数；钢筋表及基准比较均采用工程合计。基准为 0 时不计算百分比。",
    ]
    if project.column.enabled:
        formulas.extend([
            "柱底深度 D 以自然地面为 0、向下为正；柱顶深度 = D − 完整柱高。柱可穿入基础，但柱底不得低于基础底面。",
            "柱与每级台阶的重叠高度按两者竖向深度区间的交集求和；重叠体积 = 柱截面积×重叠高度。",
            "柱地下高度 = min(完整柱高, max(0,D))；地下净柱体积 = 柱截面积×(地下高度−重叠高度)。",
        ])
        if project.column.rebar_enabled:
            formulas.extend([
                "柱纵筋中心内缩 q = 柱保护层 + 箍筋直径 + 纵筋半径；轴向边长 A=L−2q，B=W−2q。",
                "自动柱纵筋根数 = 2×ceil(A/纵筋间距) + 2×ceil(B/纵筋间距)，每边至少 1 个间隔，角筋只计一次；手填根数非 0 时直接采用。",
                "柱纵筋单根长度 = 完整柱高 − 2×柱保护层 + 纵筋每根附加长度；锚固及插筋增量按图填入。",
                "箍筋根数 = ceil[(柱高−2(保护层+箍筋半径))/箍筋间距]+1。",
                "单个矩形箍筋长度 = 2×[(柱长−2(保护层+箍筋半径))+(柱宽−2(保护层+箍筋半径))]+每根附加长度；未自动作弯曲调整。",
            ])
    geometry = {
        "bedding_length_m": bed_l, "bedding_width_m": bed_w,
        "bedding_height_m": project.bedding_height_m,
        "pit_bottom_length_m": a, "pit_bottom_width_m": b,
        "pit_top_length_m": a + 2 * slope * h, "pit_top_width_m": b + 2 * slope * h,
        "excavation_depth_m": h, "slope_ratio": slope,
        "footing_height_m": math.fsum(step.height_m for step in project.steps),
        "footing_top_depth_m": h - project.bedding_height_m - math.fsum(step.height_m for step in project.steps),
        "other_buried_volume_per_foundation_m3": project.other_buried_volume_m3,
        "step_volumes_m3": [s.length_m * s.width_m * s.height_m for s in project.steps],
        "footing_concrete_m3": footing_concrete, "buried_concrete_m3": buried_concrete,
        **column,
    }
    if not all(math.isfinite(value) for value in geometry.values() if isinstance(value, (int, float))):
        raise ValidationError("几何尺寸超出可计算范围。请核对单位和数值。")
    return CalculationResult(project.foundation_type, project.count, per_foundation, totals, bars,
                             [grouped[key] for key in sorted(grouped)], benchmarks, geometry, warnings, formulas)
