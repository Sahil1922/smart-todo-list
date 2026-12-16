import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache needed: pages are static and the only dynamic route is the AI API.
export default defineCloudflareConfig();
