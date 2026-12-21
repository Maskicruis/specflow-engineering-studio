"""Desktop workspace. All output is derived from the current editable form."""
from __future__ import annotations

from pathlib import Path
from queue import Empty, Queue
import sys
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk
import webbrowser

from . import __version__, distribution
from .calculators import calculate
from .controls import BAD, BG, FONT, INK, MUTED, NAVY, TEAL, WHITE, Page, style_workspace
from .drawing import Preview
from .editor import History, METRICS, SUMMARY, filename, read_form
from .forms import Forms
from .models import ValidationError, default_project
from .results import Details, Overview
from .storage import export_csv, load_project, save_project


class Application(tk.Tk):
    def __init__(self):
        super().__init__()
        self.configure(bg=BG)
        width = min(1370, self.winfo_screenwidth()-36)
        height = min(886, self.winfo_screenheight()-88)
        self.geometry(f"{width}x{height}+{max(0,(self.winfo_screenwidth()-width)//2)}+24")
        self.minsize(min(width, 976), min(height, 620))
        icon = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent)) / "assets" / "app.ico"
        if sys.platform == "win32" and icon.is_file():
            self.iconbitmap(str(icon))
        self._pending = self._error_field = self._invalid_widget = None
        self._result = self._project = self._path = None
        self._updating = False
        self._file_stamp = None
        style_workspace(self)
        self._layout()
        self._load(default_project())
        for binding, command in (
            ("<Control-s>", self.save), ("<Control-Shift-S>", self.save_as),
            ("<Control-o>", self.open_project), ("<Control-n>", self.new),
            ("<Control-e>", self.export), ("<Control-Return>", self.check),
            ("<Control-z>", self.undo), ("<Control-y>", self.redo),
            ("<Control-Shift-Z>", self.redo), ("<F1>", lambda: self.notebook.select(self.guide)),
        ):
            self.bind(binding, lambda _, cb=command: self._shortcut(cb))
        self.bind_all("<MouseWheel>", self.wheel, add="+")
        self.protocol("WM_DELETE_WINDOW", self.close)

    @staticmethod
    def _shortcut(command):
        command()
        return "break"

    def _layout(self):
        header = tk.Frame(self, bg=NAVY, padx=18, pady=12)
        header.pack(fill="x")
        logo = tk.Canvas(header, bg=NAVY, highlightthickness=0, width=34, height=32)
        logo.pack(side="left", padx=(0, 8))
        for i, width in enumerate([30, 24, 16, 8]):
            logo.create_rectangle(17-width/2, 25-7*i, 17+width/2, 30-7*i, outline="",
                                  fill=("#4ed6bd", "#a2c6d9", "#c8e0ed", "#ffffff")[i])
        tk.Label(header, text="工程量统计", bg=NAVY, fg=WHITE, font=(FONT, 16, "bold")).pack(side="left")
        tk.Label(header, text=f"v{__version__}", bg=NAVY, fg="#adc9da", font=("Segoe UI", 9)).pack(
            side="left", padx=(8, 16))

        def action(text, command, side="left", style="Header"):
            button = ttk.Button(header, text=text, command=command, style=style+".TButton")
            button.pack(side=side, padx=1)
            return button

        for label, func in (("新建", self.new), ("打开", self.open_project),
                            ("保存", self.save), ("另存为", self.save_as)):
            action(label, func)
        self.export_button = action("导出 CSV", self.export, style="Export")
        action("GitHub ↗", lambda: webbrowser.open(distribution.REPOSITORY_URL), "right")
        self.update_button = action("检查更新", self.update_release, "right")
        action("安装", self.install, "right")

        tools = tk.Frame(self, bg=BG, padx=18, pady=9)
        tools.pack(fill="x")
        self.undo_button = ttk.Button(tools, text="撤销", command=self.undo, style="Small.TButton")
        self.redo_button = ttk.Button(tools, text="重做", command=self.redo, style="Small.TButton")
        self.undo_button.pack(side="left")
        self.redo_button.pack(side="left", padx=(2, 10))
        self.doc = tk.Label(tools, text="", bg=BG, fg=INK, anchor="w", font=(FONT, 9))
        self.doc.pack(side="left", fill="x", expand=True)
        self.state_label = tk.Label(tools, bg=BG, font=(FONT, 9, "bold"))
        self.state_label.pack(side="right")
        self.footer = tk.Frame(self, bg=WHITE, padx=18, pady=8)
        self.footer.pack(side="bottom", fill="x")
        self.check_button = ttk.Button(self.footer, text="复核计算   Ctrl + Enter",
                                       command=self.check, style="Primary.TButton")
        self.check_button.pack(side="right", padx=(12, 0))
        self.message = tk.Label(self.footer, text="", bg=WHITE, fg=MUTED, font=(FONT, 10), anchor="w",
                                justify="left", wraplength=690)
        self.message.pack(side="left", fill="x", expand=True)
        self.message.bind("<Button-1>", lambda _: self.focus_error())
        main = tk.Frame(self, bg=BG)
        main.pack(fill="both", expand=True, padx=16, pady=(0, 12))
        main.columnconfigure(0, weight=60, uniform="workspace")
        main.columnconfigure(1, weight=40, uniform="workspace")
        main.rowconfigure(0, weight=1)
        self.notebook = ttk.Notebook(main)
        self.notebook.grid(row=0, column=0, sticky="nsew", padx=(0, 12))
        self.pages = []
        for label in ("基础尺寸", "柱与柱筋", "基础配筋", "计算明细", "基准对比", "使用说明"):
            page = Page(self.notebook)
            self.notebook.add(page, text=label)
            self.pages.append(page)
        params, column, rebar, details, compare, self.guide = self.pages
        self.input_pages = (params, column, rebar, compare)
        self.detail_tabs = (str(details), str(self.guide))
        self.details = Details(details.body, self.guide.body)
        self.notebook.bind("<<NotebookTabChanged>>", self._refresh_details)
        side = tk.Frame(main, bg=BG)
        side.grid(row=0, column=1, sticky="nsew")
        self.summary = Overview(side, self.copy_totals)
        self.summary.pack(fill="x")
        self.preview = Preview(side)
        self.preview.pack(fill="both", expand=True, pady=(12, 0))

    def wheel(self, event):
        widget = event.widget
        if isinstance(widget, ttk.Treeview):
            if widget.yview() != (0.0, 1.0):
                return
        while widget is not None and widget is not self:
            if isinstance(widget, Page):
                widget.canvas.yview_scroll(-int(event.delta/120), "units")
                return "break"
            widget = getattr(widget, "master", None)

    def status(self, message, color=MUTED):
        self.message.configure(text=message, fg=color)

    def _document_label(self):
        name = self._path.name if self._path else "新工程"
        suffix = "   ·   未保存" if self.history.dirty else ("   ·   已保存" if self._path else "")
        if len(name) > 42:
            name = name[:22] + "…" + name[-14:]
        self.doc.configure(text=f"{name}{suffix}", fg="#996018" if self.history.dirty else MUTED)
        self.title(f"{'* ' if self.history.dirty else ''}{self._path or '扩展基础'}  —  工程量统计")
        for button, stack in ((self.undo_button, self.history.undo_stack),
                              (self.redo_button, self.history.redo_stack)):
            button.state(["!disabled" if stack else "disabled"])


    @staticmethod
    def _stamp(path):
        try:
            info = path.stat()
            return info.st_mtime_ns, info.st_size
        except OSError:
            return None

    def _load(self, project, path=None):
        self._path = Path(path) if path else None
        self._file_stamp = self._stamp(self._path) if path else None
        self.history = History(project)
        self.rebuild(reset=True)

    def rebuild(self, focus=None, reset=False):
        self._cancel_pending()
        if not reset and self.forms.same_layout():
            self.forms.restore()
            self._document_label()
            self._calculate()
            if focus:
                self.forms.focus(focus)
            return
        positions = [p.canvas.yview()[0] for p in self.pages]
        self._invalid_widget = None
        if hasattr(self, "forms"):
            self.forms.detach()
        self.forms = Forms(self)
        if reset:
            self.notebook.select(0)
        self._document_label()
        self._calculate()
        self.update_idletasks()
        for page, y in zip(self.pages, positions):
            page.canvas.yview_moveto(0 if reset else y)
        if focus:
            self.forms.focus(focus)

    def undo(self, redo=False):
        if self.history.move(redo):
            current = self.focus_get()
            focus = next((k for k, w in self.forms.fields.items() if w == current), None)
            self.rebuild(focus)

    def redo(self):
        self.undo(True)

    def _cancel_pending(self):
        if self._pending is not None:
            self.after_cancel(self._pending)
            self._pending = None

    def changed(self):
        self._cancel_pending()
        self._document_label()
        self._pending = self.after_idle(self._calculate)

    def _calculate(self):
        self._pending = None
        self._error_field = None
        if self._invalid_widget is not None:
            self._invalid_widget.state(["!invalid"])
            self._invalid_widget = None
        try:
            if not self.forms.show_type():
                raise ValidationError("该类型为预留入口，未计算工程量。请选择已开放的基础类型。", "foundation_type")
            project = read_form(self.history.data, self.forms.labels)
            result = calculate(project)
        except ValidationError as exc:
            project = result = None
            self._error_field = exc.field
            self._invalid_widget = self.forms.fields.get(exc.field)
            if self._invalid_widget is not None:
                self._invalid_widget.state(["invalid"])
            self.state_label.configure(text="●  请检查输入", fg=BAD)
            self.check_button.configure(text="定位问题   Ctrl + Enter" if self._invalid_widget else "重新复核")
            self.status(exc.errors[0] + (f"  共 {len(exc.errors)} 处需检查。" if len(exc.errors) > 1 else ""), BAD)
        else:
            self.state_label.configure(text="●  已自动计算", fg=TEAL)
            self.check_button.configure(text="复核计算   Ctrl + Enter")
            parts = [f"{len(project.steps)} 级台阶"]
            if project.column.enabled:
                parts.append("含柱及柱筋" if project.column.rebar_enabled else "含柱混凝土，未计柱筋")
            else:
                parts.append("未计柱")
            parts.append(f"基础钢筋 {len(project.rebar_groups)} 组")
            parts.append("按 F1 查看计量说明")
            self.status("   ·   ".join(parts))
            overlap = next((w for w in result.warnings if "实际等分间距小于直径" in w), None)
            if overlap:
                self.status(overlap, BAD)
        self._project, self._result = project, result
        self.forms.render(project, result)
        self.summary.render(result)
        self.preview.update_result(project, result)
        self._refresh_details()
        return result is not None

    def _refresh_details(self, _event=None):
        if self._result is None or self.notebook.select() in self.detail_tabs:
            self.details.render(self._project, self._result)

    def focus_error(self):
        if self._error_field:
            self.forms.focus(self._error_field)

    def check(self):
        self._cancel_pending()
        if not self._calculate():
            self.focus_error()
            return False
        self.status("输入复核通过。单座工程量与全部基础合计已更新。", TEAL)
        return True

    def capture_benchmark(self):
        if self.check():
            self.set_benchmark(self._result.totals)

    def set_benchmark(self, values):
        refs = {key: str(values.get(key, "")) for key, _, _ in METRICS}
        if refs != self.history.data["benchmarks"]:
            self.history.before_edit()
            self.history.data["benchmarks"] = refs
            self.rebuild()
        if self._result:
            self.status("已将本次工程量合计设为基准。修改参数即可比较差值。" if values else "已清空基准。可按 Ctrl+Z 恢复。", TEAL)

    def copy_totals(self):
        if not self.check():
            return
        result = self._result
        lines = [f"分项\t单位\t单座\t合计（{result.count} 座）"]
        lines.extend(f"{label}\t{unit}\t{result.per_foundation[key]:.12g}\t{result.totals[key]:.12g}"
                     for key, label, unit in SUMMARY)
        try:
            self.clipboard_clear()
            self.clipboard_append("\n".join(lines))
        except tk.TclError:
            self.status("暂时无法访问剪贴板，请稍后重试。", BAD)
            return
        self.status("已复制汇总表。可在表格软件中按 Ctrl+V 粘贴。", TEAL)

    def _proceed(self):
        if not self.history.dirty:
            return True
        answer = messagebox.askyesnocancel("保存更改", "当前工程有未保存的修改，是否保存后再继续？\n"
                                          "选择“否”将放弃本次修改。", parent=self)
        return answer is False or (answer is True and self.save())

    def new(self):
        if self._proceed():
            project = default_project()
            project.name = "未命名工程"
            self._load(project)
            self.forms.focus("name")
            self.status("已新建工程，尺寸与配筋使用示例值。请按图纸修改。")

    def _folder(self):
        return {"initialdir": str(self._path.parent)} if self._path else {}

    def open_project(self):
        path = filedialog.askopenfilename(title="打开工程", filetypes=[("工程文件", "*.json")],
                                          parent=self, **self._folder())
        if not path or not self._proceed():
            return
        try:
            project = load_project(path)
        except (ValueError, OSError, RecursionError) as exc:
            messagebox.showerror("无法打开工程", f"当前工程已保留。\n{str(exc)[:700]}", parent=self)
            return
        self._load(project, path)

    def save(self):
        if not self._path:
            return self.save_as()
        if not self.check():
            return False
        if self._file_stamp is None or self._stamp(self._path) != self._file_stamp:
            if messagebox.askyesno("工程文件已变化", "原文件已在其他位置修改或移除。是否将本次修改另存为副本？",
                                    parent=self):
                return self.save_as()
            return False
        return self._write(self._path)

    def save_as(self):
        if not self.check():
            return False
        name = filename(self._project.name) + ("-副本" if self._path else "")
        path = filedialog.asksaveasfilename(title="保存工程", initialfile=name+".json",
                    defaultextension=".json", filetypes=[("工程文件", "*.json")], parent=self, **self._folder())
        if not path:
            return False
        return self._write(Path(path))

    def _write(self, path):
        if path.suffix.lower() != ".json":
            messagebox.showerror("无法保存", "工程文件名应以 .json 结尾。", parent=self)
            return False
        try:
            save_project(path, self._project)
        except (ValueError, OSError) as exc:
            messagebox.showerror("工程未保存", str(exc), parent=self)
            return False
        self._path, self._file_stamp = path, self._stamp(path)
        self.history.mark_saved()
        self._document_label()
        self.status(f"已保存工程　{path.name}", TEAL)
        return True

    def export(self):
        if not self.check():
            return False
        path = filedialog.asksaveasfilename(title="导出工程量报表", defaultextension=".csv",
                initialfile=filename(self._project.name)+"-工程量.csv",
                filetypes=[("CSV 报表", "*.csv")], parent=self, **self._folder())
        if not path:
            return False
        if Path(path).suffix.lower() != ".csv":
            messagebox.showerror("无法导出", "报表文件名应以 .csv 结尾。", parent=self)
            return False
        try:
            export_csv(path, self._project)
        except (ValueError, OSError) as exc:
            messagebox.showerror("无法导出", f"请检查文件是否正被其他程序使用。\n{exc}", parent=self)
            return False
        self.status(f"已导出工程量报表　{Path(path).name}", TEAL)
        return True

    def install(self):
        try:
            installed = distribution.install_app()
        except RuntimeError as exc:
            messagebox.showerror("安装失败", str(exc), parent=self)
        else:
            messagebox.showinfo("安装完成", f"已为当前用户创建桌面和开始菜单快捷方式。\n{installed}", parent=self)

    def update_release(self):
        if self._updating:
            return
        self._updating = True
        self.update_button.configure(text="检查中…", state="disabled")
        queue = Queue()

        def worker():
            try:
                queue.put(distribution.check_for_updates())
            except Exception as exc:
                queue.put(exc)

        def poll():
            try:
                info = queue.get_nowait()
            except Empty:
                self.after(120, poll)
                return
            self.update_button.configure(text="检查更新", state="normal")
            self._updating = False
            if isinstance(info, Exception):
                messagebox.showerror("无法检查更新", str(info), parent=self)
                return
            versions = f"当前版本 v{info.current}　GitHub 正式版 v{info.latest}"
            if info.update_available:
                if messagebox.askyesno("发现新版本", versions + "\n打开 GitHub 发行页面下载更新？", parent=self):
                    webbrowser.open(info.url)
            else:
                messagebox.showinfo("未发现更新", versions, parent=self)

        threading.Thread(target=worker, daemon=True).start()
        self.after(120, poll)

    def destroy(self):
        self._cancel_pending()
        if hasattr(self, "forms"):
            self.forms.detach()
        super().destroy()

    def close(self):
        if self._proceed():
            self.destroy()


def main():
    Application().mainloop()
