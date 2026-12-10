"use client";

import type { Seo } from "@/lib/cms/content-types";
import {
  SEO_DESCRIPTION_RECOMMENDED,
  SEO_TITLE_RECOMMENDED,
  effectiveSeoDescription,
  effectiveSeoTitle,
  suggestSeoDescription,
  suggestSeoTitle,
  truncateForSnippet,
} from "@/lib/admin/autofill";
import { Checkbox, MediaPicker, TextArea, TextInput, type MediaOption } from "./fields";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovip.com.br").replace(/\/+$/, "");

const linkButton = "min-h-9 self-start rounded px-1 text-sm font-semibold text-brand-800 underline underline-offset-4 hover:bg-brand-50";

/**
 * SEO com preenchimento automático: vazio = usa título/resumo (mesma regra do
 * site), contador recomendado (60/160), prévia aproximada do Google e imagem
 * de compartilhamento herdando a capa quando vazia.
 */
export function SeoPanel(props: {
  seo: Seo;
  onChange: (seo: Seo) => void;
  title: string;
  summary: string | undefined;
  path: string | null;
  /** Capa do conteúdo: o site usa como imagem de compartilhamento se a do SEO estiver vazia. */
  coverMediaId?: string;
  mediaOptions: MediaOption[];
  issues: Record<string, string>;
}) {
  const { seo } = props;
  const set = (patch: Partial<Seo>) => props.onChange({ ...seo, ...patch });
  const title = effectiveSeoTitle(seo.title, props.title);
  const description = effectiveSeoDescription(seo.description, props.summary);
  const url = `${SITE}${props.path ?? ""}`;
  const crumbs = url.replace(/^https?:\/\//, "").split("/").filter(Boolean);

  return (
    <section aria-labelledby="seo" className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface-raised p-5">
      <div>
        <h2 id="seo" className="text-lg font-semibold text-brand-800">SEO e compartilhamento</h2>
        <p className="text-sm text-muted">Campos vazios usam automaticamente o título e o resumo do conteúdo.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,24rem)]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <TextInput label="Título para buscadores" value={seo.title} maxLength={70} error={props.issues["seo.title"]}
              recommended={SEO_TITLE_RECOMMENDED} placeholder={props.title || "Título do conteúdo"}
              hint="Vazio = título do conteúdo. Ideal: até 60 caracteres."
              onChange={(v) => set({ title: v })} />
            {!seo.title && props.title ? (
              <button type="button" className={linkButton} onClick={() => set({ title: suggestSeoTitle(props.title) })}>
                Preencher com o título do conteúdo
              </button>
            ) : null}
          </div>
          <div className="flex flex-col gap-1">
            <TextArea label="Descrição para buscadores" value={seo.description} maxLength={170} error={props.issues["seo.description"]}
              recommended={SEO_DESCRIPTION_RECOMMENDED} placeholder={props.summary || "Escreva um resumo convidativo do conteúdo."}
              hint="Vazio = resumo. Ideal: até 160 caracteres."
              onChange={(v) => set({ description: v })} />
            {!seo.description && props.summary ? (
              <button type="button" className={linkButton} onClick={() => set({ description: suggestSeoDescription(props.summary) })}>
                Preencher com o resumo
              </button>
            ) : null}
          </div>
        </div>

        <figure className="flex flex-col gap-2">
          <figcaption className="text-sm font-semibold text-ink">Prévia aproximada no Google</figcaption>
          <div className="rounded-[var(--radius-control)] border border-line bg-white p-4 font-sans">
            <p className="truncate text-xs text-[#4d5156]">{crumbs.join(" › ")}</p>
            <p className="mt-1 text-lg leading-snug text-[#1a0dab]">{truncateForSnippet(title || "Título da página", 62)}</p>
            <p className="mt-1 text-sm leading-normal text-[#4d5156]">
              {description ? truncateForSnippet(description, 158) : <em>Sem descrição: o Google escolherá um trecho da página.</em>}
            </p>
          </div>
          {seo.noindex ? <p className="text-xs text-gold-700">Marcado como “não indexar”: não aparecerá nos buscadores.</p> : null}
        </figure>
      </div>

      <MediaPicker label="Imagem de compartilhamento" value={seo.mediaId} options={props.mediaOptions}
        hint="Aparece ao compartilhar o link (WhatsApp, redes). Ideal: horizontal, 1200×630."
        inherited={props.coverMediaId ? { mediaId: props.coverMediaId, label: "Usando a imagem de capa (automático).", applyLabel: "Fixar a capa aqui" } : undefined}
        onChange={(v) => set({ mediaId: v })} />
      <Checkbox label="Não indexar (noindex)" hint="Recomendado para campanhas temporárias até decisão editorial."
        checked={seo.noindex ?? false} onChange={(v) => set({ noindex: v || undefined })} />
    </section>
  );
}
