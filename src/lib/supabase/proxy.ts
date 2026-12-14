import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { areaRiservata, isPublicPath } from "@/core/routes";

const COOKIE_TOAST = "readable_toast";

/** Aggiorna i cookie di sessione, protegge le pagine riservate e controlla i ruoli. */
export async function updateSession(request: NextRequest) {
  // Se Supabase rimanda alla home con ?code= (Redirect URL non autorizzato), completiamo comunque l'accesso.
  const code = request.nextUrl.searchParams.get("code");
  if (code && request.nextUrl.pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
          Object.entries(headers ?? {}).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
        },
      },
    },
  );

  // Non inserire codice tra createServerClient e getClaims.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;
  const path = request.nextUrl.pathname;

  const redirect = (pathname: string, params?: Record<string, string>, toast?: string) => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = "";
    Object.entries(params ?? {}).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((c) => res.cookies.set(c));
    if (toast) res.cookies.set(COOKIE_TOAST, encodeURIComponent(JSON.stringify({ testo: toast })), { path: "/", maxAge: 30 });
    return res;
  };

  if (!user && !isPublicPath(path)) {
    return redirect("/login", { next: `${path}${request.nextUrl.search}` });
  }

  if (user && (path === "/" || path === "/login")) {
    const next = request.nextUrl.searchParams.get("next");
    if (next?.startsWith("/") && !next.startsWith("//")) {
      const res = NextResponse.redirect(new URL(next, request.url));
      supabaseResponse.cookies.getAll().forEach((c) => res.cookies.set(c));
      return res;
    }
    return redirect("/libreria");
  }

  const area = areaRiservata(path);
  if (user && area) {
    const { data: profilo } = await supabase.from("profiles").select("role").eq("id", user.sub).maybeSingle();
    if (!profilo || !(area.ruoli as readonly string[]).includes(profilo.role)) {
      return redirect("/libreria", undefined, area.messaggio);
    }
  }

  return supabaseResponse;
}
