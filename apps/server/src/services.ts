import { createPrismaClient } from "@dev-trivia-app/db";

import { ENV } from "./env.server";

export const db = createPrismaClient(ENV);
