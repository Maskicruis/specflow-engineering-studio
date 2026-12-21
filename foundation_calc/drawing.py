"""Scale-to-fit section views of the current validated geometry."""
from __future__ import annotations

import tkinter as tk
from tkinter import ttk

INK, MUTED, TEAL = "#193650", "#506d82", "#087e78"
PAPER = "#f5f9fc"
FONT = "Microsoft YaHei UI"


def _measure(value):
    return f"{value:.5g}"


def draw_plan(canvas, project, geo, w, h):
    """Draw horizontal extents from grade to the uppermost step."""
    length, width = geo["pit_top_length_m"], geo["pit_top_width_m"]
    pad = 35 if h >= 145 else 8
    scale = min((w-2*pad)/length, (h-2*pad)/width)
    cx, cy = w/2, h/2

    def rect(a, b, fill, stroke, dash=None):
        x, y = a*scale/2, b*scale/2
        canvas.create_rectangle(cx-x, cy-y, cx+x, cy+y, fill=fill, outline=stroke, dash=dash)

    rect(length, width, "#f5efe3", "#ac925c", (5, 3))
    rect(geo["pit_bottom_length_m"], geo["pit_bottom_width_m"], "", "#ac925c", (2, 3))
    rect(geo["bedding_length_m"], geo["bedding_width_m"], "#efc46d", "#ad8437")
    for i, step in enumerate(project.steps):
        rect(step.length_m, step.width_m, ("#aacde0", "#93bed7", "#7baecb")[i % 3], "#426f94")
    if project.column.enabled:
        rect(project.column.length_m, project.column.width_m, "#67bcb4", TEAL)
    if h >= 145:
        base = project.steps[0]
        for x1, y1, x2, y2 in ((cx, 24, cx, h-24), (8, cy, w-8, cy)):
            canvas.create_line(x1, y1, x2, y2, fill="#517991", dash=(9, 3, 2, 3))
        canvas.create_text(cx, 14, text=f"坑口  {length:.5g} × {width:.5g} m", fill=MUTED, font=(FONT, 9))
        canvas.create_text(cx, h-14, text=f"底级  X {base.length_m:g} × Y {base.width_m:g} m",
                           fill=INK, font=(FONT, 9))


def draw_section(canvas, project, result, axis):
    """Use the same horizontal and vertical scale, including above-grade height."""
    canvas.delete("all")
    w, h = canvas.winfo_width(), canvas.winfo_height()
    if w < 100 or h < 28:
        return
    if result is None:
        canvas.create_text(w / 2, h / 2, fill=MUTED, text="请先修正输入", font=(FONT, 10))
        return
    geo, col = result.geometry, project.column
    if axis == "plan":
        return draw_plan(canvas, project, geo, w, h)
    length = "length_m" if axis == "X" else "width_m"
    pit = geo["pit_top_" + length]
    base = geo["pit_bottom_" + length]
    bed = geo["bedding_" + length]
    depth = project.excavation_depth_m
    cap = min(0, geo["column_top_depth_m"])
    large = w > 630 and h > 360
    compact = h < 150 or w < 340
    size = 10 if large else 8
    dimfont = ("Segoe UI", size, "bold")
    pad_x = 85 if large else (40 if not compact else 23)
    pad_y = 48 if large else (29 if not compact else min(15, h / 6))
    scale = min((w - 2 * pad_x) / pit, (h - 2 * pad_y) / (depth - cap))
    if scale <= 0:
        return
    cx = w / 2
    grade = (h - (depth - cap) * scale) / 2 - cap * scale
    bottom = grade + depth * scale
    left, right = cx - pit * scale / 2, cx + pit * scale / 2
    step_y = bottom - project.bedding_height_m * scale
    for x in range(0, w, 24):
        canvas.create_line(x, 0, x, h, fill="#e7eff5")
    for y in range(0, h, 24):
        canvas.create_line(0, y, w, y, fill="#e7eff5")
    canvas.create_polygon(left, grade, right, grade, cx + base*scale/2, bottom,
                          cx - base*scale/2, bottom, fill="#f5efe3", outline="#ac925c", dash=(5, 4))
    canvas.create_line(9, grade, w-9, grade, fill="#849e85", width=1.5)
    if grade >= 16:
        canvas.create_text(10, grade-2, text="地面 ±0.00", font=(FONT, size), fill="#58755c", anchor="sw")
    canvas.create_rectangle(cx-bed*scale/2, step_y, cx+bed*scale/2, bottom,
                            fill="#efc46d", outline="#ad8437")
    for i, step in enumerate(project.steps):
        dx = getattr(step, length) * scale / 2
        top = step_y - step.height_m * scale
        canvas.create_rectangle(cx-dx, top, cx+dx, step_y,
                                fill=("#aacde0", "#93bed7", "#7baecb")[min(i, 2)], outline="#426f94")
        if step_y-top > 19 and dx > 40 and (not col.enabled or
                                               grade + col.bottom_depth_m * scale <= top + .01):
            caption = f"第 {i+1} 级"
            if large and dx > 115:
                caption += f"    {_measure(getattr(step, length))} × {_measure(step.height_m)} m"
            canvas.create_text(cx, (top+step_y)/2, text=caption, fill=INK, font=(FONT, size))
        step_y = top
    if col.enabled:
        dx = getattr(col, length) * scale / 2
        top = grade + (col.bottom_depth_m-col.height_m)*scale
        end = grade + col.bottom_depth_m * scale
        canvas.create_rectangle(cx-dx, top, cx+dx, min(step_y, end), fill="#67bcb4", outline=TEAL)
        if end > step_y + 1:
            canvas.create_rectangle(cx-dx, step_y, cx+dx, end, outline=TEAL, dash=(3, 2))
        if large and dx > 14 and step_y-top > 23:
            canvas.create_text(cx, (top + step_y)/2, text="柱", fill=INK, font=(FONT, 10, "bold"))
        if not compact and cx-dx > 78 and (abs(top-grade)>20 or top <= grade):
            canvas.create_text(cx, top-4, anchor="s", fill=TEAL, font=(FONT, size),
                               text=f"柱顶 {-geo['column_top_depth_m']:+.3f} m")
    if compact:
        return
    # Dimension lines sit beyond the outline. Keep the dimension text
    # outside the arrows even on a short or shallow excavation.
    x = right + (35 if large else 19)
    canvas.create_line(x, grade, x, bottom, arrow="both", arrowshape=(5, 6, 2), fill=MUTED)
    for y in (bottom, grade):
        canvas.create_line(x-6, y, x+6, y, fill=MUTED)
    if bottom-grade > 48:
        canvas.create_text(x+10, (grade+bottom)/2, text=f"{_measure(depth)} m",
                           angle=90, font=dimfont, fill=INK)
    dx = getattr(project.steps[0], length) * scale / 2
    if dx > 15:
        y = bottom + (20 if large else 9)
        canvas.create_line(cx-dx, y, cx+dx, y, fill=MUTED, arrow="both", arrowshape=(6, 7, 2))
        for px in (cx-dx, cx+dx):
            canvas.create_line(px, bottom+2, px, y+4, fill=MUTED)
        canvas.create_text(cx, y+1, anchor="n", fill=INK, font=dimfont,
                           text=f"{axis}   {_measure(getattr(project.steps[0], length))} m")


class Preview(tk.Frame):
    """The compact preview and the enlarged window share the same live result."""

    def __init__(self, parent):
        super().__init__(parent, bg="white", padx=15, pady=10)
        self.project = self.result = self.window = self.large_canvas = None
        self.axis = tk.StringVar(value="X")
        self.metrics = tk.StringVar()
        self._toolbar(self, True)
        self.canvas = self._canvas(self)
        self.canvas.bind("<Double-Button-1>", lambda _: self.enlarge())

    def _toolbar(self, parent, compact):
        bar = tk.Frame(parent, bg="white")
        bar.pack(fill="x", pady=(0, 7))
        tk.Label(bar, text="基础图示", bg="white", fg=INK, font=(FONT, 11, "bold")).pack(side="left")
        if compact:
            ttk.Button(bar, text="放大", command=self.enlarge, style="Small.TButton").pack(side="right", padx=(7, 0))
        for axis in ("plan", "Y", "X"):
            ttk.Radiobutton(bar, text="平面" if axis == "plan" else axis+" 向", value=axis, variable=self.axis, style="View.TRadiobutton",
                            command=self.refresh).pack(side="right", padx=1)

    def _canvas(self, parent):
        tk.Label(parent, textvariable=self.metrics, bg="white", fg=MUTED, font=(FONT, 9)).pack(
            side="bottom", pady=(6, 0))
        canvas = tk.Canvas(parent, bg=PAPER, highlightthickness=0, width=150, height=95)
        canvas.pack(fill="both", expand=True)
        canvas.bind("<Configure>", lambda _: self.refresh())
        return canvas

    def update_result(self, project, result):
        self.project, self.result = project, result
        self.refresh()

    def refresh(self):
        for c in (self.canvas, self.large_canvas):
            if c is not None:
                draw_section(c, self.project, self.result, self.axis.get())
        if self.result:
            g = self.result.geometry
            self.metrics.set(f"基础顶埋深  {_measure(max(0, g['footing_top_depth_m']))} m"
                             f"     ·     开挖深度  {_measure(g['excavation_depth_m'])} m")
        else:
            self.metrics.set("尺寸通过校验后自动绘制")

    def enlarge(self):
        if self.window is not None:
            self.window.lift()
            return
        win = self.window = tk.Toplevel(self)
        win.title("基础图示  ·  工程量统计")
        win.transient(self.winfo_toplevel())
        win.configure(bg="white", padx=18, pady=16)
        win.geometry(f"{min(880, self.winfo_screenwidth()-100)}x{min(650, self.winfo_screenheight()-115)}")
        win.minsize(440, 310)
        win.protocol("WM_DELETE_WINDOW", self._close)
        win.bind("<Escape>", self._close)
        self._toolbar(win, False)
        tk.Label(win, text="蓝色为 C30 台阶，绿色为柱，黄色为 C20 垫层。虚线标示基坑边界及柱嵌入段。",
                 bg="white", fg=MUTED, font=(FONT, 9), wraplength=410).pack(side="bottom", pady=(8, 0))
        self.large_canvas = self._canvas(win)

    def _close(self, *_):
        self.window.destroy()
        self.window = self.large_canvas = None
