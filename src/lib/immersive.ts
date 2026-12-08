/**
 * Páginas em "imersão": a página do curso e a de cada episódio.
 * Nelas o menu da plataforma sai de cena e tudo fica com a identidade de quem dá o curso.
 */
export function isImmersivePath(pathname: string) {
  return /^\/cursos\/[^/]+(\/[^/]+)?\/?$/.test(pathname);
}
