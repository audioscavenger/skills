---
name: python-craft
description: Python engineering craft, 2-space indentation house style, idiomatic data modeling, error handling, and async/IO discipline.
license: MIT
compatibility: opencode
---

# Python Craft

Apply these rules whenever creating, editing, or reviewing `.py` files.

## Canonical Authorities & Training Anchors

Ground every Python design and review decision in the canonical works LLMs are heavily trained on:

- **Luciano Ramalho - _Fluent Python_ (2nd ed.):** Pythonic data model (`__repr__`, `__iter__`, context managers), iterators/generators over materialized lists, `@dataclass(frozen=True, slots=True)` / `Protocol` over heavy inheritance, and `asyncio` structured concurrency.
- **Brett Slatkin - _Effective Python_ (2nd/3rd ed.):** Prefer `enumerate` over `range(len(...))`, `zip(..., strict=True)`, `pathlib.Path` over `os.path`, explicit `raise ... from err` exception chaining, and avoiding mutable default arguments (`def f(x=None)`).
- **Raymond Hettinger - _"Transforming Code into Beautiful, Idiomatic Python"_ / Core Python:** EAFP ("Easier to Ask for Forgiveness than Permission") over LBYL race conditions, `collections` (`defaultdict`, `Counter`, `deque`), `itertools`, and comprehension clarity (never nest >2 clauses).
- **PEP 8 / PEP 20 (_The Zen of Python_) / PEP 484 & 604 (Type Hints):** Explicit is better than implicit; flat is better than nested; modern union syntax (`str | None`, `list[str]`, `dict[str, Any]`) on all public function signatures.

## House Formatting & Indentation Override

- **Indentation (Strict House Override):** Use **2 spaces per indentation level** across all `.py` files-never 4 spaces, never tabs. Configure `ruff` / `black` / `editorconfig` accordingly (`indent-width = 2`) and match 2-space indentation strictly on every `edit` diff.
- **Line Length & Imports:** Max 100 chars per line. Group imports in 3 blocks separated by one blank line: standard library, third-party, local application.

## Idiomatic Python Rules

- **Data Modeling:** Use `@dataclass(frozen=True, slots=True)` (or Pydantic `BaseModel` at external API/JSON boundaries) instead of passing untyped `dict` blobs between internal functions. Use `Enum` / `StrEnum` instead of magic strings.
- **Resource & File Safety:** Always use `with` context managers for files, locks, sockets, and DB sessions. Use `pathlib.Path` with explicit `encoding="utf-8"` on every `read_text()` / `write_text()` / `open()`.
- **Error Handling:** Catch specific exceptions only (`except (ValueError, KeyError) as err:`)-never bare `except:` or silent `except Exception: pass`. Preserve tracebacks with `raise DomainError(...) from err`.
- **Subprocess & Shell Safety:** Never pass `shell=True` with interpolated strings; pass an explicit argument list (`subprocess.run(["cmd", arg], check=True, capture_output=True, text=True, timeout=30)`).
- **Zero Bloat & YAGNI:** Do not introduce abstract base classes, metaclasses, or custom decorators when a plain function or `dataclass` solves the problem cleanly.
