import { MonidFreeSocialProvider, SocialClient, validateSocialRequest, type SocialResponse } from "../src/lib/social.ts";
import { socialToolDefinitions } from "../src/data/social-capabilities.ts";
export { socialToolDefinitions };
export const socialToolNames = new Set(socialToolDefinitions.map(tool => tool.name));
export const socialClient = new SocialClient(new MonidFreeSocialProvider());
export async function callSocialTool(name: string, args: unknown,
  apiKey: string | undefined = process.env.MONID_API_KEY,
  client: SocialClient = socialClient): Promise<SocialResponse> {
  const request = validateSocialRequest(name,args);
  if ("ok" in request) return request;
  return client.run(request,apiKey ?? "");
}
