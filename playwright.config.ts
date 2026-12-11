import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const path = (process.env.BASE_PATH ?? "").replace(/^\/+|\/+$/g, "");
const baseURL = `http://127.0.0.1:4175/${path ? `${path}/` : ""}`;
const edgeInstalled =
  process.platform === "win32" &&
  existsSync("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe");
export default defineConfig({
  testDir: "tests/browser",
  reporter: "list",
  workers: 2,
  use: { baseURL, channel: edgeInstalled ? "msedge" : undefined, trace: "retain-on-failure" },
  webServer: {
    command: "npm run preview -- --port 4175 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 45000,
  },
});
