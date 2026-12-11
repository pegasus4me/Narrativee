import { createAuthClient } from "better-auth/react";
import { API_BASE_URL } from "./api-config";

/** Browser client for the shared Better Auth configuration. */
export const authClient = createAuthClient({ baseURL: API_BASE_URL });
