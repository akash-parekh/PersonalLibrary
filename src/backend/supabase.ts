import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Missing configuration is an explicit setup state, never an in-memory fallback.
export const supabase = url && key ? createClient<Database>(url, key) : null;
