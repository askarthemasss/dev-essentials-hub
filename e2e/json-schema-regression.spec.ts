import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

const draft = "https://json-schema.org/draft/2020-12/schema";

test("JSON schema inherits conservative shared inference and preserves object members", async ({ page }) => {
  await openTool(page, "json-schema");
  const input = page.getByRole("textbox", { name: "JSON input" });
  const output = page.getByRole("textbox", { name: "JSON Schema" });
  const generate = page.getByRole("button", { name: "Generate schema" });
  const samples = [
    {
      input: '[1,"name",{"nested":true}]',
      expected: { $schema: draft, type: "array", items: {} },
    },
    {
      input: '[{"value":true},{"value":false}]',
      expected: {
        $schema: draft, type: "array",
        items: { type: "object", properties: { value: { type: "boolean" } }, required: ["value"] },
      },
    },
    {
      input: '{"__proto__":"ordinary name","constructor":1,"nested":[{"a":1},{"b":2}]}',
      expected: {
        $schema: draft,
        ...JSON.parse('{"type":"object","properties":{"__proto__":{"type":"string"},"constructor":{"type":"integer"},"nested":{"type":"array","items":{}}},"required":["__proto__","constructor","nested"]}'),
      },
    },
    { input: "[]", expected: { $schema: draft, type: "array", items: {} } },
  ];
  for (const sample of samples) {
    await input.fill(sample.input);
    await generate.click();
    await expect.poll(async () => {
      const value = await output.inputValue();
      return value ? JSON.parse(value) : null;
    }).toEqual(sample.expected);
  }
});

test("JSON schema reports complexity limits distinctly, clears output and recovers", async ({ page }) => {
  await openTool(page, "json-schema");
  const input = page.getByRole("textbox", { name: "JSON input" });
  const output = page.getByRole("textbox", { name: "JSON Schema" });
  const generate = page.getByRole("button", { name: "Generate schema" });
  await input.fill('{"id":1}');
  await generate.click();
  await expect(output).not.toHaveValue("");
  await input.fill("[".repeat(34) + "0" + "]".repeat(34));
  await generate.click();
  await expect(page.getByRole("alert")).toContainText("complexity limits");
  await expect(page.getByRole("alert")).not.toContainText("Invalid JSON");
  await expect(output).toHaveValue("");
  await input.fill("{");
  await generate.click();
  await expect(page.getByRole("alert")).toContainText("Invalid JSON");
  await input.fill("[true,false]");
  await generate.click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect.poll(async () => JSON.parse(await output.inputValue())).toEqual({
    $schema: draft, type: "array", items: { type: "boolean" },
  });
});
