import { env } from "@devblitz-v1/env/server";
import { PrismaClient } from "../prisma/generated/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Create a connection pool
const pool = new Pool({
  connectionString: env.DATABASE_URL, // Pooled URL for runtime
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

export default prisma;
