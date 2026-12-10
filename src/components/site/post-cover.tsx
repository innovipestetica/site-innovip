import { Picture } from "@/components/blocks/render-blocks";
import type { RenderMedia } from "@/lib/cms/render-context";

/**
 * Capa de post: a foto escolhida (post, blocos ou tratamento relacionado) ou,
 * sem nenhuma, uma capa desenhada em CSS (degradê verde da marca + ícone).
 * Preenche o contêiner (que define proporção e cantos).
 */
export function PostCoverVisual({ media, sizes, priority, imageClassName }: {
  media?: RenderMedia | null;
  sizes: string;
  priority?: boolean;
  imageClassName?: string;
}) {
  if (media) {
    return <Picture media={media} sizes={sizes} priority={priority} className={imageClassName ?? "h-full w-full object-cover"} />;
  }
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 grid place-items-center bg-[radial-gradient(28rem_16rem_at_85%_0%,rgb(229_200_139/0.35),transparent_60%),radial-gradient(22rem_14rem_at_0%_100%,rgb(65_149_125/0.55),transparent_65%),linear-gradient(135deg,var(--color-brand-700),var(--color-brand-900))]"
    >
      <span className="flex flex-col items-center gap-3 text-white">
        <span className="grid size-16 place-items-center rounded-2xl border border-white/25 bg-white/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]">
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" focusable="false">
            <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9zM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
          </svg>
        </span>
        <span className="font-display text-sm font-bold tracking-[0.18em] uppercase text-white/90">Innovip</span>
      </span>
    </div>
  );
}
