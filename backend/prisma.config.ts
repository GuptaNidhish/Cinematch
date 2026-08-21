import dotenv from "dotenv"; // Safely loads your environment variables
dotenv.config({ path: "src/.env" }); // Specify the path to your .env file
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Correctly reads the DATABASE_URL environment variable
    url: env("DATABASE_URL"),
  },
});
