"""Quantity overview and audit tables, all driven by one calculation result."""
from __future__ import annotations

import tkinter as tk
from tkinter import ttk

from .controls import FONT, INK, MUTED, NAVY, PALE, TEAL, WHITE, fmt, heading, note, rows, separator, table
from .editor import SUMMARY


class Overview(tk.Frame):
    def __init__(self, parent, copy):
        super().__init__(parent, bg=WHITE, padx=15, pady=12)
        bar = heading(self, "工程量汇总")
        self.copy_btn = ttk.Button(bar, text="复制表格", style="Small.TButton", command=copy)
        self.copy_btn.pack(side="right")
        self.cells = {}
        self._compact = False
        self._row_labels = []
        parent.bind("<Configure>", self._resize, add="+")
        panel = tk.Frame(self, bg=WHITE)
        panel.pack(fill="x")
        panel.columnconfigure(0, weight=1)
        panel.columnconfigure(1, weight=2)
        panel.columnconfigure(2, weight=3)
        for j, title in enumerate(("分项 / 单位", "单座", "合计")):
            label = tk.Label(panel, text=title, anchor="e" if j else "w", font=(FONT, 9),
                             fg=MUTED, bg="#edf4f8", padx=8, pady=5)
            label.grid(row=0, column=j, sticky="nsew")
            if j == 2:
                self.total_title = label
        for i, (key, title, unit) in enumerate(SUMMARY, 1):
            color = PALE if key == "rebar_kg" else (WHITE if i % 2 else "#f7fafc")
            label = tk.Label(panel, text=f"{title}  {unit}", anchor="w", font=(FONT, 9),
                             bg=color, fg=INK, padx=8, pady=6)
            label.grid(row=i, column=0, sticky="nsew")
            self._row_labels.append(label)
            pair = []
            for j in (1, 2):
                cell = tk.Label(panel, text="—", anchor="e", padx=8, bg=color,
                                foreground=(TEAL if key == "rebar_kg" else NAVY) if j == 2 else MUTED,
                                font=("Segoe UI", 12, "bold") if j == 2 else ("Segoe UI", 10))
                cell.grid(row=i, column=j, sticky="nsew")
                pair.append(cell)
            self.cells[key] = pair
            self._row_labels.extend(pair)

    def _resize(self, event):
        compact = event.height < 575
        if self._compact != compact:
            self._compact = compact
            self.configure(pady=6 if compact else 12)
            for label in self._row_labels:
                label.configure(pady=1 if compact else 6)

    def render(self, result):
        self.total_title.configure(text=f"合计 · {result.count} 座" if result else "合计")
        self.copy_btn.state(["!disabled" if result else "disabled"])
        for key, (one, total) in self.cells.items():
            places = 6 if key == "rebar_m3" else 3
            one.configure(text=fmt(result.per_foundation[key], places) if result else "—")
            total.configure(text=fmt(result.totals[key], places) if result else "—")


class Details:
    def __init__(self, parent, guide):
        heading(parent, "混凝土与土方", "单位 m³")
        self.concrete = table(parent, [("分项", 150), ("单座", 95), ("全部基础", 100)])
        self.deduction = note(parent)
        separator(parent)
        heading(parent, "钢筋明细", "按钢筋组统计，数量为全部基础合计")
        self.bars = table(parent, [("钢筋组", 90), ("位置", 54), ("方向", 48), ("直径 mm", 72),
                                   ("总根数", 60), ("单长 m", 64), ("总长 m", 70), ("重量 kg", 76),
                                   ("体积 m³", 86), ("实际间距 mm", 100)])
        separator(parent)
        heading(parent, "按牌号与规格汇总")
        self.steel = table(parent, [("钢筋牌号", 82), ("半径 mm", 74), ("直径 mm", 74), ("总根数", 65),
                                    ("总长 m", 70), ("体积 m³", 86), ("重量 kg", 80)])
        self.note = note(parent)
        heading(guide, "快速上手")
        note(guide, "先填写基础尺寸和开挖参数。需要柱时，在“柱与柱筋”中勾选柱和柱筋。基础钢筋可按台阶分组编辑。"
                    "修改后自动计算，可切换 X / Y 剖面和平面图，或复制汇总到表格软件。")
        note(guide, "Ctrl+N 新建　Ctrl+O 打开　Ctrl+S 保存　Ctrl+Shift+S 另存为\n"
                    "Ctrl+Z 撤销　Ctrl+Y 重做　Ctrl+E 导出 CSV　Ctrl+Enter 复核输入")
        separator(guide)
        heading(guide, "计量范围")
        note(guide, "按同心矩形台阶、独立基坑及可选的居中柱统计。相交基坑需另行核算。柱高包含地下和地上段。"
                    "基础保护层默认 40 mm，钢筋密度默认 7850 kg/m³，可按图纸调整。")
        self.warnings = note(guide)
        separator(guide)
        heading(guide, "计算公式", "按当前配置显示")
        self.formulas = note(guide)

    def render(self, project, result):
        if not result:
            for tree in (self.concrete, self.bars, self.steel):
                rows(tree, [])
            for label in (self.deduction, self.note, self.warnings, self.formulas):
                label.configure(text="修正输入后显示本次计算内容。")
            return
        g = result.geometry
        volumes = [(f"台阶 {i+1} · C30", v) for i, v in enumerate(g["step_volumes_m3"])]
        volumes.append(("台阶小计", g["footing_concrete_m3"]))
        if project.column.enabled:
            volumes.extend([("柱地下净增", g["column_buried_net_volume_m3"]),
                            ("柱地上净增", g["column_above_grade_volume_m3"])])
        volumes.extend((title, result.per_foundation[key]) for key, title in (
            ("c30_m3", "C30 合计"), ("c20_m3", "C20 垫层"), ("excavation_m3", "开挖"), ("backfill_m3", "净回填")))
        rows(self.concrete, [(title, fmt(v), fmt(v * project.count)) for title, v in volumes], limit=11)
        p = result.per_foundation
        self.deduction.configure(
            text=f"单座回填 = 开挖 {fmt(p['excavation_m3'])} − 地下 C30 {fmt(g['buried_concrete_m3'])} "
                 f"− 垫层 {fmt(p['c20_m3'])} − 其他埋置物 {fmt(project.other_buried_volume_m3)} m³。"
                 + (f"已扣除柱与基础重叠的 {fmt(g['column_overlap_m3'])} m³。" if g["column_overlap_m3"] else ""))
        rows(self.bars, [(b["name"], "柱" if b["step_index"] < 0 else f"第 {b['step_index']+1} 级",
                          b["direction"], f"{b['diameter_mm']:g}", b["bar_count_total"], fmt(b["single_bar_length_m"]),
                          fmt(b["total_length_m"]), fmt(b["weight_kg"]), fmt(b["volume_m3"], 6),
                          fmt(b["actual_spacing_mm"], 2)) for b in result.bars])
        rows(self.steel, [(b["grade"], f"{b['radius_mm']:g}", f"{b['diameter_mm']:g}", b["bar_count_total"],
                           fmt(b["total_length_m"]), fmt(b["volume_m3"], 6), fmt(b["weight_kg"]))
                          for b in result.steel_schedule])
        self.note.configure(text="选中一行按 Ctrl+C 可复制。计算保留原始精度，显示值经四舍五入。"
                            if result.bars else "未配置钢筋，钢筋合计为 0。")
        self.warnings.configure(text="\n\n".join(result.warnings))
        self.formulas.configure(text="\n\n".join(f"{i+1}.  {s}" for i, s in enumerate(result.formulas)))
