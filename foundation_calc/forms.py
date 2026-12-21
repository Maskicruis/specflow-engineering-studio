"""Data entry for rectangular spread footings and their associated columns."""
from __future__ import annotations

from collections import Counter
from copy import deepcopy
import tkinter as tk
from tkinter import ttk

from .calculators import available_calculators, foundation_types
from .controls import BAD, FONT, MUTED, TEAL, fmt, heading, note, separator
from .editor import METRICS, get_value, group_form, number, top_depth
from .models import RebarGroup


class Forms:
    """Bind entries directly to the current draft, including partial rebar edits."""

    def __init__(self, app):
        self.app = app
        self.fields, self.variables, self.labels, self.pages = {}, {}, {}, {}
        self.step_values, self.rebar_notes, self.benchmark_rows = [], [], {}
        self._syncing = False
        self._traces = []
        for page, builder in zip(app.input_pages, (self._parameters, self._column, self._steel, self._benchmark)):
            self.page = page
            for widget in page.body.winfo_children():
                widget.destroy()
            builder(page.body)
        self.sync_column()

    @property
    def data(self):
        return self.app.history.data

    def _bind(self, path, widget, var, label):
        self.fields[path] = widget
        self.variables[path] = var
        self.labels[path] = label
        self.pages[path] = self.page
        widget.bind("<FocusIn>", lambda e, p=self.page: p.reveal(e.widget), add="+")
        widget.bind("<FocusOut>", lambda _: self.app.history.finish_typing(), add="+")
        token = var.trace_add("write", lambda *_: self._edit(path, var.get()))
        self._traces.append((var, token))

    def detach(self):
        for var, token in self._traces:
            var.trace_remove("write", token)
        self._traces.clear()

    def same_layout(self):
        return (len(self.step_values) == len(self.data["steps"]) and
                len(self.rebar_notes) == len(self.data["rebar_groups"]))

    def restore(self):
        """Update only changed values after undo, redo or a benchmark snapshot."""
        self._syncing = True
        try:
            for path, var in self.variables.items():
                value = get_value(self.data, path)
                if path == "foundation_type":
                    value = self._type_labels[value]
                if var.get() != value:
                    var.set(value)
        finally:
            self._syncing = False
        for key, _, _ in METRICS:
            self._show_reference("benchmarks." + key)
        self.sync_column()

    def _show_reference(self, path, full=False):
        # Retain the exact value for comparison and saving, even after a focus change.
        raw = get_value(self.data, path)
        text = raw
        if not full and len(raw) > 10:
            try:
                text = f"{number(raw):.9g}"
            except (OverflowError, ValueError):
                pass
        if self.variables[path].get() != text:
            self._syncing = True
            try:
                self.variables[path].set(text)
            finally:
                self._syncing = False

    def _edit(self, path, value):
        if self._syncing:
            return
        if path == "foundation_type":
            value = self._types[value]
            self.app.history.finish_typing()
        if not self.app.history.set(path, value):
            return
        if path == "follow_top" and not value:
            self.data["column"]["bottom_depth_m"] = self.variables["column.bottom_depth_m"].get()
        if path in ("column.enabled", "column.rebar_enabled", "follow_top"):
            self.app.history.finish_typing()
            self.sync_column()
        elif self.data["follow_top"] and (path in ("excavation_depth_m", "bedding_height_m")
                                            or path.startswith("steps.") and path.endswith(".height_m")):
            self._show_depth()
        self.app.changed()

    def _entry(self, parent, path, label, choices=None):
        value = get_value(self.data, path)
        if path == "foundation_type":
            value = self._type_labels[value]
        var = tk.StringVar(value=value)
        if choices:
            widget = ttk.Combobox(parent, textvariable=var, state="readonly", values=choices, width=5)
            widget.bind("<MouseWheel>", self.app.wheel)
        else:
            widget = ttk.Entry(parent, textvariable=var, width=5)
        self._bind(path, widget, var, label)
        if path.startswith("benchmarks."):
            self._show_reference(path)
            widget.bind("<FocusIn>", lambda _: self._show_reference(path, True), add="+")
            widget.bind("<FocusOut>", lambda _: self._show_reference(path), add="+")
        return widget

    def _check(self, parent, path, label):
        var = tk.BooleanVar(value=get_value(self.data, path))
        widget = ttk.Checkbutton(parent, text=label, variable=var)
        self._bind(path, widget, var, label)
        return widget

    def _grid(self, parent, fields, columns=3, prefix="", context="", weights=None):
        frame = ttk.Frame(parent)
        frame.pack(fill="x")
        for i in range(columns):
            frame.columnconfigure(i, weight=weights[i] if weights else 1, uniform="fields")
        for i, (key, label, *extra) in enumerate(fields):
            x = i % columns
            cell = ttk.Frame(frame)
            cell.grid(row=i//columns, column=x, sticky="ew", padx=(0 if x == 0 else 6,
                      0 if x == columns-1 else 6), pady=(0, 9))
            ttk.Label(cell, text=label, style="Sub.TLabel").pack(anchor="w", pady=(0, 3))
            self._entry(cell, prefix+key, context+label, *extra).pack(fill="x")

    def _toggle_catalog(self):
        if self.catalog_items.winfo_manager():
            self.catalog_items.pack_forget()
        else:
            self.catalog_items.pack(fill="x", pady=(6, 0))
        marker = "▴" if self.catalog_items.winfo_manager() else "▾"
        self.catalog_btn.configure(text=self.catalog_btn.cget("text")[:-1] + marker)

    def show_type(self):
        active = self.data["foundation_type"] in available_calculators()
        for page in self.app.pages[1:5]:
            self.app.notebook.tab(page, state="normal" if active else "disabled")
        if active:
            self.reserved.pack_forget()
            self.spread.pack(fill="x")
        else:
            self.spread.pack_forget()
            item = self._catalog[self.data["foundation_type"]]
            self.reserved_label.configure(text=f"{item['label']} · 预留     {item['scope']}")
            self.reserved.pack(fill="x", pady=20)
        return active

    def _parameters(self, parent):
        self._catalog = {t["id"]: t for t in foundation_types()}
        self._type_labels = {t["id"]: t["label"] + ("" if t["available"] else "（预留）")
                             for t in self._catalog.values()}
        self._types = {v: k for k, v in self._type_labels.items()}
        self._grid(parent, [("name", "工程名称"), ("foundation_type", "基础类型", list(self._types)),
                            ("count", "同型基础数量 / 座")], weights=(34, 39, 27))
        panel = ttk.Frame(parent)
        panel.pack(fill="x")
        self.catalog_items = ttk.Frame(panel)
        self.catalog_items.columnconfigure((0, 1), weight=1, uniform="type")
        reserved = sum(not t["available"] for t in self._catalog.values())
        self.catalog_btn = ttk.Button(panel, style="Small.TButton", command=self._toggle_catalog,
                                      text=f"基础类型目录   ·   {len(self._catalog)-reserved} 项可算   /   {reserved} 项预留    ▾")
        self.catalog_btn.pack(anchor="w")
        for i, label in enumerate(self._type_labels.values()):
            ttk.Radiobutton(self.catalog_items, text=label, value=label, style="View.TRadiobutton",
                            variable=self.variables["foundation_type"]).grid(row=i//2, column=i%2, sticky="ew")
        ttk.Label(self.catalog_items, text="总图工程量估算（预留）  ·  后续接入图纸识别和分专业复核",
                  style="Sub.TLabel").grid(row=(len(self._catalog)+1)//2, columnspan=2, sticky="w", pady=6)
        self.reserved = ttk.Frame(parent)
        self.reserved_label = ttk.Label(self.reserved, style="Head.TLabel", wraplength=445)
        self.reserved_label.pack(anchor="w")
        note(self.reserved, "已保留当前扩展基础的输入。该类型的尺寸、计算公式与配筋规则将在后续版本单独接入。")
        ttk.Button(self.reserved, text="返回扩展基础", style="Primary.TButton",
                   command=lambda: self.variables["foundation_type"].set(self._type_labels["spread_footing"])).pack(anchor="w")
        self.spread = parent = ttk.Frame(parent)
        separator(parent)
        bar = heading(parent, "台阶尺寸", "从底部向上填写，单位 m")
        self.levels = ttk.Combobox(bar, width=4, state="readonly", values=list(range(1, 11)))
        self.levels.set(len(self.data["steps"]))
        self.levels.pack(side="right")
        self.levels.bind("<MouseWheel>", self.app.wheel)
        self.levels.bind("<<ComboboxSelected>>", self._resize_steps)
        ttk.Label(bar, text="台阶级数", style="Sub.TLabel").pack(side="right", padx=8)
        matrix = ttk.Frame(parent)
        matrix.pack(fill="x")
        for i, text in enumerate(("位置", "长度 X", "宽度 Y", "高度", "单座体积 / m³")):
            matrix.columnconfigure(i, weight=1 if 1 <= i <= 3 else 0)
            tk.Label(matrix, text=text, bg="#eaf1f6", fg=MUTED, font=(FONT, 9),
                     padx=8, pady=6).grid(row=0, column=i, sticky="ew")
        for i, _ in enumerate(self.data["steps"]):
            ttk.Label(matrix, text=f"第 {i+1} 级", style="Sub.TLabel").grid(row=i+1, column=0, padx=10)
            for j, (key, label) in enumerate((("length_m", "长度"), ("width_m", "宽度"), ("height_m", "高度"))):
                entry = self._entry(matrix, f"steps.{i}.{key}", f"第 {i+1} 级台阶{label}")
                entry.grid(row=i+1, column=j+1, sticky="ew", padx=4, pady=(6, 0))
            qty = ttk.Label(matrix, text="—", anchor="e", foreground=TEAL, font=("Segoe UI", 10, "bold"))
            qty.grid(row=i+1, column=4, sticky="ew", padx=12)
            self.step_values.append(qty)
        self.step_note = note(parent, foreground=TEAL)
        separator(parent)
        heading(parent, "垫层与土方", "深度从自然地面量至垫层底")
        self._grid(parent, [
            ("bedding_extension_m", "垫层每侧外伸 / m"), ("bedding_height_m", "C20 垫层厚度 / m"),
            ("excavation_depth_m", "开挖深度 / m"), ("working_space_m", "每侧工作面 / m"),
            ("slope_ratio", "放坡系数  水平 / 竖向"), ("other_buried_volume_m3", "其他埋置物 / m³ 每座"),
        ])
        self.pit_note = note(parent, foreground=TEAL)
        note(parent, "工作面从垫层外沿起算。直壁基坑的放坡系数填 0。其他埋置物只扣减回填，已计入的柱无需重复填写。")

    def _resize_steps(self, _=None):
        steps = self.data["steps"]
        count = int(self.levels.get())
        if count == len(steps):
            return
        conflict = next((i for i, group in enumerate(self.data["rebar_groups"])
                         if int(group["step_index"]) > count), None)
        if conflict is not None:
            self.levels.set(len(steps))
            self.focus(f"rebar_groups.{conflict}.step_index")
            self.app.status(f"第 {conflict+1} 组钢筋仍在要移除的台阶上，请先修改位置或删除该组。", BAD)
            return
        self.app.history.before_edit()
        del steps[count:]
        while len(steps) < count:
            previous = steps[-1]
            new = {"height_m": "0.3"}
            for key in ("length_m", "width_m"):
                try:
                    dimension = number(previous[key])
                    new[key] = str(round(max(dimension - .6, min(dimension, .3)), 6))
                except (ValueError, OverflowError):
                    new[key] = ""
            steps.append(new)
        self.app.rebuild(f"steps.{count-1}.height_m")

    def _column(self, parent):
        bar = heading(parent, "矩形柱", "每座基础一根居中柱")
        self._check(bar, "column.enabled", "计入柱混凝土").pack(side="right")
        self._grid(parent, [("length_m", "柱截面 X 边 / m"), ("width_m", "柱截面 Y 边 / m"),
                            ("height_m", "柱总高（含地下段）/ m")], prefix="column.")
        row = ttk.Frame(parent)
        row.pack(fill="x", pady=(0, 4))
        ttk.Label(row, text="柱底埋深 / m", style="Sub.TLabel").pack(side="left")
        self._entry(row, "column.bottom_depth_m", "柱底埋深").pack(side="left", padx=10, fill="x", expand=True)
        self._check(row, "follow_top", "跟随基础顶面").pack(side="left", padx=(8, 0))
        self.col_note = note(parent, foreground=TEAL)
        note(parent, "埋深从自然地面向下量。柱可嵌入基础，重叠体积只计一次。只有地下柱的净体积扣减回填。"
                     "工程保存实际埋深，重新打开时可再次勾选跟随。")
        separator(parent)
        bar = heading(parent, "柱纵筋与箍筋")
        self._check(bar, "column.rebar_enabled", "计入柱筋").pack(side="right")
        self._grid(parent, [
            ("cover_mm", "柱保护层 / mm"), ("longitudinal_grade", "纵筋牌号"), ("tie_grade", "箍筋牌号"),
            ("longitudinal_radius_mm", "纵筋半径 / mm"), ("longitudinal_spacing_mm", "纵筋周边间距 / mm"),
            ("longitudinal_count", "纵筋根数（0 自动）"),
            ("tie_radius_mm", "箍筋半径 / mm"), ("tie_spacing_mm", "箍筋竖向间距 / mm"),
            ("tie_extra_length_m", "每道箍筋附加长 / m"),
            ("longitudinal_extra_length_m", "每根纵筋附加长 / m"),
        ], prefix="column.")
        self.col_steel_note = note(parent, foreground=TEAL)
        note(parent, "纵筋根数填 0 时按周边间距推算，手填根数时从 4 根起计。锚固、弯钩与搭接等增量按图填写。")

    def sync_column(self):
        self._syncing = True
        try:
            enabled = self.data["column"]["enabled"]
            steel = enabled and self.data["column"]["rebar_enabled"]
            linked = self.data["follow_top"]
            basic = ("length_m", "width_m", "height_m", "bottom_depth_m", "rebar_enabled")
            for key in self.data["column"]:
                if key == "enabled":
                    continue
                active = enabled if key in basic else steel
                if key == "bottom_depth_m" and linked:
                    active = False
                self.fields["column." + key].state(["!disabled" if active else "disabled"])
            self.fields["follow_top"].state(["!disabled" if enabled else "disabled"])
        finally:
            self._syncing = False
        if linked:
            self._show_depth()

    def _show_depth(self):
        self._syncing = True
        try:
            try:
                value = str(max(0.0, top_depth(self.data)))
            except (ValueError, OverflowError):
                value = ""
            self.variables["column.bottom_depth_m"].set(value)
        finally:
            self._syncing = False

    def _steel(self, parent):
        heading(parent, "基础配筋", "按半径输入，修改后自动计算")
        self._grid(parent, [("cover_mm", "基础保护层 / mm"), ("steel_density_kg_m3", "钢筋密度 / kg/m³")], 2)
        bar = ttk.Frame(parent)
        bar.pack(fill="x", pady=(3, 5))
        ttk.Button(bar, text="＋ 添加钢筋组", command=self.add_group, style="Small.TButton").pack(side="left")
        ttk.Label(bar, text="X 向沿长度放置，Y 向沿宽度放置。", style="Sub.TLabel").pack(side="left", padx=(10, 0))
        self.group_warning = note(parent, foreground="#9a5711")
        for i, _group in enumerate(self.data["rebar_groups"]):
            separator(parent)
            bar = heading(parent, f"钢筋组 {i+1}")
            ttk.Button(bar, text="删除", command=lambda n=i: self.remove_group(n),
                       style="Danger.TButton").pack(side="right")
            ttk.Button(bar, text="复制", command=lambda n=i: self.add_group(n),
                       style="Small.TButton").pack(side="right", padx=6)
            self._grid(parent, [
                ("name", "组名"), ("step_index", "台阶 / 自底向上", list(range(1, len(self.data["steps"])+1))),
                ("direction", "方向", ("X", "Y")), ("grade", "钢筋牌号"),
                ("radius_mm", "半径 / mm"), ("spacing_mm", "中心间距 / mm"),
                ("mats", "网片层数"), ("extra_length_m", "每根附加长 / m"),
            ], columns=4, prefix=f"rebar_groups.{i}.", context=f"第 {i+1} 组")
            self.rebar_notes.append(note(parent, foreground=TEAL))
        note(parent, "网片层数只用于数量统计。每根附加长度填写弯钩、锚固、搭接等合计增量。")

    def add_group(self, copy_index=None):
        groups = self.data["rebar_groups"]
        self.app.history.before_edit()
        if copy_index is None:
            direction = "Y" if groups and groups[-1]["direction"] == "X" else "X"
            group = group_form(RebarGroup(name=f"钢筋组 {len(groups)+1}", direction=direction))
        else:
            group = deepcopy(groups[copy_index])
            group["name"] = (group["name"] or f"钢筋组 {copy_index+1}") + " 副本"
        groups.append(group)
        self.app.rebuild(f"rebar_groups.{len(groups)-1}.name")

    def remove_group(self, i):
        self.app.history.before_edit()
        del self.data["rebar_groups"][i]
        self.app.rebuild()
        if self.app._result:
            self.app.status(f"已删除第 {i+1} 组钢筋。按 Ctrl+Z 恢复。")

    def _benchmark(self, parent):
        heading(parent, "工程量基准", "比较全部同型基础的合计值")
        bar = ttk.Frame(parent)
        bar.pack(fill="x", pady=(0, 10))
        ttk.Button(bar, text="用当前合计作为基准", style="Small.TButton",
                   command=self.app.capture_benchmark).pack(side="left")
        ttk.Button(bar, text="清空基准", command=lambda: self.app.set_benchmark({}),
                   style="Quiet.TButton").pack(side="left", padx=8)
        note(parent, "可手填参考数量，也可保留当前合计再调整方案。基准随工程一起保存，修改参数不会覆盖基准。")
        grid = ttk.Frame(parent)
        grid.pack(fill="x", pady=10)
        for i, text in enumerate(("分项", "单位", "基准值", "本次合计", "差值", "偏差")):
            grid.columnconfigure(i, weight=(1, 0, 3, 1, 1, 1)[i])
            tk.Label(grid, text=text, font=(FONT, 9), bg="#eaf1f6", fg=MUTED, padx=4, pady=7).grid(
                row=0, column=i, sticky="ew")
        for i, (key, title, unit) in enumerate(METRICS, 1):
            ttk.Label(grid, text=title).grid(row=i, column=0, sticky="w", pady=9)
            ttk.Label(grid, text=unit, style="Sub.TLabel").grid(row=i, column=1, padx=5)
            self._entry(grid, "benchmarks."+key, title+"基准").grid(row=i, column=2, padx=5, pady=4, sticky="ew")
            cells = []
            for col in (3, 4, 5):
                label = ttk.Label(grid, anchor="e", font=("Segoe UI", 10))
                label.grid(row=i, column=col, padx=5, sticky="ew")
                cells.append(label)
            self.benchmark_rows[key] = cells
        note(parent, "差值 = 本次合计 − 基准值。留空表示跳过该项，基准为 0 时只比较差值。"
                     "点入基准值可查看完整精度。")

    def focus(self, path):
        if path in self.fields:
            page = self.pages[path]
            self.app.notebook.select(page)
            widget = self.fields[path]
            page.reveal(widget)
            widget.focus_set()
            if isinstance(widget, ttk.Entry):
                widget.selection_range(0, "end")

    def render(self, project, result):
        if not result:
            for w in (self.step_note, self.pit_note, self.col_note, self.col_steel_note, self.group_warning,
                      *self.rebar_notes, *self.step_values):
                w.configure(text="—")
            for row in self.benchmark_rows.values():
                for cell in row:
                    cell.configure(text="—")
            return
        g = result.geometry
        for label, qty in zip(self.step_values, g["step_volumes_m3"]):
            label.configure(text=fmt(qty))
        self.step_note.configure(text=f"台阶总高 {fmt(g['footing_height_m'])} m      "
                                 f"基础顶埋深 {fmt(max(0, g['footing_top_depth_m']))} m      "
                                 f"单座台阶 C30 {fmt(g['footing_concrete_m3'])} m³")
        self.pit_note.configure(text=f"坑底  {g['pit_bottom_length_m']:.4g} × {g['pit_bottom_width_m']:.4g} m"
                                f"      坑口  {g['pit_top_length_m']:.4g} × {g['pit_top_width_m']:.4g} m")
        if project.column.enabled:
            top = -g["column_top_depth_m"]
            self.col_note.configure(text=f"柱顶标高 {top:+.3f} m　单座净增　地下 {fmt(g['column_buried_net_volume_m3'])} m³"
                                    f"　地上 {fmt(g['column_above_grade_volume_m3'])} m³")
        else:
            self.col_note.configure(text="当前仅统计台阶基础。勾选“计入柱混凝土”后可编辑柱尺寸。")
        column_bars = [b for b in result.bars if b["step_index"] < 0]
        self.col_steel_note.configure(text="    ".join(
            f"{b['name']}  Φ{b['diameter_mm']:g}   {b['bar_count_per_foundation']} 根/座" for b in column_bars)
            or "当前未计入柱筋。")
        counts = Counter((b.step_index+1, b.direction) for b in project.rebar_groups)
        repeated = [f"第 {k} 级 {d} 向" for (k, d), n in counts.items() if n > 1]
        warn = "、".join(repeated) + "有多组整网，已分别累加，请核对。" if repeated else ""
        if not counts:
            warn = "未设置基础钢筋组，当前基础钢筋量为 0。"
        self.group_warning.configure(text=warn or "半径 6 mm 对应直径 Φ12。下方各组直接计入总量。", foreground=BAD if warn else MUTED)
        for label, b in zip(self.rebar_notes, result.bars):
            label.configure(text=f"Φ{b['diameter_mm']:g}　每层 {b['bar_count_per_mat']} 根　"
                            f"实际间距 {b['actual_spacing_mm']:.4g} mm　每根 {fmt(b['single_bar_length_m'])} m　"
                            f"每座 {fmt(b['weight_per_foundation_kg'])} kg")
        compare = {row["key"]: row for row in result.benchmarks}
        for key, (actual, diff, percent) in self.benchmark_rows.items():
            actual.configure(text=fmt(result.totals[key]))
            row = compare.get(key)
            color = MUTED if not row or not row["delta"] else (BAD if row["delta"] > 0 else TEAL)
            diff.configure(text=("+" if row["delta"] > 0 else "") + fmt(row["delta"]) if row else "—", foreground=color)
            pct = row["delta_percent"] if row else None
            text = "—" if pct is None else ("0.00%" if not pct else
                                           (f"{pct:+.3g}%" if abs(pct) < .005 or abs(pct) > 1e5 else f"{pct:+.2f}%"))
            percent.configure(text=text, foreground=color)
