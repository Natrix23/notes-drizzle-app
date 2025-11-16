import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./drizzle",
  schema: "./src/db/schema.ts",
  dialect: "mysql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
    host: "localhost",
    user: "emil",
    password: "test",
    port: 3306,
    database: "notes",
  },
});
