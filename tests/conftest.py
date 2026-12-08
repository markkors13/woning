"""Laat de pure modules testen zonder Home Assistant geïnstalleerd.

`custom_components/woning/__init__.py` importeert Home Assistant. Door de
pakketten hier als lege modules te registreren, kan `afval` direct
geïmporteerd worden zonder dat dat `__init__.py` draait.
"""

from __future__ import annotations

from pathlib import Path
import sys
import types

ROOT = Path(__file__).resolve().parents[1]


def _pakket(naam: str, pad: Path) -> None:
    if naam in sys.modules:
        return
    module = types.ModuleType(naam)
    module.__path__ = [str(pad)]
    sys.modules[naam] = module


_pakket("custom_components", ROOT / "custom_components")
_pakket("custom_components.woning", ROOT / "custom_components" / "woning")
