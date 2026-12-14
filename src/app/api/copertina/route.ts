/** Proxy delle copertine (CORS) per colore dominante e texture 3D: solo host consentiti, timeout 4 s. */
const HOST = ["books.google.com", "books.googleusercontent.com", "covers.openlibrary.org", "archive.org"];

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url");
  let dest: URL;
  try {
    dest = new URL(url ?? "");
  } catch {
    return new Response("URL non valido", { status: 400 });
  }
  if (dest.protocol !== "https:" || !HOST.some((h) => dest.hostname === h || dest.hostname.endsWith(`.${h}`))) {
    return new Response("Host non consentito", { status: 403 });
  }
  try {
    const res = await fetch(dest, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return new Response(null, { status: 502 });
    return new Response(res.body, {
      headers: { "Content-Type": res.headers.get("content-type") ?? "image/jpeg", "Cache-Control": "public, max-age=604800" },
    });
  } catch {
    return new Response(null, { status: 504 });
  }
}
