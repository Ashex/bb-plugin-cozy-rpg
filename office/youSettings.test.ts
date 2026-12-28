// The "You" row in the settings, rendered. While you're the built-in figure it offers your whole
// look: the figure chips, and Customize… for the look editor. While your rpg.actor character plays
// you, the look is theirs, so only your pronouns remain. node strips types from .ts but doesn't read
// .tsx, so this one file loads the component through TypeScript's own JSX transform.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { resetParty, setParty } from "./rpg/party.ts";
import { themeById } from "./themes/index.ts";
import { DEFAULT_YOU, PRONOUNS, withFigure, type You } from "./you.ts";

const hooks = registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith(".tsx")) return nextLoad(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", shortCircuit: true, source: outputText };
  },
});
const { YouRow } = await import("./YouSettings.tsx");
hooks.deregister();

const ME = "did:plc:you";

/** The row as the settings show it (server-rendered: no canvas is painted, no effect runs). */
function row(you: You = DEFAULT_YOU): string {
  return renderToStaticMarkup(createElement(YouRow, { you, theme: themeById("guild"), onChange: () => {}, onCustomize: () => {} }));
}

/** The radio button a chip group has checked. */
function checked(html: string, label: string): boolean {
  return new RegExp(`<button[^>]*aria-checked="true"[^>]*>${label}</button>`).test(html);
}

/** How the pronoun chips word a pick. */
const said = (p: You["pronouns"]): string => PRONOUNS.find((o) => o.id === p)!.label;

beforeEach(() => resetParty());

test("the built-in figure picks its look: the figure chips, and Customize… for the editor", () => {
  const html = row();
  assert.match(html, /aria-label="Figure"/);
  assert.match(html, />Customize…<\/button>/);
  assert.doesNotMatch(html, /aria-label="Pronouns"/, "pronouns are in the editor, as before");
  assert.match(html, /class="chq-you-preview"/, "you see yourself");
});

test("played by your rpg.actor character, the look editor is gone and only pronouns remain", () => {
  setParty(ME, []);
  const html = row();
  assert.doesNotMatch(html, /Customize…/, "nothing opens the look editor");
  assert.doesNotMatch(html, /aria-label="Figure"/, "the figure chips would change nothing the character wears");
  assert.match(html, /rpg\.actor/, "says where the look comes from");
  assert.match(html, /class="chq-you-preview"/, "you still see yourself: the character, once its sheet is in");
  assert.match(html, /aria-label="Pronouns"/);
  assert.ok(checked(html, said(DEFAULT_YOU.pronouns)), "your pronouns, still picked");
  assert.ok(checked(row(withFigure(DEFAULT_YOU, "woman")), said("she")), "and still yours to change");
});

test("without a party again, the look editor is back", () => {
  setParty(ME, []);
  setParty(null, []);
  const html = row();
  assert.match(html, /aria-label="Figure"/);
  assert.match(html, />Customize…<\/button>/);
  assert.doesNotMatch(html, /aria-label="Pronouns"/);
});
