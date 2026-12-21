"""Versioned, JSON-serializable input models shared by UI and calculators.

All geometric dimensions are metres, except the explicitly named millimetre
reinforcement fields. Rebar input is RADIUS, never diameter.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, field, fields
import math
from typing import Any


class ValidationError(ValueError):
    """Actionable input errors suitable for presenting directly in the UI."""

    def __init__(self, errors: list[str] | str, field: str | None = None):
        self.errors = [errors] if isinstance(errors, str) else errors
        self.field = field or getattr(errors, "first_field", None)
        super().__init__("\n".join(self.errors))


class InputIssues(list[str]):
    """Keep the first failing field with an ordered list of user-facing errors."""

    first_field: str | None = None

    def at(self, field: str, message: str) -> None:
        if not self:
            self.first_field = field
        self.append(message)


@dataclass
class Step:
    length_m: float
    width_m: float
    height_m: float


@dataclass
class RebarGroup:
    step_index: int = 0
    direction: str = "X"
    radius_mm: float = 6.0
    spacing_mm: float = 150.0
    mats: int = 1
    grade: str = "HRB400"
    extra_length_m: float = 0.0
    name: str = ""


@dataclass
class Column:
    """Centered rectangular column; depths are positive below natural grade."""
    enabled: bool = False
    length_m: float = 0.6
    width_m: float = 0.6
    height_m: float = 1.2
    bottom_depth_m: float = 0.65
    rebar_enabled: bool = False
    cover_mm: float = 40.0
    longitudinal_radius_mm: float = 8.0
    longitudinal_spacing_mm: float = 200.0
    longitudinal_count: int = 0
    longitudinal_extra_length_m: float = 0.0
    tie_radius_mm: float = 4.0
    tie_spacing_mm: float = 150.0
    tie_extra_length_m: float = 0.0
    longitudinal_grade: str = "HRB400"
    tie_grade: str = "HPB300"


@dataclass
class Project:
    name: str = "示例工程"
    foundation_type: str = "spread_footing"
    count: int = 1
    steps: list[Step] = field(default_factory=list)
    bedding_extension_m: float = 0.1
    bedding_height_m: float = 0.1
    excavation_depth_m: float = 1.8
    working_space_m: float = 0.3
    slope_ratio: float = 0.33
    other_buried_volume_m3: float = 0.0
    cover_mm: float = 40.0
    steel_density_kg_m3: float = 7850.0
    rebar_groups: list[RebarGroup] = field(default_factory=list)
    benchmarks: dict[str, float] = field(default_factory=dict)
    column: Column = field(default_factory=Column)

    def to_dict(self) -> dict[str, Any]:
        """Return a document without machine-local paths or executable content."""
        return {"schema_version": 1, **asdict(self)}

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Project:
        """Parse strict version-1 documents; numeric strings are not accepted.

        Validation of geometry takes place in the selected calculator so that
        future foundation types may use different geometric constraints.
        """
        errors: list[str] = []
        if not isinstance(data, dict):
            raise ValidationError("工程文件顶层必须为 JSON 对象。")
        version = data.get("schema_version", 1)
        if type(version) is not int or version != 1:
            raise ValidationError("不支持此工程文件版本（目前支持 schema_version = 1）。")
        allowed = {f.name for f in fields(cls)} | {"schema_version"}
        unknown = set(data) - allowed
        if unknown:
            errors.append("工程文件含未知字段：" + "、".join(sorted(map(str, unknown))))
        raw = {k: v for k, v in data.items() if k in allowed and k != "schema_version"}
        for key in ("name", "foundation_type"):
            if key in raw and not isinstance(raw[key], str):
                errors.append(f"{key} 必须为文本。")
        if "count" in raw and type(raw["count"]) is not int:
            errors.append("基础数量 count 必须为整数。")
        numeric = (
            "bedding_extension_m", "bedding_height_m", "excavation_depth_m",
            "working_space_m", "slope_ratio", "other_buried_volume_m3",
            "cover_mm", "steel_density_kg_m3",
        )
        for key in numeric:
            if key in raw and not is_number(raw[key]):
                errors.append(f"{key} 必须为有限数值。")
        column_data = raw.get("column", {})
        parsed_column = Column()
        if not isinstance(column_data, dict):
            errors.append("柱 column 必须为对象。")
        elif _check_keys(column_data, Column, "柱", errors):
            for key, value in column_data.items():
                if key in ("enabled", "rebar_enabled"):
                    if type(value) is not bool:
                        errors.append(f"柱 {key} 必须为布尔值。")
                elif key == "longitudinal_count":
                    if type(value) is not int:
                        errors.append("柱纵筋根数必须为整数。")
                elif key in ("longitudinal_grade", "tie_grade"):
                    if not isinstance(value, str):
                        errors.append(f"柱 {key} 必须为文本。")
                elif not is_number(value):
                    errors.append(f"柱 {key} 必须为有限数值。")
            parsed_column = Column(**column_data)
        parsed_steps = []
        for i, item in enumerate(_object_list(raw.get("steps", []), "台阶", errors)):
            if not _check_keys(item, Step, f"第 {i + 1} 级台阶", errors):
                continue
            if any(k not in item for k in ("length_m", "width_m", "height_m")):
                errors.append(f"第 {i + 1} 级台阶缺少长、宽或高度。")
            elif not all(is_number(item[k]) for k in ("length_m", "width_m", "height_m")):
                errors.append(f"第 {i + 1} 级台阶尺寸必须为有限数值。")
            else:
                parsed_steps.append(Step(**item))
        parsed_rebar = []
        for i, item in enumerate(_object_list(raw.get("rebar_groups", []), "钢筋组", errors)):
            label = f"第 {i + 1} 组钢筋"
            if not _check_keys(item, RebarGroup, label, errors):
                continue
            valid = True
            for key in ("step_index", "mats"):
                if key in item and type(item[key]) is not int:
                    errors.append(f"{label} {key} 必须为整数。")
                    valid = False
            for key in ("radius_mm", "spacing_mm", "extra_length_m"):
                if key in item and not is_number(item[key]):
                    errors.append(f"{label} {key} 必须为有限数值。")
                    valid = False
            for key in ("direction", "grade", "name"):
                if key in item and not isinstance(item[key], str):
                    errors.append(f"{label} {key} 必须为文本。")
                    valid = False
            if valid:
                parsed_rebar.append(RebarGroup(**item))
        reference = raw.get("benchmarks", {})
        benchmark_keys = {"excavation_m3", "backfill_m3", "c30_m3", "c20_m3", "rebar_kg"}
        if not isinstance(reference, dict):
            errors.append("基准数量 benchmarks 必须为对象。")
        else:
            for key, value in reference.items():
                if key not in benchmark_keys:
                    errors.append(f"不支持的基准项目：{key}。")
                elif not is_number(value) or value < 0:
                    errors.append(f"基准 {key} 必须为大于等于 0 的有限数值。")
        if errors:
            raise ValidationError(errors)
        raw["steps"] = parsed_steps
        raw["rebar_groups"] = parsed_rebar
        raw["column"] = parsed_column
        return cls(**raw)


def is_number(value: Any) -> bool:
    """Reject bool (a Python int subclass), strings, NaN and infinities."""
    if type(value) not in (int, float):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def _object_list(value: Any, label: str, errors: list[str]) -> list[dict[str, Any]]:
    if not isinstance(value, list):
        errors.append(f"{label}必须为列表。")
        return []
    objects = []
    for i, item in enumerate(value):
        if not isinstance(item, dict):
            errors.append(f"第 {i + 1} 个{label}必须为对象。")
        else:
            objects.append(item)
    return objects


def _check_keys(item: dict[str, Any], cls: type, label: str, errors: list[str]) -> bool:
    unknown = set(item) - {f.name for f in fields(cls)}
    if unknown:
        errors.append(f"{label}含未知字段：" + "、".join(sorted(map(str, unknown))))
        return False
    return True


def default_project() -> Project:
    return Project(
        steps=[Step(3.0, 3.0, 0.4), Step(2.4, 2.4, 0.35), Step(1.8, 1.8, 0.3)],
        rebar_groups=[RebarGroup(name="底板 X 向"), RebarGroup(direction="Y", name="底板 Y 向")],
    )


@dataclass
class CalculationResult:
    foundation_type: str
    count: int
    per_foundation: dict[str, float]
    totals: dict[str, float]
    bars: list[dict[str, Any]]
    steel_schedule: list[dict[str, Any]]
    benchmarks: list[dict[str, Any]]
    geometry: dict[str, Any]
    warnings: list[str]
    formulas: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)
