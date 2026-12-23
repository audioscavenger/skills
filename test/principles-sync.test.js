"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const REPO = path.join(__dirname, "..");
const TEMPLATE_FILE = path.join(REPO, "lib", "engineering-principles.md");
const DOCS_FILE = path.join(REPO, "docs", "engineering-principles.md");
const PLACEHOLDER = "@SKILLS_DEST@";
// Portable skills destination: must match the shipped docs copy, not a machine path.
const SKILLS_DEST = "~/.agents/skills/";

test("principles: docs match the rendered lib template", () => {
  // Arrange
  const template = fs.readFileSync(TEMPLATE_FILE, "utf8");
  const docs = fs.readFileSync(DOCS_FILE, "utf8");

  // Act: the template already supplies the directory separator.
  const rendered = template.replaceAll(`${PLACEHOLDER}/`, SKILLS_DEST);
  const templateHasPlaceholder = template.includes(PLACEHOLDER);
  const docsHavePlaceholder = docs.includes(PLACEHOLDER);

  assert.ok(templateHasPlaceholder, "lib template lost @SKILLS_DEST@"); // Assert
  assert.equal(docsHavePlaceholder, false, "docs copy contains @SKILLS_DEST@");
  assert.equal(docs, rendered, "docs/engineering-principles.md is stale");
});
