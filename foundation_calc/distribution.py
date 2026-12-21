"""User-level Windows installation and explicit release update checks."""

from __future__ import annotations

import base64
from dataclasses import dataclass
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from . import __version__

REPOSITORY = "Maskicruis/civil-quantity-calculator"
REPOSITORY_URL = f"https://github.com/{REPOSITORY}"
RELEASES_URL = f"{REPOSITORY_URL}/releases"


@dataclass(frozen=True)
class UpdateInfo:
    current: str
    latest: str
    url: str
    update_available: bool


def _version_key(version: str) -> tuple:
    """Compare numeric SemVer, including prereleases, without third-party packages."""
    match = re.fullmatch(
        r"v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
        r"(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?"
        r"(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?", version.strip()
    )
    if not match:
        raise ValueError(f"不支持的版本号：{version}")
    major, minor, patch = (int(match.group(i)) for i in (1, 2, 3))
    prerelease = match.group(4)
    # SemVer numeric identifiers precede nonnumeric identifiers; a release
    # precedes no later prerelease of the same version.
    pieces = tuple((0, int(p)) if p.isdigit() else (1, p)
                   for p in prerelease.split(".")) if prerelease else ()
    return major, minor, patch, 1 if prerelease is None else 0, pieces


def check_for_updates() -> UpdateInfo:
    """Read official GitHub releases; never download or run code automatically."""
    request = Request(
        f"https://api.github.com/repos/{REPOSITORY}/releases/latest",
        headers={"Accept": "application/vnd.github+json",
                 "User-Agent": f"CivilQuantityCalculator/{__version__}"},
    )
    try:
        with urlopen(request, timeout=12) as response:
            data = json.loads(response.read(1_000_000).decode("utf-8"))
    except HTTPError as exc:
        if exc.code == 404:
            raise RuntimeError("GitHub 尚无正式发行版。请稍后重试，或打开 GitHub 查看源代码。") from exc
        if exc.code in (403, 429):
            raise RuntimeError("GitHub 请求次数受限，请稍后重试或直接打开发行页面。") from exc
        raise RuntimeError(f"检查更新失败：GitHub 返回 HTTP {exc.code}。") from exc
    except (URLError, TimeoutError, OSError, ValueError) as exc:
        raise RuntimeError("无法连接 GitHub。请检查网络后重试；离线计算不受影响。") from exc
    if not isinstance(data, dict) or not isinstance(data.get("tag_name"), str):
        raise RuntimeError("GitHub 发行信息格式错误。")
    tag = data["tag_name"]
    try:
        newer = _version_key(tag) > _version_key(__version__)
    except ValueError as exc:
        raise RuntimeError(str(exc)) from exc
    if data.get("draft") or data.get("prerelease"):
        newer = False
    # Build the destination ourselves: no untrusted URL is passed to a browser.
    url = f"{RELEASES_URL}/tag/{quote(tag, safe='')}"
    return UpdateInfo(__version__, tag.removeprefix("v"), url, newer)


def _ps_quote(value: str | Path) -> str:
    return "'" + str(value).replace("'", "''") + "'"


def _create_shortcuts(target: Path, arguments: str, working_directory: Path) -> None:
    script = "\n".join([
        "$ErrorActionPreference = 'Stop'",
        "$shell = New-Object -ComObject WScript.Shell",
        "$desktop = [Environment]::GetFolderPath('DesktopDirectory')",
        "$programs = [Environment]::GetFolderPath('Programs')",
        "foreach ($folder in @($desktop, $programs)) {",
        "  if ([string]::IsNullOrWhiteSpace($folder)) { continue }",
        "  [IO.Directory]::CreateDirectory($folder) | Out-Null",
        "  $shortcut = $shell.CreateShortcut([IO.Path]::Combine($folder, '工程量统计.lnk'))",
        f"  $shortcut.TargetPath = {_ps_quote(target)}",
        f"  $shortcut.Arguments = {_ps_quote(arguments)}",
        f"  $shortcut.WorkingDirectory = {_ps_quote(working_directory)}",
        "  $shortcut.Description = '工程量统计 - 基础工程量计算'",
        "  $shortcut.Save()",
        "}",
    ])
    encoded = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
    try:
        subprocess.run(
            ["powershell.exe", "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
            check=True, capture_output=True, timeout=30,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except (subprocess.SubprocessError, OSError) as exc:
        raise RuntimeError("程序文件已复制，但创建快捷方式失败。请从安装目录启动程序。") from exc


def install_app() -> Path:
    """Install for the current Windows user, with desktop/Start-menu shortcuts.

    A packaged EXE needs no Python. Developer source installs use the current
    Python interpreter and copy only runtime files, never project data.
    """
    if sys.platform != "win32":
        raise RuntimeError("安装快捷方式仅支持 Windows；其他平台可直接运行源代码。")
    local_app_data = os.environ.get("LOCALAPPDATA")
    if not local_app_data:
        raise RuntimeError("未找到当前用户的 LOCALAPPDATA 安装目录。")
    destination = Path(local_app_data) / "CivilQuantityCalculator"
    try:
        destination.mkdir(parents=True, exist_ok=True)
        if getattr(sys, "frozen", False):
            source = Path(sys.executable).resolve()
            installed = destination / "CivilQuantityCalculator.exe"
            if source != installed.resolve():
                shutil.copy2(source, installed)
            shortcut_target, arguments = installed, ""
        else:
            source_root = Path(__file__).resolve().parent.parent
            if source_root != destination.resolve():
                for package in ("foundation_calc", "assets"):
                    source = source_root / package
                    if source.exists():
                        shutil.copytree(source, destination / package, dirs_exist_ok=True,
                                        ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
                shutil.copy2(source_root / "run.py", destination / "run.py")
            pythonw = Path(sys.executable).with_name("pythonw.exe")
            if not pythonw.is_file():
                pythonw = Path(sys.executable)
            shortcut_target = pythonw
            arguments = f'"{destination / "run.py"}"'
            installed = destination / "run.py"
        _create_shortcuts(shortcut_target, arguments, destination)
    except (OSError, shutil.Error) as exc:
        raise RuntimeError(
            "安装失败，请检查目录权限或先关闭已安装的旧版本。"
            f"\n安装目录：{destination}"
        ) from exc
    return installed
