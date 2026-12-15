import ts from "typescript";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const extract = process.argv.includes("--extract");
const dictionary = extract
  ? {}
  : JSON.parse(readFileSync("translations/zh-CN.json", "utf8"));
const used = new Map();
const display =
  /^(?:aria-label|aria-description|placeholder|reads|footer|subject|label|title|description|detail|body|heading|hint|caption|empty|message|help|subtitle|header|tooltip|actionLabel|confirmLabel|cancelLabel|emptyLabel|summary|children|alt|text|srLabel|loadingLabel|fallback|note|errorMessage|eyebrow|prefix|suffix|singular|plural|noun|explanation|lead|copy|prompt|reason)$/;
const skip =
  /^(?:id|name|value|kind|key|icon|role|className|class|type|status|field|method|size|style|variant|href|url|target|data-.+|accessorKey|path|slug|color|width|height|order|format|code|country|locale|queryKey|sort|dataKey|align|rel|pattern|autoComplete|shortcut|testId|as|mode|event|side|position|fontFamily|timeZone|unit|fileName|download|direction|htmlFor)$/;
let occurrences = 0;
for (const file of readdirSync("src", { recursive: true }).sort()) {
  if (
    !/\.tsx?$/.test(file) ||
    /\.test\.|\.spec\.|\.d\.ts$|(^|\/)(legal|privacy|terms|whats-new|api|i18n|tokens|fixtures|generated|testing|__tests__)(\/|$)|\/(search-params|queries|csv|countries|language-names|localizations|brand|streaming-segment-guard|time-zones)\./.test(
      file,
    )
  )
    continue;
  const path = "src/" + file;
  if (
    file === "components/actions/action-trend-chart.ts" ||
    file === "components/auth/field-error.ts"
  )
    continue;
  if (file === "lib/country-names.ts" || file.endsWith("/LanguageToggle.tsx"))
    continue;
  const input = readFileSync(path, "utf8");
  const src = ts.createSourceFile(path, input, ts.ScriptTarget.Latest, true);
  const edits = [];
  function visit(n) {
    ts.forEachChild(n, visit);
    const jsx = ts.isJsxText(n);
    const template = ts.isTemplateExpression(n);
    if (!jsx && !template && !ts.isStringLiteralLike(n)) return;
    const p = n.parent;
    if (
      ts.isLiteralTypeNode(p) ||
      ts.isImportDeclaration(p) ||
      ts.isExportDeclaration(p) ||
      ts.isElementAccessExpression(p) ||
      ts.isCaseClause(p) ||
      ts.isComputedPropertyName(p) ||
      p.name === n ||
      ts.isTaggedTemplateExpression(p) ||
      ts.isEnumMember(p)
    )
      return;
    if (
      ts.isBinaryExpression(p) &&
      !["||", "??", "&&", "+"].includes(p.operatorToken.getText(src))
    )
      return;
    const key = p.name?.getText(src).replace(/^['"]|['"]$/g, "") ?? "";
    if (skip.test(key) || (ts.isJsxAttribute(p) && !display.test(key))) return;
    const direct =
      jsx ||
      display.test(key) ||
      (ts.isJsxExpression(p) && !ts.isJsxAttribute(p.parent));
    const args = template ? n.templateSpans.map((s) => s.expression) : [];
    const raw = template
      ? n.head.text +
        n.templateSpans.map((s, i) => "{" + i + "}" + s.literal.text).join("")
      : n.text;
    const text = raw.trim().replace(/\s+/g, " ");
    if (
      /^(?:Bearer |Header\s+Authorization:|Roboto,)|sans-serif|monospace/.test(
        text,
      )
    )
      return;
    if (
      file === "lib/mcp-snippets.ts" &&
      !["location", "label", "description", "hint"].includes(key)
    )
      return;
    if (
      /^[a-z]+$/.test(text) &&
      !jsx &&
      !ts.isJsxAttribute(p) &&
      !ts.isJsxExpression(p) &&
      !["label", "caption", "hint", "plural", "singular", "noun"].includes(key)
    )
      return;
    if (
      /^(?:[a-z-]+\.[a-z]+|[a-z]+(?:-[a-z]+)+)$/.test(text) ||
      text.includes('[role="')
    )
      return;
    if (
      !/[a-z]{2}/i.test(text) ||
      text.includes("\n") ||
      /https?:|^[/@.]|^[A-Z0-9._-]+$|[<>]|^[a-z][\w.-]*@|^[-a-z0-9]+:[a-z]|(?:^|\s)(?:sm:|lg:|md:|bg-|text-|px-|py-|w-|h-|gap-|border-|min-|max-|items-|justify-|rounded-|font-|size-|grid-|flex-|data-\[)/.test(
        text,
      )
    )
      return;
    if (
      /^(?:use (?:client|server|cache)|hidden |flex |inline |grid |block )/.test(
        text,
      )
    )
      return;
    if (
      !direct &&
      !/^(?:[A-Z] [a-z]|[A-Z][a-z]+|[A-Z]{2,} |[A-Z][a-z]*[A-Z][a-z]+ |[0-9{].* [a-z]|[a-z]+ [a-z]+)/.test(
        text,
      )
    )
      return;
    if (
      !direct &&
      !text.includes(" ") &&
      (!/^[A-Z][a-z]+[.?!…]?$/.test(text) ||
        (ts.isCallExpression(p) &&
          !/rule|toast|Label|label|message|plural|format|copy|hint|title|description|column|heading|tip|error/i.test(
            p.expression.getText(src),
          )))
    )
      return;
    if (
      !direct &&
      ts.isCallExpression(p) &&
      /^(?:Error|Date|URL|fetch|import)$|\.(?:includes|endsWith|startsWith|matches|set|has|add|get|replace|replaceAll|split|push|join|indexOf|slice|test|querySelector|createElement|setAttribute|addEventListener|removeEventListener)$/.test(
        p.expression.getText(src),
      )
    )
      return;
    if (
      ts.isNewExpression(p) ||
      ts.isExpressionStatement(p) ||
      /(?:^|\.)[a-z]+[A-Z]\w+$/.test(text)
    )
      return;
    if (!used.has(text)) used.set(text, []);
    used.get(text).push(file);
    if (!Object.hasOwn(dictionary, text)) return;
    const tr = dictionary[text];
    const slots = (s) =>
      [...s.matchAll(/\{\d+\}/g)]
        .map((m) => m[0])
        .sort()
        .join();
    if (!tr || slots(text) !== slots(tr))
      throw Error("Invalid arguments for " + text);
    const value =
      raw.slice(0, raw.length - raw.trimStart().length) +
      tr +
      raw.slice(raw.trimEnd().length);
    let start = jsx ? n.pos : n.getStart(src);
    const end = n.end;
    let result = JSON.stringify(value);
    if (jsx)
      result = value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\{/g, "&#123;")
        .replace(/\}/g, "&#125;");
    if (ts.isJsxAttribute(p)) result = "{" + result + "}";
    if (template) {
      const expressions = args.map((a) => apply(a.getStart(src), a.end));
      result =
        String.fromCharCode(96) +
        value
          .replace(/[\\$`]/g, "\\$&")
          .replace(/\{(\d+)\}/g, (_, i) => "$" + "{" + expressions[i] + "}") +
        String.fromCharCode(96);
      while (edits.length && edits.at(-1).start >= start) edits.pop();
    }
    edits.push({ start, end, result });
    occurrences++;
  }
  function apply(start, end) {
    let output = input.slice(start, end);
    for (const edit of edits.slice().reverse()) {
      if (edit.start >= start && edit.end <= end)
        output =
          output.slice(0, edit.start - start) +
          edit.result +
          output.slice(edit.end - start);
    }
    return output;
  }
  visit(src);
  if (edits.length) writeFileSync(path, apply(0, input.length));
}
if (extract) console.log(JSON.stringify(Object.fromEntries(used)));
else console.log("Localized", occurrences, "strings");
