"""One bounded JSON request on stdin, one UTF-8 response on stdout.

SpecFlow embeds this as an isolated command-line worker. It never accepts file
paths, opens projects, starts the UI or invokes the installer/updater.
"""
from __future__ import annotations

from dataclasses import asdict
import json
from pathlib import Path
import sys

if __name__ == "__main__" and not getattr(sys, "frozen", False):
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from foundation_calc import __version__
from foundation_calc.calculators import calculate, foundation_types
from foundation_calc.editor import top_depth
from foundation_calc.models import Project, RebarGroup, ValidationError, default_project
from foundation_calc.storage import csv_text


def handle(request):
    if not isinstance(request, dict):
        raise ValidationError("无效的工程请求。")
    if request.get("op") == "catalog":
        return {"version": __version__, "types": foundation_types(), "example": default_project().to_dict(),
                "newGroup": asdict(RebarGroup())}
    if request.get("op") not in ("calculate", "report"):
        raise ValidationError("仅支持查询类型、计算和导出。")
    source = request.get("project")
    if not isinstance(source, dict):
        raise ValidationError("缺少工程数据。")
    for key, limit in (("steps", 10), ("rebar_groups", 500)):
        if isinstance(source.get(key), list) and len(source[key]) > limit:
            raise ValidationError(f"超过工作台单次计算上限（{limit} 项）。", key)
    project = Project.from_dict(source)
    if project.column.enabled and request.get("followTop") is True:
        project.column.bottom_depth_m = max(0.0, top_depth(project.to_dict()))
    result = calculate(project)
    if request["op"] == "report":
        return {"csv": csv_text(project)}
    return {"project": project.to_dict(), "result": result.to_dict()}


def main():
    try:
        raw = sys.stdin.buffer.read(2_097_153)
        if len(raw) > 2_097_152:
            raise ValidationError("工程超过 2 MB。")
        payload = handle(json.loads(raw.decode("utf-8-sig")))
        value = json.dumps({"ok": True, "data": payload}, ensure_ascii=True, allow_nan=False)
    except ValidationError as exc:
        value = json.dumps({"ok": False, "field": exc.field, "message": exc.errors[0][:500]})
    except (ValueError, ArithmeticError, RecursionError):
        value = json.dumps({"ok": False, "message": "请检查工程格式、单位与数值范围。"})
    sys.stdout.buffer.write(value.encode("utf-8"))


if __name__ == "__main__":
    main()
