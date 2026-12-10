"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/admin/modal";
import { matchesSearch } from "@/lib/admin/autofill";
import { BLOCK_META, type BlockType } from "@/lib/cms/blocks";

/** Opções da paleta: tipos de bloco + variações prontas (vídeo, preço, desconto). */
export type PaletteChoice = BlockType | "youtube" | "pricing" | "discount";

type Entry = { choice: PaletteChoice; label: string; help: string; icon: IconName; group: string };

const GROUP_OF: Record<BlockType, string> = {
  hero: "Abertura e destaque",
  banner_carousel: "Abertura e destaque",
  rich_text: "Texto e mídia",
  image: "Texto e mídia",
  gallery: "Texto e mídia",
  cta: "Conversão",
  notice: "Texto e mídia",
  features: "Explicações",
  steps: "Explicações",
  steps_carousel: "Explicações",
  care_flow: "Explicações",
  faq_list: "Listas do site",
  treatment_list: "Listas do site",
  category_list: "Listas do site",
  concern_list: "Listas do site",
  promotion_list: "Listas do site",
  testimonial_list: "Listas do site",
  team_list: "Listas do site",
  contact: "Conversão",
};

const ICON_OF: Record<BlockType, IconName> = {
  hero: "hero",
  banner_carousel: "carousel",
  rich_text: "text",
  image: "image",
  gallery: "gallery",
  cta: "cta",
  notice: "notice",
  features: "star",
  steps: "steps",
  steps_carousel: "carousel",
  care_flow: "flow",
  faq_list: "faq",
  treatment_list: "list",
  category_list: "tag",
  concern_list: "target",
  promotion_list: "percent",
  testimonial_list: "quote",
  team_list: "people",
  contact: "phone",
};

export function paletteEntries(allowed: BlockType[]): Entry[] {
  const list: Entry[] = allowed.map((t) => ({ choice: t, label: BLOCK_META[t].label, help: BLOCK_META[t].help, icon: ICON_OF[t], group: GROUP_OF[t] }));
  if (allowed.includes("rich_text")) {
    list.push({ choice: "youtube", label: "Vídeo do YouTube", help: "Vídeo incorporado (horizontal, vertical ou quadrado).", icon: "video", group: "Texto e mídia" });
  }
  if (allowed.includes("cta")) {
    list.push({ choice: "pricing", label: "Preço e condição", help: "Oferta com preço anterior, promocional, parcelamento e benefícios.", icon: "price", group: "Conversão" });
    list.push({ choice: "discount", label: "Oferta com desconto", help: "Destaque de porcentagem de desconto com imagem e botão.", icon: "percent", group: "Conversão" });
  }
  return list;
}

const GROUP_ORDER = ["Abertura e destaque", "Texto e mídia", "Explicações", "Conversão", "Listas do site"];

/** Paleta visual para adicionar blocos (ícone + nome + descrição curta). */
export function BlockPalette(props: {
  open: boolean;
  onClose: () => void;
  allowed: BlockType[];
  onPick: (choice: PaletteChoice) => void;
  /** Ex.: "depois do bloco 3". */
  position?: string;
}) {
  return (
    <Modal open={props.open} onClose={props.onClose} size="lg" title="Adicionar bloco"
      description={props.position ? `O bloco entra ${props.position}.` : "O bloco entra no fim da página."}
      initialFocusSelector="input[type=search]">
      <PaletteBody {...props} />
    </Modal>
  );
}

function PaletteBody(props: Parameters<typeof BlockPalette>[0]) {
  const [query, setQuery] = useState("");
  const entries = useMemo(() => paletteEntries(props.allowed), [props.allowed]);
  const visible = entries.filter((e) => matchesSearch(`${e.label} ${e.help}`, query));
  const groups = GROUP_ORDER.map((g) => ({ g, items: visible.filter((e) => e.group === g) })).filter((x) => x.items.length);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Procurar bloco
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ex.: imagem, preço, perguntas"
          className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-raised px-3 font-normal" />
      </label>
      {groups.length === 0 ? <p className="text-sm text-muted">Nenhum bloco encontrado.</p> : null}
      {groups.map(({ g, items }) => (
        <section key={g} aria-label={g}>
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{g}</h3>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e) => (
              <li key={e.choice}>
                <button type="button" onClick={() => { props.onPick(e.choice); props.onClose(); }}
                  className="flex h-full w-full items-start gap-3 rounded-[var(--radius-control)] border border-line bg-surface-raised p-3 text-left hover:border-brand-700 hover:bg-brand-50">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <BlockIcon name={e.icon} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{e.label}</span>
                    <span className="line-clamp-2 block text-xs text-muted">{e.help}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

type IconName =
  | "hero" | "carousel" | "text" | "image" | "gallery" | "cta" | "notice" | "star" | "steps" | "flow"
  | "faq" | "list" | "tag" | "target" | "percent" | "quote" | "people" | "phone" | "video" | "price";

const PATHS: Record<IconName, string> = {
  hero: "M3 5h18v10H3zM7 19h10M9 9h6",
  carousel: "M7 6h10v12H7zM3 8v8M21 8v8",
  text: "M5 6h14M5 10h14M5 14h10M5 18h7",
  image: "M3 5h18v14H3zM8.5 10a1.5 1.5 0 1 0 0-.01M21 16l-5-5-9 8",
  gallery: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  cta: "M4 9h16v6H4zM9 12h6",
  notice: "M12 3 2 20h20zM12 10v4M12 17v.01",
  star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  steps: "M4 18h5v-4h5v-4h5V6",
  flow: "M5 12a2 2 0 1 0 0-.01M12 12a2 2 0 1 0 0-.01M19 12a2 2 0 1 0 0-.01M7 12h3M14 12h3",
  faq: "M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.6V14M12 18v.01M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0",
  list: "M8 6h12M8 12h12M8 18h12M4 6v.01M4 12v.01M4 18v.01",
  tag: "M3 12V3h9l9 9-9 9zM7.5 7.5v.01",
  target: "M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 12m-5 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 12v.01",
  percent: "M19 5 5 19M7 7.5a1.5 1.5 0 1 0 0-.01M17 17.5a1.5 1.5 0 1 0 0-.01",
  quote: "M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6",
  people: "M9 8a3 3 0 1 0 0-.01M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 8a2.5 2.5 0 1 0 0-.01M16 14c2.8 0 5 2.2 5 5",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  video: "M3 6h13v12H3zM16 10l5-3v10l-5-3",
  price: "M12 3v18M16 7H10a2.5 2.5 0 0 0 0 5h4a2.5 2.5 0 0 1 0 5H7",
};

export function BlockIcon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function blockIconName(type: BlockType): IconName {
  return ICON_OF[type];
}
