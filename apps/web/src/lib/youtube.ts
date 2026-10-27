export function safeYoutubeEmbed(value: string): string | null {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return null;
    let id = "";
    if (
      ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(u.hostname)
    ) {
      id = u.pathname.startsWith("/shorts/")
        ? u.pathname.split("/")[2]
        : u.pathname.startsWith("/embed/")
          ? u.pathname.split("/")[2]
          : u.searchParams.get("v") || "";
    } else if (u.hostname === "youtu.be") id = u.pathname.slice(1);
    if (!/^[\w-]{11}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}`;
  } catch {
    return null;
  }
}
export function safeUrl(value: string): string | null {
  const input = value.trim();
  if (!input) return null;
  try {
    const u =
      input.startsWith("/") && !input.startsWith("//")
        ? new URL(input, window.location.origin)
        : new URL(input);
    return u.protocol === "https:" || u.protocol === "http:"
      ? u.toString()
      : null;
  } catch {
    return null;
  }
}
