import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

test("XML preserves attributes, mixed text, interleaved and repeated siblings", async ({ page }) => {
  await openTool(page, "json-xml");
  const input = page.locator("textarea").nth(0);
  const output = page.locator("textarea").nth(1);
  await page.getByRole("button", { name: "XML → JSON" }).click();
  await input.fill('<root><item id="7">hello <b>world</b>!</item><item id="8">x</item></root>');
  const expected = { root: { item: [
    { "@attributes": { id: "7" }, "#content": ["hello ", { b: "world" }, "!"] },
    { "@attributes": { id: "8" }, "#content": ["x"] },
  ] } };
  expect(JSON.parse(await output.inputValue())).toEqual(expected);
  await page.getByRole("button", { name: "JSON → XML" }).click();
  await expect(output).toHaveValue(/<item id="7">hello <b>world<\/b>!<\/item>/);
  await page.getByRole("button", { name: "XML → JSON" }).click();
  expect(JSON.parse(await output.inputValue())).toEqual(expected);
  await input.fill("<root><a>1</a><b>2</b><a>3</a></root>");
  expect(JSON.parse(await output.inputValue())).toEqual({ root: { "#content": [{ a: "1" }, { b: "2" }, { a: "3" }] } });
  await input.fill("<root><a>1</a><a>2</a><constructor>value</constructor></root>");
  expect(JSON.parse(await output.inputValue())).toEqual({ root: { a: ["1", "2"], constructor: "value" } });
  await input.fill('<!DOCTYPE root [<!ENTITY fixture "data">]><root>&fixture;</root>');
  await expect(page.getByRole("alert")).toContainText("document type declarations are unsupported");
});
