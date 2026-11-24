import { Instagram } from "lucide-react";
import type { InstagramPost } from "@/lib/instagram";

export function InstagramFeed({
  posts,
  configured,
}: {
  posts: InstagramPost[];
  configured: boolean;
}) {
  if (!configured) return null;

  return (
    <section id="instagram" className="container-page py-12">
      <div className="flex items-center gap-2">
        <Instagram className="h-5 w-5" />
        <h2 className="font-heading text-xl font-semibold">Instagram</h2>
      </div>
      {posts.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500">
          Todavía no hay publicaciones para mostrar.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
          {posts.map((post) => (
            <a
              key={post.id}
              href={post.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden rounded-xl bg-neutral-200"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.thumbnail_url ?? post.media_url}
                alt={post.caption?.slice(0, 120) ?? "Publicación de Instagram"}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                loading="lazy"
              />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
