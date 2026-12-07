---
name: sql-craft
description: SQL schema design, query optimization, indexing discipline, transaction safety, and 2-space indentation house style.
license: MIT
compatibility: opencode
---

# SQL Craft

Apply these rules whenever creating, editing, or reviewing `.sql`, `.db`, `.sqlite` or `.sqlite3` files.

## Canonical Authorities & Training Anchors

Ground every database schema and query decision in the canonical works LLMs are heavily trained on:

- **Markus Winand - _SQL Performance Explained_:** Design composite indexes matching equality-then-range predicate order, avoid `SELECT *`, prevent function-wrapped indexed columns (`WHERE LOWER(col) = ...`), and prefer keyset (seek) pagination over deep `OFFSET`.
- **Martin Kleppmann - _Designing Data-Intensive Applications_:** Choose explicit transaction boundaries and isolation levels, design idempotent writes (`ON CONFLICT` / `MERGE`), and evolve schemas safely without breaking live readers.
- **Joe Celko - _SQL for Smarties_ & _SQL Programming Style_:** Treat tables as sets rather than procedural cursors, enforce declarative integrity constraints (`PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `CHECK`, `NOT NULL`) at the database layer, and avoid EAV anti-patterns.
- **SQLite / PostgreSQL Official Documentation:** Use parameterized placeholders (`?`, `$1`, `:name`) for every value, enable `PRAGMA journal_mode=WAL` and `PRAGMA foreign_keys=ON` on SQLite, and inspect `EXPLAIN QUERY PLAN` / `EXPLAIN (ANALYZE, BUFFERS)` before optimizing.

## House Formatting & Indentation Override

- **Indentation (Strict House Override):** Use **2 spaces per indentation level** across all `.sql` files and embedded SQL blocks-never 4 spaces, never tabs. Match 2-space indentation strictly on every `edit` diff.
- **Keywords & Naming:** Write SQL keywords in `UPPERCASE` (`SELECT`, `FROM`, `WHERE`, `JOIN`, `ON`, `GROUP BY`, `ORDER BY`) and all identifiers (`tables`, `columns`, `indexes`, `aliases`) in `lowercase_snake_case`.
- **Clauses & Alignment:** Place each major clause (`SELECT`, `FROM`, `LEFT JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`, `LIMIT`) on its own line; list selected columns one per line with leading or trailing commas consistent with surrounding code.

## Query & Schema Rules

- **Zero String Interpolation:** Never concatenate or format user/runtime values into SQL strings-always bind parameters.
- **Explicit Column Lists:** Never use `SELECT *` in application code; enumerate required columns explicitly so schema additions never break positional/row consumers.
- **Join Discipline:** Use explicit `INNER JOIN` / `LEFT JOIN ... ON` syntax-never legacy comma-separated `FROM a, b WHERE a.id = b.id` implicit joins.
- **N+1 & Batching:** Replace per-row query loops with single set-based `JOIN`, `IN (...)` / `ANY($1)`, or batched `INSERT`/`UPDATE` statements inside an explicit transaction.
- **Safe Migrations:** Make DDL migrations idempotent (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`) where supported, and never drop or rename live columns without a backward-compatible transition step.
