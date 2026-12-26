export type XmlTokenType =
  | "open"
  | "close"
  | "self"
  | "text"
  | "comment"
  | "cdata"
  | "declaration"
  | "doctype";

export interface XmlToken {
  type: XmlTokenType;
  value: string;
}

function findTagEnd(source: string, start: number): number {
  let quote = "";
  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (quote) {
      if (character === quote) quote = "";
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === ">") {
      return index;
    }
  }
  return -1;
}

function findDeclarationEnd(source: string, start: number): number {
  let quote = "";
  let bracketDepth = 0;

  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (quote) {
      if (character === quote) quote = "";
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === "[") {
      bracketDepth += 1;
    } else if (character === "]") {
      bracketDepth = Math.max(0, bracketDepth - 1);
    } else if (character === ">" && bracketDepth === 0) {
      return index;
    }
  }
  return -1;
}

/**
 * Splits XML into tags, text, comments, CDATA and declarations. Unlike a
 * regular-expression split, a ">" inside a quoted attribute value does not
 * end the tag.
 */
export function tokenizeXml(source: string): XmlToken[] {
  const tokens: XmlToken[] = [];
  let index = 0;

  const pushText = (end: number) => {
    if (end > index) tokens.push({ type: "text", value: source.slice(index, end) });
    index = end;
  };

  while (index < source.length) {
    if (source[index] !== "<") {
      const next = source.indexOf("<", index);
      pushText(next === -1 ? source.length : next);
      continue;
    }

    const rest = source.slice(index);

    if (rest.startsWith("<!--")) {
      const end = source.indexOf("-->", index + 4);
      if (end !== -1) {
        tokens.push({ type: "comment", value: source.slice(index, end + 3) });
        index = end + 3;
        continue;
      }
    } else if (rest.startsWith("<![CDATA[")) {
      const end = source.indexOf("]]>", index + 9);
      if (end !== -1) {
        tokens.push({ type: "cdata", value: source.slice(index, end + 3) });
        index = end + 3;
        continue;
      }
    } else if (rest.startsWith("<?")) {
      const end = source.indexOf("?>", index + 2);
      if (end !== -1) {
        tokens.push({ type: "declaration", value: source.slice(index, end + 2) });
        index = end + 2;
        continue;
      }
    } else if (/^<![A-Za-z]/.test(rest)) {
      const end = findDeclarationEnd(source, index + 2);
      if (end !== -1) {
        tokens.push({ type: "doctype", value: source.slice(index, end + 1) });
        index = end + 1;
        continue;
      }
    } else {
      const end = findTagEnd(source, index + 1);
      if (end !== -1) {
        const value = source.slice(index, end + 1);
        if (value.startsWith("</")) {
          tokens.push({ type: "close", value });
        } else if (/\/\s*>$/.test(value)) {
          tokens.push({ type: "self", value });
        } else {
          tokens.push({ type: "open", value });
        }
        index = end + 1;
        continue;
      }
    }

    // A "<" that does not start a complete construct is part of the text.
    const next = source.indexOf("<", index + 1);
    pushText(next === -1 ? source.length : next);
  }

  return tokens;
}

interface ElementSpan {
  start: number;
  end: number;
  name: string;
  hasElement: boolean;
  preserve: boolean;
}

function tagName(token: XmlToken): string | undefined {
  return token.value.match(/^<\/?([^\s/>]+)/)?.[1];
}

function preservesSpace(token: XmlToken): boolean {
  // Read whole quoted attributes; a string inside a different attribute is
  // not an xml:space directive. Preserve unknown/entity-valued directives
  // conservatively rather than risking a whitespace mutation.
  for (const attribute of token.value.matchAll(/([^\s=<>/"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    if (attribute[1] === "xml:space" && (attribute[2] ?? attribute[3]) !== "default") return true;
  }
  return false;
}

/**
 * Indent element-only content. Text-only, mixed, CDATA and xml:space
 * subtrees are copied verbatim. Inline whitespace between child elements
 * may itself be significant; only existing newline indentation is replaced.
 * Malformed/unbalanced markup is left as supplied.
 */
export function formatXml(source: string): string {
  const tokens = tokenizeXml(source);
  if (!tokens.some((token) => token.type === "open" || token.type === "self")) {
    return tokens.some((token) => token.type === "close") ? source : source.trim();
  }
  const spans = new Map<number, ElementSpan>();
  const stack: ElementSpan[] = [];

  // Identify protected subtrees in a linear pass, before formatting. A
  // preserved ancestor will be copied in full, including inherited space.
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const parent = stack.at(-1);
    if (token.type === "open") {
      const name = tagName(token);
      if (!name) return source;
      if (parent) parent.hasElement = true;
      if (stack.length >= 256) return source; // Bound indentation growth for deeply nested documents.
      stack.push({ start: i, end: i, name, hasElement: false, preserve: preservesSpace(token) });
    } else if (token.type === "self") {
      if (parent) parent.hasElement = true;
    } else if (token.type === "close") {
      if (!parent || parent.name !== tagName(token)) return source;
      parent.end = i;
      spans.set(parent.start, parent);
      stack.pop();
    } else if (parent && (
      token.type === "cdata" ||
      (token.type === "text" && (/[^ \t\r\n]/.test(token.value) || !/[\r\n]/.test(token.value)))
    )) {
      parent.preserve = true;
    } else if (!parent && token.type === "text" && token.value.trim()) return source;
  }
  if (stack.length) return source;

  const lines: string[] = [];
  let depth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === "text") continue; // Only newline indentation remains here.
    if (token.type === "close") depth = Math.max(0, depth - 1);
    const span = spans.get(i);
    if (span && (span.preserve || !span.hasElement)) {
      lines.push("  ".repeat(depth) + tokens.slice(i, span.end + 1).map((item) => item.value).join(""));
      i = span.end;
      continue;
    }
    lines.push("  ".repeat(depth) + token.value);
    if (token.type === "open") depth++;
  }
  return lines.join("\n");
}
