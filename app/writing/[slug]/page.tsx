import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getWriting, getDoc } from "@/lib/content";

export function generateStaticParams() {
  return getWriting().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = getDoc("writing", slug);
  if (!doc) return { title: "Writing" };
  return {
    title: doc.title,
    description: doc.summary,
    alternates: { canonical: `/writing/${doc.slug}` },
    openGraph: {
      type: "article",
      title: doc.title,
      description: doc.summary,
      url: `/writing/${doc.slug}`,
      publishedTime: doc.date,
    },
  };
}

export default async function WritingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = getDoc("writing", slug);
  if (!doc) notFound();

  return (
    <article className="space-y-6">
      <Link href="/writing" className="inline-block font-mono text-sm text-muted hover:text-fg">
        ← writing
      </Link>
      <header className="space-y-2">
        <h1 className="text-2xl">{doc.title}</h1>
        <p className="font-mono text-xs text-muted">
          {doc.draft && "draft · "}
          {doc.date}
          {doc.date && ` · `}
          {doc.readingMinutes} min read
        </p>
      </header>
      <div className="prose">
        <Markdown
          remarkPlugins={[remarkGfm]}
          remarkRehypeOptions={{
            footnoteLabel: "References",
            footnoteLabelProperties: { className: [] },
            footnoteBackContent: (_note, mention) => mention === 1 ? "Back to text" : `Mention ${mention}`,
          }}
          components={{
            img({ src, alt, title }) {
              if (typeof src === "string" && src.endsWith(".mp3")) {
                return (
                  <audio controls preload="metadata" src={src} aria-label={alt} className="w-full">
                    <a href={src}>{alt}</a>
                  </audio>
                );
              }
              if (typeof src === "string" && src.endsWith(".mp4")) {
                const base = src.slice(0, -4);
                const poster = title?.startsWith("/") ? title : base + ".webp";
                return (
                  <video controls playsInline preload="none" aria-label={alt} poster={poster}>
                    <source src={src} type="video/mp4" />
                    <track kind="captions" srcLang="en" label="English" src={base + ".vtt"} />
                    <a href={src}>{alt}</a>
                  </video>
                );
              }
              return <img src={src} alt={alt ?? ""} title={title} decoding="async" />;
            },
          }}
        >{doc.content}</Markdown>
      </div>
    </article>
  );
}
