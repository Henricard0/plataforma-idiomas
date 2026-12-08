import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/env";
import { RESERVED_SLUGS, SLUG_PATTERN } from "@/lib/spaces";

const PUBLIC_PATHS = ["/", "/entrar", "/cadastro", "/auth"];
const AUTH_PAGES = ["/entrar", "/cadastro"];

/**
 * Páginas abertas de um espaço: o espaço (/edc) e os cursos dele (/edc/nome-do-curso),
 * fora dos endereços da plataforma.
 */
function isSpacePath(pathname: string) {
  const [slug, course, ...rest] = pathname.slice(1).toLowerCase().split("/");
  if (rest.length || !SLUG_PATTERN.test(slug) || RESERVED_SLUGS.has(slug)) return false;
  return course === undefined || /^[a-z0-9-]{1,120}$/.test(course);
}

function isPublic(pathname: string) {
  if (isSpacePath(pathname)) return true;
  return PUBLIC_PATHS.some((p) => (p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(`${p}/`)));
}

/** Renova a sessão do Supabase a cada requisição e protege as páginas internas. */
export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getClaims valida o login localmente (chave pública do projeto), sem ir ao servidor de
  // autenticação a cada página; também renova a sessão quando o token expira.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  const { pathname, search } = request.nextUrl;

  if (!user && !isPublic(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // Quem já está logado vai direto para o Início da plataforma.
  if (user && (AUTH_PAGES.includes(pathname) || pathname === "/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/inicio";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Tudo, menos arquivos estáticos e os webhooks de pagamento (que não têm sessão).
    "/((?!_next/static|_next/image|favicon.ico|api/webhooks|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
