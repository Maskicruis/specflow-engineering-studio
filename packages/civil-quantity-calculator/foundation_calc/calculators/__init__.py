"""Calculator registry: add a foundation type without changing the UI formula code."""
from __future__ import annotations

from collections.abc import Callable

from foundation_calc.models import CalculationResult, Project, ValidationError

Calculator = Callable[[Project], CalculationResult]
_registry: dict[str, tuple[str, Calculator]] = {}
_planned = {
    "sloped_footing": "坡形独立基础",
    "cup": "杯口基础",
    "strip": "条形基础",
    "combined": "联合基础",
    "raft": "筏板基础",
    "pile": "桩基础与承台",
    "box": "箱形基础",
    "caisson": "沉井基础",
    "equipment": "设备基础",
}
_scope = {
    "sloped_footing": "底板、坡面顶底尺寸、坡高与柱墩",
    "cup": "杯口上口、下口、深度及底板",
    "strip": "分段长度、截面及交接处重叠",
    "combined": "柱位、联合底板轮廓及变截面",
    "raft": "筏板边界、板厚、加厚区与洞口",
    "pile": "桩径、桩长、桩数与承台尺寸",
    "box": "顶底板、内外墙和空腔",
    "caisson": "井壁、刃脚、隔墙和封底",
    "equipment": "设备底座、预留孔和二次灌浆",
}


def register_calculator(type_id: str, label: str, calculator: Calculator) -> None:
    if not type_id or not label or not callable(calculator):
        raise ValueError("Calculator needs an identifier, display label and callable.")
    if type_id in _registry:
        raise ValueError(f"Calculator already registered: {type_id}")
    _registry[type_id] = (label, calculator)


def available_calculators() -> dict[str, str]:
    return {key: label for key, (label, _) in _registry.items()}


def foundation_types() -> list[dict]:
    """A registered implementation automatically replaces its reserved entry."""
    labels = available_calculators()
    for key, label in _planned.items():
        labels.setdefault(key, label)
    return [{"id": key, "label": label, "available": key in _registry, "scope": _scope.get(key, "")}
            for key, label in labels.items()]


def calculate(project: Project) -> CalculationResult:
    if not isinstance(project, Project):
        raise ValidationError("请提供有效的工程 Project。")
    entry = _registry.get(project.foundation_type)
    if entry is None:
        label = _planned.get(project.foundation_type, project.foundation_type)
        raise ValidationError(f"尚未实现此基础类型：{label}。请切回扩展基础。", "foundation_type")
    return entry[1](project)


calculate_project = calculate

from foundation_calc.calculators.spread_footing import calculate_spread_footing

register_calculator("spread_footing", "扩展基础（矩形台阶式）", calculate_spread_footing)
