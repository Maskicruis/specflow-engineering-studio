"""Editable, possibly incomplete values. Only validated Projects reach disk."""
from __future__ import annotations

from copy import deepcopy
from dataclasses import asdict
import math
import re
from time import monotonic

from .models import Column, InputIssues, Project, RebarGroup, ValidationError

METRICS = (
    ("excavation_m3", "土方开挖", "m³"),
    ("backfill_m3", "净回填", "m³"),
    ("c30_m3", "C30 基础与柱", "m³"),
    ("c20_m3", "C20 垫层", "m³"),
    ("rebar_kg", "钢筋重量", "kg"),
)
SUMMARY = (*METRICS, ("rebar_m3", "钢筋体积", "m³"))
_INTEGER_FIELDS = {"count", "step_index", "longitudinal_count", "mats"}
_TEXT_FIELDS = {"name", "foundation_type", "direction", "grade", "longitudinal_grade", "tie_grade"}
_COLUMN_DIMS = {"length_m", "width_m", "height_m", "bottom_depth_m"}
_TRANSLATION = str.maketrans("０１２３４５６７８９．－＋", "0123456789.-+")


def _display(value):
    if isinstance(value, bool):
        return value
    return str(value)


def group_form(group: RebarGroup) -> dict:
    values = {k: _display(v) for k, v in asdict(group).items()}
    values["step_index"] = str(group.step_index + 1)
    return values


def project_form(project: Project) -> dict:
    data = project.to_dict()
    for key in ("schema_version", "column", "steps", "rebar_groups", "benchmarks"):
        del data[key]
    data = {key: _display(value) for key, value in data.items()}
    data["column"] = {key: _display(v) for key, v in asdict(project.column).items()}
    data["steps"] = [{key: _display(v) for key, v in asdict(s).items()} for s in project.steps]
    data["rebar_groups"] = [group_form(g) for g in project.rebar_groups]
    data["benchmarks"] = {key: str(project.benchmarks.get(key, "")) for key, _, _ in METRICS}
    # Existing enabled columns keep exactly the depth supplied by the project.
    data["follow_top"] = (not project.column.enabled and
                          math.isclose(project.column.bottom_depth_m, Column().bottom_depth_m))
    return data


def _resolve(data, path):
    *components, key = path.split(".")
    for part in components:
        data = data[int(part) if isinstance(data, list) else part]
    return data, key


def get_value(data, path):
    obj, key = _resolve(data, path)
    return obj[key]


def put_value(data, path, value):
    obj, key = _resolve(data, path)
    obj[key] = value


def number(value, *, integer=False):
    text = str(value).strip().translate(_TRANSLATION)
    if "_" in text:
        raise ValueError
    result = int(text) if integer else float(text)
    if not math.isfinite(result):
        raise ValueError
    return result


def top_depth(data) -> float:
    depth = math.fsum([number(data["excavation_depth_m"]), -number(data["bedding_height_m"]),
                       *(-number(step["height_m"]) for step in data["steps"])])
    return 0.0 if abs(depth) < 1e-10 else float(f"{depth:.15g}")


def read_form(data, labels=None) -> Project:
    """Parse active inputs with field-specific feedback. Never use stale totals."""
    issues = InputIssues()
    labels = labels or {}

    def parse(key, raw, prefix="", inactive=False):
        if key in _TEXT_FIELDS:
            return raw.strip()
        if isinstance(raw, bool):
            return raw
        try:
            value = number(raw, integer=key in _INTEGER_FIELDS)
            return value - 1 if key == "step_index" else value
        except (ValueError, OverflowError):
            if inactive:
                return getattr(Column(), key)
            path = prefix + key
            label = labels.get(path, path)
            kind = "整数" if key in _INTEGER_FIELDS else "数值"
            issues.at(path, f"{label}需要填写有效{kind}。")
            return 0

    parsed = {key: parse(key, raw) for key, raw in data.items()
              if key not in {"steps", "rebar_groups", "column", "benchmarks", "follow_top"}}
    for section in ("steps", "rebar_groups"):
        parsed[section] = [
            {key: parse(key, raw, f"{section}.{i}.") for key, raw in row.items()}
            for i, row in enumerate(data[section])
        ]
    col = data["column"]
    parsed["column"] = {}
    for key, raw in col.items():
        inactive = not col["enabled"] or (key not in _COLUMN_DIMS and not col["rebar_enabled"])
        if key == "bottom_depth_m" and col["enabled"] and data["follow_top"]:
            if not issues:
                try:
                    raw = max(0.0, top_depth(data))
                except (ValueError, OverflowError):
                    issues.at("excavation_depth_m", "请核对开挖深度、台阶与垫层高度。")
            inactive = True
        parsed["column"][key] = parse(key, raw, "column.", inactive)
    parsed["benchmarks"] = {}
    for key, title, _ in METRICS:
        raw = data["benchmarks"][key]
        if raw.strip():
            value = parse(key, raw, "benchmarks.")
            if value < 0:
                issues.at("benchmarks."+key, f"{title}基准值须大于等于 0。留空可跳过该项。")
            parsed["benchmarks"][key] = value
    if issues:
        raise ValidationError(issues)
    return Project.from_dict(parsed)


def filename(name):
    """Use a safe project-specific file stem in the Windows file dialogs."""
    stem = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", name).strip(" .")[:80].rstrip(" .")
    if re.fullmatch(r"(?i)(con|prn|aux|nul|com\d|lpt\d)(\..*)?", stem):
        stem = "_" + stem
    return stem or "扩展基础"


class History:
    """Coalesce continuous typing in one field. Group structural edits as one action."""

    def __init__(self, project):
        self.data = project_form(project)
        self.undo_stack = []
        self.redo_stack = []
        self.saved = deepcopy(self.data)
        self.finish_typing()

    def finish_typing(self):
        self._field = None
        self._when = 0

    def mark_saved(self):
        self.saved = deepcopy(self.data)
        self.finish_typing()

    @property
    def dirty(self):
        return self.saved != self.data

    def before_edit(self, field=None):
        now = monotonic()
        if not field or field != self._field or now - self._when > 1.0:
            self.undo_stack.append(deepcopy(self.data))
            del self.undo_stack[:-50]
        self.redo_stack.clear()
        self._field, self._when = field, now

    def set(self, field, value):
        if get_value(self.data, field) != value:
            self.before_edit(field)
            put_value(self.data, field, value)
            return True
        return False

    def move(self, redo=False):
        source, target = (self.redo_stack, self.undo_stack) if redo else (self.undo_stack, self.redo_stack)
        if not source:
            return False
        self.finish_typing()
        target.append(self.data)
        self.data = source.pop()
        return True
