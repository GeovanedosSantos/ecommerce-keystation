const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"]);

/**
 * Extrai o ID de 11 caracteres de um vídeo do YouTube. Aceita o ID puro ou uma URL
 * `watch?v=`, `youtu.be/`, `/embed/` ou `/shorts/`. Devolve `null` se não reconhecer.
 */
export function extractYoutubeId(input: string): string | null {
  const value = input.trim();
  if (YOUTUBE_ID.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  let candidate: string | null = null;
  if (url.hostname === "youtu.be") {
    candidate = url.pathname.split("/")[1] ?? null;
  } else if (YOUTUBE_HOSTS.has(url.hostname)) {
    const [, first, second] = url.pathname.split("/");
    candidate =
      first === "watch" ? url.searchParams.get("v") : first === "embed" || first === "shorts" ? (second ?? null) : null;
  }

  return candidate && YOUTUBE_ID.test(candidate) ? candidate : null;
}
