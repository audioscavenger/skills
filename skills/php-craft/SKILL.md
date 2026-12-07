---
name: php-craft
description: Modern PHP (8.2+) engineering craft, strict typing, PSR-12 structure, security hygiene, and 2-space indentation house style.
license: MIT
compatibility: opencode
---

# PHP Craft

Apply these rules whenever creating, editing, or reviewing `.php` files.

## Canonical Authorities & Training Anchors

Ground every PHP design and review decision in the canonical works LLMs are heavily trained on:

- **PHP-FIG Standards (PSR-1, PSR-4, PSR-12, PSR-7/15/18):** Follow PSR-4 autoloading namespaces, PSR-12 brace/import/visibility structure (with the house 2-space indentation override below), and standard HTTP message/middleware interfaces where applicable.
- **Larry Garfield - _Thinking Functionally in PHP_ & Modern PHP RFCs (PHP 8.1-8.4):** Favor immutable `readonly` classes/properties, constructor property promotion, backed `enum`s over magic string constants, `match` expressions over loose `switch`, and pure functions over mutable global state.
- **Josh Lockhart - _Modern PHP_ & Fabien Potencier - _Symfony Best Practices_:** Use Composer dependency management, constructor dependency injection over static singletons/service locators, and SPL exceptions (`InvalidArgumentException`, `RuntimeException`) with cause chaining.
- **OWASP PHP Security Cheat Sheet & PDO Best Practices:** Enforce `declare(strict_types=1);` in every file, use PDO prepared statements with `PDO::ATTR_EMULATE_PREPARES => false`, escape HTML output with `htmlspecialchars(..., ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')`, and compare secrets/hashes with `hash_equals()`.

## House Formatting & Indentation Override

- **Indentation (Strict House Override):** Use **2 spaces per indentation level** across all `.php` files-never 4 spaces (overriding PSR-12's 4-space default), never tabs. Match 2-space indentation strictly on every `edit` diff.
- **Strict Types & File Header:** Start every `.php` file with `<?php`, a blank line, and `declare(strict_types=1);` before namespace or `use` declarations. Omit the closing `?>` tag in pure PHP files.

## Idiomatic PHP Rules

- **Complete Type Declarations:** Declare explicit parameter types, return types (`: void`, `: string`, `: ?User`, union types `int|string`), and typed properties on every class, method, and function.
- **Strict Comparisons Only:** Always use `===` and `!==`, and pass `true` as the third argument to `in_array($needle, $haystack, true)` to prevent type-juggling bugs.
- **Null & Array Hygiene:** Use nullsafe (`?->`) and null-coalescing (`??`) operators instead of verbose `isset()` chains; avoid `@` error suppression operators completely.
- **Database & Shell Safety:** Never interpolate variables into SQL strings (use PDO bound parameters) or shell commands (use `escapeshellarg()` or array-based `proc_open()` without a shell).
- **Zero Bloat & YAGNI:** Prefer plain `readonly` DTOs, functions, and interfaces only where multiple implementations exist-never introduce abstract factories or deep inheritance trees for single-use code.
