"""Reusable visual controls for the desktop workspace."""
from __future__ import annotations

import tkinter as tk
from tkinter import ttk

from .storage import spreadsheet_cell

FONT = "Microsoft YaHei UI"
NAVY, TEAL = "#132c43", "#08796f"
BG, WHITE, PALE = "#edf2f6", "#ffffff", "#e4f5f0"
INK, MUTED, LINE, BAD = "#1b374d", "#50697e", "#d4e0e8", "#b33d29"


def style_workspace(root):
    root.option_add("*Font", (FONT, 10))
    root.option_add("*TCombobox*Listbox.font", (FONT, 10))
    st = ttk.Style(root)
    st.theme_use("clam")
    st.configure(".", font=(FONT, 10), foreground=INK, background=WHITE)
    st.configure("TLabel", background=WHITE, foreground=INK)
    st.configure("Sub.TLabel", foreground=MUTED, font=(FONT, 9))
    st.configure("Head.TLabel", foreground=NAVY, font=(FONT, 11, "bold"))
    st.configure("TButton", foreground=INK, background=WHITE, width=0, borderwidth=1, relief="flat",
                 bordercolor=LINE, lightcolor=WHITE, darkcolor=WHITE, padding=(12, 7))
    st.map("TButton", background=[("pressed", "#c7e1e5"), ("active", "#e7f3f5")],
           foreground=[("disabled", "#9bacb8")])
    for name, color, active, fg, pad in (
        ("Primary", TEAL, "#09635d", WHITE, (17, 8)),
        ("Header", NAVY, "#25455e", "#ebf4fa", (11, 6)),
        ("Export", "#0a847b", "#0a7066", WHITE, (14, 6)),
        ("Small", "#eff5f8", "#deebf2", INK, (9, 4)),
        ("Quiet", WHITE, "#e9f6f4", TEAL, (8, 4)),
        ("Danger", "#fff2ed", "#fce4dc", BAD, (9, 4)),
    ):
        key = name + ".TButton"
        st.configure(key, foreground=fg, background=color, bordercolor=color, lightcolor=color,
                     darkcolor=color, padding=pad, font=(FONT, 9 if name in ("Small", "Quiet", "Danger") else 10))
        st.map(key, background=[("active", active)], bordercolor=[("focus", "#4c9baa")])
    st.configure("TEntry", padding=(8, 6), fieldbackground=WHITE, foreground=INK,
                 bordercolor="#c8d6df", lightcolor=WHITE, darkcolor=WHITE)
    st.configure("TCombobox", padding=(6, 5), arrowsize=14, bordercolor="#c8d6df",
                 background="#f2f6f9", lightcolor=WHITE, darkcolor=WHITE, arrowcolor=MUTED)
    for name in ("TEntry", "TCombobox"):
        st.map(name, fieldbackground=[("invalid", "#fff5f1"), ("disabled", "#f1f5f8"), ("readonly", WHITE)],
               bordercolor=[("invalid", BAD), ("focus", TEAL)], foreground=[("disabled", "#8397a6")])
    st.configure("TNotebook", borderwidth=0, tabmargins=0, background=WHITE)
    st.configure("TNotebook.Tab", padding=(12, 10), font=(FONT, 10), background="#e4ecf2",
                 bordercolor="#e4ecf2", lightcolor="#e4ecf2", darkcolor="#e4ecf2", foreground=MUTED)
    st.map("TNotebook.Tab", background=[("selected", WHITE), ("active", "#d9e7ef")],
           foreground=[("selected", TEAL)], lightcolor=[("selected", WHITE)],
           darkcolor=[("selected", WHITE)], bordercolor=[("selected", WHITE)],
           expand=[("selected", (0, 0, 0, 0))], padding=[("selected", (12, 10))])
    st.configure("Treeview", fieldbackground=WHITE, background=WHITE, rowheight=29,
                 font=(FONT, 9), borderwidth=0, foreground=INK)
    st.configure("Treeview.Heading", background="#eaf1f6", foreground=MUTED, font=(FONT, 9),
                 borderwidth=0, relief="flat", padding=(2, 6))
    st.map("Treeview", background=[("selected", "#d3edea")], foreground=[("selected", NAVY)])
    st.configure("TSeparator", background=LINE)
    st.configure("TCheckbutton", padding=(0, 4), font=(FONT, 10))
    st.map("TCheckbutton", background=[("active", WHITE)], indicatorbackground=[("selected", PALE)])
    st.configure("View.TRadiobutton", padding=(4, 3), foreground=MUTED, font=(FONT, 9))
    st.map("View.TRadiobutton", foreground=[("selected", TEAL)], background=[("active", PALE)])
    st.configure("Vertical.TScrollbar", arrowsize=12, troughcolor="#f7fafc", background="#cbd9e3",
                 bordercolor=WHITE, lightcolor="#cbd9e3", darkcolor="#cbd9e3")


class Page(ttk.Frame):
    def __init__(self, parent):
        super().__init__(parent)
        self.canvas = tk.Canvas(self, bg=WHITE, highlightthickness=0, width=350, height=220)
        self.body = ttk.Frame(self.canvas, padding=(18, 15, 18, 18))
        self.window = self.canvas.create_window(0, 0, anchor="nw", window=self.body)
        bar = ttk.Scrollbar(self, command=self.canvas.yview)
        self.canvas.configure(yscrollcommand=bar.set)
        bar.pack(side="right", fill="y")
        self.canvas.pack(side="left", fill="both", expand=True)
        self.canvas.bind("<Configure>", lambda e: self.canvas.itemconfigure(self.window, width=e.width))
        self.body.bind("<Configure>", lambda _: self.canvas.configure(scrollregion=self.canvas.bbox("all")))

    def reveal(self, widget):
        self.update_idletasks()
        top = widget.winfo_rooty() - self.body.winfo_rooty()
        height = self.canvas.winfo_height()
        current = self.canvas.canvasy(0)
        end = top + widget.winfo_height()
        if top < current + 20 or end > current + height-8:
            self.canvas.yview_moveto(max(0, top - height*.30) / max(1, self.body.winfo_height()))


def heading(parent, text, subtitle="", bottom=9):
    bar = ttk.Frame(parent)
    bar.pack(fill="x", pady=(1, bottom))
    mark = tk.Frame(bar, bg=TEAL, width=3, height=16)
    mark.pack(side="left", padx=(0, 8))
    ttk.Label(bar, text=text, style="Head.TLabel").pack(side="left")
    if subtitle:
        ttk.Label(bar, text=subtitle, style="Sub.TLabel").pack(side="left", padx=12)
    return bar


def note(parent, text="", **kwargs):
    label = ttk.Label(parent, text=text, style="Sub.TLabel", wraplength=480, justify="left", **kwargs)
    label.pack(fill="x", anchor="w", pady=(3, 7))
    label.bind("<Configure>", lambda e: label.configure(wraplength=max(180, e.width-5)))
    return label


def separator(parent):
    ttk.Separator(parent).pack(fill="x", pady=(10, 13))


def table(parent, headings, height=4):
    panel = ttk.Frame(parent)
    panel.pack(fill="x", expand=False, pady=(0, 6))
    tree = ttk.Treeview(panel, columns=[str(i) for i in range(len(headings))],
                        show="headings", height=height, selectmode="browse")
    for i, (title, width) in enumerate(headings):
        tree.heading(str(i), text=title)
        tree.column(str(i), anchor="center", width=width, minwidth=width, stretch=True)
    bar_y = ttk.Scrollbar(panel, command=tree.yview)
    bar_x = ttk.Scrollbar(panel, command=tree.xview, orient="horizontal")

    def scroll(bar, first, last):
        bar.set(first, last)
        if float(first) <= 0 and float(last) >= 1:
            bar.grid_remove()
        else:
            bar.grid()

    tree.configure(yscrollcommand=lambda a, b: scroll(bar_y, a, b),
                   xscrollcommand=lambda a, b: scroll(bar_x, a, b))
    tree.grid(row=0, column=0, sticky="nsew")
    bar_x.grid(row=1, column=0, sticky="ew")
    bar_y.grid(row=0, column=1, sticky="ns")
    panel.columnconfigure(0, weight=1)
    tree.tag_configure("alt", background="#f5f9fb")
    tree.bind("<Control-c>", lambda _: copy_selection(tree))
    return tree


def copy_selection(tree):
    selected = tree.selection()
    if selected:
        tree.clipboard_clear()
        values = tree.item(selected[0], "values")
        replace = str.maketrans("\t\r\n", "   ")
        tree.clipboard_append("\t".join(spreadsheet_cell(str(v).translate(replace)) for v in values))
    return "break"


def rows(tree, data, limit=7):
    tree.delete(*tree.get_children())
    tree.configure(height=min(max(len(data), 1), limit))
    for i, row in enumerate(data):
        tree.insert("", "end", values=row, tags=("alt",) if i % 2 else ())


def fmt(value, places=3):
    """Avoid showing a positive small quantity as zero or clipping large values."""
    if value is None:
        return "—"
    if value and (abs(value) < .5*10**(-places) or abs(value) >= 1e7):
        return f"{value:.4g}"
    return f"{value:,.{places}f}"
