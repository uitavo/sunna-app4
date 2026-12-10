import { createClient } from "@supabase/supabase-js";

// Next.js solo expone variables con prefijo NEXT_PUBLIC_ en componentes "use client"
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL!;
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.SUPABASE_PUBLISHABLE_KEY!;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Faltan las variables SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY en el archivo .env"
  );
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey);
