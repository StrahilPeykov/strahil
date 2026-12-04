import { readFile } from "node:fs/promises";
import path from "node:path";
import { getDoc } from "@/lib/content";

const types: Record<string, string> = {
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".vtt": "text/vtt; charset=utf-8",
};

export async function GET(request: Request, { params }: {
  params: Promise<{ slug: string; file: string }>;
}) {
  const { slug, file } = await params;
  const type = types[path.extname(file)];
  if (!type || !/^[a-z0-9][a-z0-9_-]*\.[a-z0-9]+$/i.test(file) || !getDoc("writing", slug)) {
    return new Response(null, { status: 404 });
  }

  let data: Buffer;
  try {
    data = await readFile(path.join(process.cwd(), "content", "writing", slug, "media", file));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Response(null, { status: 404 });
    throw error;
  }

  const headers = new Headers({ "Content-Type": type, "Accept-Ranges": "bytes" });
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, data.length - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start > end) {
      headers.set("Content-Range", `bytes */${data.length}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${data.length}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(new Uint8Array(data.subarray(start, end + 1)), { status: 206, headers });
  }

  headers.set("Content-Length", String(data.length));
  return new Response(new Uint8Array(data), { headers });
}
