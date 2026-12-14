import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Riceve il codice da email o Google e crea la sessione. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/libreria";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next.startsWith("/") ? next : "/libreria"}`);
  }
  return NextResponse.redirect(`${origin}/login?errore=link`);
}
