import { expect, test } from "@playwright/test";
import { openTool } from "./helpers";

test("JSON CSV direction changes preserve later columns and empty cells", async ({ page }) => {
  await openTool(page, "json-csv");
  const input = page.locator("textarea").nth(0);
  const output = page.locator("textarea").nth(1);
  await input.fill('[{"id":1},{"id":2,"email":"example@example.test"},{}]');
  await expect(output).toHaveValue(/^id,email\r?\n1,""\r?\n2,example@example.test\r?\n"",""$/);
  await page.getByRole("button", { name: "CSV → JSON" }).click();
  expect(JSON.parse(await output.inputValue())).toEqual([
    { id: "1", email: "" }, { id: "2", email: "example@example.test" }, { id: "", email: "" },
  ]);
  await page.getByRole("button", { name: "JSON → CSV" }).click();
  await input.fill('[{"id":null}, {"id":""}, {"id":3}]');
  await page.getByRole("button", { name: "CSV → JSON" }).click();
  expect(JSON.parse(await output.inputValue())).toEqual([{ id: "" }, { id: "" }, { id: "3" }]);
  await page.getByRole("button", { name: "JSON → CSV" }).click();
  await input.fill('[{"nested":{"a":1}}]');
  await expect(page.getByRole("alert")).toContainText("Flatten nested objects and arrays");
  await expect(output).toHaveValue("");
  await input.fill('[{"id":1},42]');
  await expect(page.getByRole("alert")).toContainText("array of objects");
});

test("CSV export escapes formula-like headers and values by default and offers explicit raw mode", async ({page}) => {
  await openTool(page, "json-csv");
  const input = page.getByLabel("JSON", {exact:true});
  const output = page.getByLabel("CSV", {exact:true});
  await input.fill('[{"=1+1":"=2+2","name":"Ada","count":-42}]');
  await expect(output).toHaveValue(/'=1\+1.*name,count\r?\n.*'=2\+2.*Ada,-42/);
  await page.getByRole("checkbox", {name:"Spreadsheet-safe export"}).uncheck();
  await expect(output).toHaveValue("=1+1,name,count\n=2+2,Ada,-42");
  await expect(page.getByText(/spreadsheet applications may run formula-like cells/)).toBeVisible();
  await page.getByRole("checkbox", {name:"Spreadsheet-safe export"}).check();
  await expect(output).toHaveValue(/'=1\+1/);
});

test("CSV import rejects duplicate and blank header names without producing renamed keys", async ({page}) => {
  await openTool(page,"json-csv");
  await page.getByRole("button",{name:"CSV → JSON"}).click();
  const input = page.getByLabel("CSV",{exact:true});
  const output = page.getByLabel("JSON",{exact:true});
  for (const csv of ["name,name\nAda,Lovelace","name,\nAda,Lovelace","a,a_1,a\n1,2,3"]) {
    await input.fill(csv);
    await expect(page.getByRole("alert")).toContainText("unique, nonempty headers");
    await expect(output).toHaveValue("");
  }
  await input.fill('"last,name",email\n"Doe, Ada",""');
  expect(JSON.parse(await output.inputValue())).toEqual([{"last,name":"Doe, Ada",email:""}]);
});

test("CSV safe mode rejects escaped-header collisions and raw mode is explicit", async ({page}) => {
  await openTool(page,"json-csv");
  await page.getByLabel("JSON",{exact:true}).fill(JSON.stringify([{"=amount":1,"'=amount":2}]));
  await expect(page.getByRole("alert")).toContainText("duplicate headers");
  await expect(page.getByLabel("CSV",{exact:true})).toHaveValue("");
  await page.getByRole("checkbox",{name:"Spreadsheet-safe export"}).uncheck();
  await expect(page.getByLabel("CSV",{exact:true})).toHaveValue("=amount,'=amount\n1,2");
});
