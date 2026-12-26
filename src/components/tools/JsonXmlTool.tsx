import { parseSafeJson } from "@/lib/safeJson";
import { useState } from "react";
import DualPane from "./DualPane";
import { Button } from "@/components/ui/button";
import { isConversionResult } from "@/lib/conversion";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeTag(name: string): string {
  const sanitized = name.trim().replace(/[^a-zA-Z0-9_.-]/g, "_");
  if (!sanitized) return "item";
  return /^[a-zA-Z_]/.test(sanitized) ? sanitized : `_${sanitized}`;
}

function xmlName(name: string): string {
  if (!/^[\p{L}_][\p{L}\p{N}\p{M}_.:-]*$/u.test(name)) throw new Error(`Invalid XML name: "${name}"`);
  return name;
}

function toXml(value: unknown, tag: string, indent: string, preserveNames = false): string {
  if (value === null || value === undefined) return `${indent}<${tag}/>`;

  if (Array.isArray(value)) {
    if (value.length === 0) return `${indent}<${tag}/>`;
    return value.map((item) => toXml(item, tag, indent, preserveNames)).join("\n");
  }

  if (isRecord(value)) {
    if (Object.prototype.hasOwnProperty.call(value, "@attributes") || Object.prototype.hasOwnProperty.call(value, "#content")) {
      if (Object.keys(value).some((key) => key !== "@attributes" && key !== "#content")) {
        throw new Error("An ordered XML element can only contain @attributes and #content.");
      }
      const attributes = value["@attributes"] ?? {};
      const content = value["#content"] ?? [];
      if (!isRecord(attributes) || !Array.isArray(content)) {
        throw new Error("Expected an @attributes object and a #content array.");
      }
      const attrs = Object.entries(attributes).map(([key, attr]) => {
        if (typeof attr !== "string") throw new Error("XML attribute values must be strings.");
        return ` ${xmlName(key)}="${escapeXml(attr)}"`;
      }).join("");
      const children = content.map((child) => {
        if (typeof child === "string") return escapeXml(child);
        if (!isRecord(child) || Object.keys(child).length !== 1) {
          throw new Error("Each #content entry must be text or a single named child element.");
        }
        const [key, childValue] = Object.entries(child)[0];
        return toXml(childValue, xmlName(key), "", true);
      }).join("");
      return `${indent}<${tag}${attrs}>${children}</${tag}>`;
    }
    const entries = Object.entries(value);
    if (entries.length === 0) return `${indent}<${tag}/>`;
    const children = entries.map(([key, child]) => toXml(child, preserveNames ? xmlName(key) : sanitizeTag(key), `${indent}  `, preserveNames)).join("\n");
    return `${indent}<${tag}>\n${children}\n${indent}</${tag}>`;
  }

  return `${indent}<${tag}>${escapeXml(String(value))}</${tag}>`;
}

function jsonToXml(source: string, preserveRoot = false): string {
  const parsed: unknown = parseSafeJson(source);
  if (preserveRoot) {
    if (!isRecord(parsed) || Object.keys(parsed).length !== 1) {
      throw new Error("The XML-derived JSON must contain one root element.");
    }
    const [tag, value] = Object.entries(parsed)[0];
    return `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(value, xmlName(tag), "", true)}`;
  }
  let body: string;

  if (Array.isArray(parsed)) {
    body = parsed.map((item) => toXml(item, "item", "  ")).join("\n");
  } else if (isRecord(parsed)) {
    body = Object.entries(parsed)
      .map(([key, value]) => toXml(value, sanitizeTag(key), "  "))
      .join("\n");
  } else {
    body = toXml(parsed, "value", "  ");
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<root>\n${body}\n</root>`;
}

function elementToValue(element: Element): unknown {
  const children = Array.from(element.children);
  const attributes = Object.fromEntries(Array.from(element.attributes, ({ name, value }) => [name, value]));
  const nodes = Array.from(element.childNodes).filter(
    (node) => node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE || node.nodeType === Node.ELEMENT_NODE,
  );
  if (!children.length && !element.attributes.length) return element.textContent ?? "";

  let preserveSpace = false;
  for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
    const space = ancestor.getAttribute("xml:space");
    if (space) {
      preserveSpace = space === "preserve";
      break;
    }
  }
  // Ignore indentation between element-only children, but keep meaningful text,
  // CDATA, inline spaces, and explicitly preserved whitespace in their original order.
  const hasMixedText = children.length > 0 && nodes.some((node) =>
    node.nodeType === Node.CDATA_SECTION_NODE || (
      node.nodeType === Node.TEXT_NODE &&
      (preserveSpace || /\S/.test(node.textContent ?? "") || !/[\r\n]/.test(node.textContent ?? ""))
    ));
  // Grouping repeated siblings in the compact representation would reorder
  // interleaved tags. Use the ordered representation for those cases too.
  const seen = new Set<string>();
  let previous = "";
  const interleaved = children.some((child) => {
    const key = child.tagName;
    const repeated = key !== previous && seen.has(key);
    seen.add(key);
    previous = key;
    return repeated;
  });
  if (element.attributes.length || hasMixedText || interleaved) {
    const content = nodes.filter((node) =>
      node.nodeType === Node.ELEMENT_NODE || !children.length || hasMixedText ||
      node.nodeType === Node.CDATA_SECTION_NODE || /\S/.test(node.textContent ?? ""),
    ).map((node) => node.nodeType === Node.ELEMENT_NODE
      ? { [(node as Element).tagName]: elementToValue(node as Element) }
      : node.textContent ?? "");
    return {
      ...(element.attributes.length ? { "@attributes": attributes } : {}),
      "#content": content,
    };
  }

  const result: Record<string, unknown> = Object.create(null);
  for (const child of children) {
    const key = child.tagName;
    const value = elementToValue(child);
    if (!Object.prototype.hasOwnProperty.call(result, key)) {
      result[key] = value;
    } else if (Array.isArray(result[key])) {
      (result[key] as unknown[]).push(value);
    } else {
      result[key] = [result[key], value];
    }
  }
  return result;
}

function xmlToJson(source: string): string {
  if (/<!DOCTYPE\s/i.test(source)) throw new Error("XML document type declarations are unsupported.");
  const document = new DOMParser().parseFromString(source, "application/xml");
  const parserError = document.getElementsByTagName("parsererror")[0];
  if (parserError) {
    throw new Error(parserError.textContent?.split("\n")[0]?.trim() || "Invalid XML");
  }

  const root = document.documentElement;
  if (!root) throw new Error("Invalid XML: missing root element");

  return JSON.stringify({ [root.tagName]: elementToValue(root) }, null, 2);
}

const JsonXmlTool = () => {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"json-to-xml" | "xml-to-json">("json-to-xml");
  const [preserveRoot, setPreserveRoot] = useState(false);

  let output = "";
  let error = "";
  if (input.trim()) {
    try {
      output = mode === "json-to-xml" ? jsonToXml(input, preserveRoot) : xmlToJson(input);
    } catch (caught) {
      error = `Invalid ${mode === "json-to-xml" ? "JSON" : "XML"}: ${
        caught instanceof Error ? caught.message : "the document could not be converted"
      }. Check quotes, tags and closing brackets.`;
    }
  }

  const switchMode = (nextMode: "json-to-xml" | "xml-to-json") => {
    if (nextMode === mode) return;
    const validOutput = isConversionResult(output);
    if (validOutput) setInput(output);
    setPreserveRoot(nextMode === "json-to-xml" && validOutput);
    setMode(nextMode);
  };

  return (
    <div className="space-y-3">
    <DualPane
      input={input}
      output={output}
      error={error || undefined}
      onInputChange={setInput}
      inputLabel={mode === "json-to-xml" ? "JSON" : "XML"}
      outputLabel={mode === "json-to-xml" ? "XML" : "JSON"}
      inputPlaceholder={mode === "json-to-xml" ? "Paste JSON here…" : "Paste XML here…"}
      actions={
        <>
          <Button
            size="sm"
            variant={mode === "json-to-xml" ? "default" : "secondary"}
            onClick={() => switchMode("json-to-xml")}
          >
            JSON → XML
          </Button>
          <Button
            size="sm"
            variant={mode === "xml-to-json" ? "default" : "secondary"}
            onClick={() => switchMode("xml-to-json")}
          >
            XML → JSON
          </Button>
        </>
      }
    />
    <p className="text-xs text-muted-foreground">XML attributes use <code>@attributes</code>. Mixed or interleaved content uses <code>#content</code>, an ordered array of text and named child elements. Switching XML → JSON → XML preserves the root and this structure. Comments, processing instructions and formatting-only indentation are not included; document type declarations are unsupported.</p>
    </div>
  );
};

export default JsonXmlTool;
