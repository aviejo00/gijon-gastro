import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { identity } from "./src/lib/config";

export default defineConfig({
  base: `/${(process.env.BASE_PATH ?? "").split("/").filter(Boolean).join("/")}/`.replace(
    /^\/\//,
    "/",
  ),
  plugins: [
    react(),
    {
      name: "identidad",
      transformIndexHtml: (html) =>
        html.replace("%TITLE%", identity.name).replace("%DESCRIPTION%", identity.description),
    },
  ],
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
});
