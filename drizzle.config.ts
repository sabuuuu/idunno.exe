import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: {
    // Prefer Neon's unpooled URL for migrations, falling back to legacy DIRECT_URL.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL!,
  },
});
