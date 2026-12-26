import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./helpers";

test.describe("social page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/social");
    await expect(page.getByRole("heading",{name:"Social data"})).toBeVisible();
  });
  test("shows catalogue, local setup, and MCP tool documentation",async({page})=>{
    await expect(page.getByText(/17 free endpoints/).first()).toBeVisible();
    await expect(page.getByText(/not official Reddit/)).toBeVisible();
    for(const name of ["social_search","social_comments","social_transcript","creator_profile"])
      await expect(page.getByRole("heading",{name})).toBeVisible();
    await expect(page.getByText("/free/youtube/transcript",{exact:true})).toBeVisible();
    await expect(page.getByText("MONID_API_KEY",{exact:true}).first()).toBeVisible();
    await expect(page.getByText(/fixed \$0 price/)).toBeVisible();
    await expect(page.getByLabel("Monid API key")).toHaveCount(0);
  });
  test("no configured local key shows graceful setup error",async({page})=>{
    await expect(page.getByText("Local runner connected. No Monid API key configured.")).toBeVisible();
    await page.getByLabel("Search query").fill("angular signals");
    await page.getByRole("button",{name:"Run locally",exact:true}).click();
    await expect(page.getByRole("alert")).toContainText("No Monid API key configured");
  });
  test("structured provider cooldown shows exact retry time rather than guessing",async({page})=>{
    await page.route("**/api/social/run",route=>route.fulfill({status:200,json:{
      result:{ok:false,error:{code:"RATE_LIMITED",message:"The provider rate-limited this request.",limit:"unknown",resetAt:new Date(Date.now()+120_000).toISOString(),retryAfterSeconds:120,cachedResultsAvailable:false,guidance:"Wait until the retry time"}},
    }}));
    await page.getByLabel("Search query").fill("angular signals");
    await page.getByRole("button",{name:"Run locally",exact:true}).click();
    const dialog=page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Rate limit reached");
    await expect(dialog).toContainText("free-tier limit");
    await expect(dialog).toContainText(/retry in \d+m \d+s/);
    await page.getByRole("button",{name:"Got it"}).click();
    await expect(dialog).toBeHidden();
  });
  test("successful mock displays readable results and optional raw JSON without external content loading",async({page})=>{
    await page.route("**/api/social/run",route=>route.fulfill({status:200,json:{result:{
      ok:true,tool:"social_search",platform:"youtube",endpoint:"/free/youtube/search",cached:false,data:{items:[{title:"Synthetic video",url:"https://www.youtube.com/watch?v=fixture",views:123}]}
    }}}));
    await page.getByLabel("Search query").fill("angular signals");
    await page.getByRole("button",{name:"Run locally",exact:true}).click();
    const result=page.getByRole("region",{name:"Social results"});
    await expect(result.getByRole("heading",{name:"Synthetic video"})).toBeVisible();
    await expect(result.getByRole("link",{name:"Open source"})).toHaveAttribute("href","https://www.youtube.com/watch?v=fixture");
    await result.getByText("Raw JSON response").click();
    await expect(result.getByText(/"title": "Synthetic video"/)).toBeVisible();
    await page.getByLabel("Search query").fill("different");
    await expect(result).toHaveCount(0);
  });
  test("without the local runner public controls never request a provider",async({page})=>{
    await page.route("**/api/social/status",r=>r.fulfill({status:404,body:"not available"}));
    await page.reload();
    await expect(page.getByText(/Hosted mode/)).toBeVisible();
    await page.getByLabel("Search query").fill("angular signals");
    await expect(page.getByRole("button",{name:"Run locally",exact:true})).toBeDisabled();
    await expect(page.getByRole("button",{name:"Copy MCP tool call"})).toBeEnabled();
  });
  test("small and tablet headers keep Social link reachable without overflow",async({page})=>{
    for (const width of [360,640,768,1024]) {
      await page.setViewportSize({width,height:740});
      await page.goto("/social");
      await expect(page.getByRole("link",{name:"Social",exact:true})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
  });
  test("has no accessibility violations",async({page})=>{await expectNoAccessibilityViolations(page);});
});
