import { z } from "zod";
import { richTextSchema, safeHrefSchema } from "./rich-text";

/**
 * Biblioteca FECHADA de blocos do CMS — schema_version 1.
 *
 * - Nenhum bloco aceita HTML, JavaScript ou scripts.
 * - Referências seguem a convenção do banco: entryId/entryIds para
 *   conteúdos e mediaId/mediaIds para mídias. O banco extrai esses campos e
 *   grava com FK (ver private.cms_extract_ids).
 * - BLOCK_TYPES precisa bater com private.cms_blocks_are_valid (teste
 *   unitário confere a migração).
 * - Mudança incompatível de formato = nova schema_version + migração dos
 *   conteúdos salvos.
 */
export const CURRENT_SCHEMA_VERSION = 1;

const uuid = z.uuid();
const shortText = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const blockId = z.string().regex(/^[a-z0-9]{6,24}$/);

const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, "Use uma cor no formato #RRGGBB.");
/** Cores opcionais por bloco (fundo, cartões, títulos, textos, destaques). */
export const blockStyleSchema = z.object({
  background: hexColor.optional(),
  card: hexColor.optional(),
  heading: hexColor.optional(),
  /** Títulos dentro dos cartões (se vazio, usam a cor de "heading"). */
  cardHeading: hexColor.optional(),
  text: hexColor.optional(),
  accent: hexColor.optional(),
});
export type BlockStyle = z.infer<typeof blockStyleSchema>;

export const blockBackdropSchema = z.object({
  mediaId: uuid,
  position: z.enum(["center", "top", "bottom", "left", "right"]).default("center"),
  overlay: z.number().int().min(0).max(90).default(35),
  minHeight: z.number().int().min(0).max(1200).optional(),
});
export type BlockBackdrop = z.infer<typeof blockBackdropSchema>;

/** Ação de um botão: sem telefone ou URL fixos dentro do bloco. */
export const ctaActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("evaluation"), label: shortText(40) }), // destino nas Configurações públicas
  z.object({ kind: z.literal("whatsapp"), label: shortText(40) }), // número das configurações
  z.object({ kind: z.literal("link"), label: shortText(40), href: safeHrefSchema }),
]);
export type CtaAction = z.infer<typeof ctaActionSchema>;

/** Link opcional ao clicar numa imagem (mesmas regras dos links dos botões). */
const imageLink = safeHrefSchema.optional();

/** Ícones do bloco "Fluxo do atendimento" (desenhos em components/blocks/flow-icons). */
export const FLOW_ICON_KEYS = [
  "calendario-relogio", "pessoa-conversa", "documento-mais", "maos-coracao",
  "brilho", "escudo-check", "coracao", "telefone",
] as const;

export const FEATURE_ICON_KEYS = ["clock", "sparkle", "care", "shield", "star", "leaf"] as const;
export type FeatureIcon = (typeof FEATURE_ICON_KEYS)[number];
export const FEATURE_ICON_LABELS: Record<FeatureIcon, string> = {
  clock: "Relógio",
  sparkle: "Brilho",
  care: "Cuidado",
  shield: "Escudo",
  star: "Estrela",
  leaf: "Folha",
};

const listItem = z.object({ title: shortText(80), text: optionalText(400) });
const featureItem = listItem.extend({
  icon: z.enum(FEATURE_ICON_KEYS).optional(),
  /** Ícone próprio enviado à biblioteca de Mídia; quando presente substitui o ícone pronto. */
  iconMediaId: uuid.optional(),
});

/**
 * Etiqueta das etapas ("Etapa 01"): palavra comum + número (labelPrefix,
 * padrão "Etapa"), texto próprio por etapa (item.label) ou nenhuma
 * (showLabel = false).
 */
const stepLabel = { showLabel: z.boolean().default(true), labelPrefix: optionalText(30) };
const itemLabel = optionalText(40);

export function stepLabelText(
  block: { showLabel?: boolean; labelPrefix?: string },
  item: { label?: string },
  index: number,
  pad = true,
): string | null {
  if (block.showLabel === false) return null;
  if (item.label) return item.label;
  return `${block.labelPrefix || "Etapa"} ${pad ? String(index + 1).padStart(2, "0") : index + 1}`;
}

export const blockSchemas = {
  hero: z.object({
    heading: shortText(120),
    subheading: optionalText(300),
    mediaId: uuid.optional(),
    imageLink,
    primary: ctaActionSchema.optional(),
    secondary: ctaActionSchema.optional(),
  }),
  /**
   * Carrossel de banners. Acessibilidade (WCAG 2.2.2): passagem automática
   * com botão de pausa, pausa em hover/foco/aba oculta e desligada com
   * "reduzir movimento". Imagem do celular em `mobile.mediaId` (o banco
   * extrai e valida qualquer chave mediaId).
   */
  banner_carousel: z.object({
    label: optionalText(80),
    slides: z
      .array(
        z.object({
          key: blockId,
          mediaId: uuid,
          mobile: z.object({ mediaId: uuid.optional() }).optional(),
          title: optionalText(120),
          text: optionalText(240),
          action: ctaActionSchema.optional(),
          link: imageLink,
        }),
      )
      .min(1)
      .max(8),
    autoplay: z.boolean().default(true),
    intervalSeconds: z.union([z.literal(5), z.literal(6), z.literal(8), z.literal(10)]).default(6),
  }),
  rich_text: z.object({
    heading: optionalText(120),
    body: richTextSchema,
    /** Carrossel opcional exibido no lugar do texto, uma imagem por vez. */
    carouselMediaIds: z.array(uuid).max(24).optional(),
    carouselAutoplay: z.boolean().default(true).optional(),
    carouselIntervalSeconds: z.union([z.literal(4), z.literal(5), z.literal(6), z.literal(8)]).default(5).optional(),
    /** Quando preenchido, este bloco vira um vídeo do YouTube. */
    youtubeUrl: z.string().trim().max(500).optional(),
    youtubeAutoplay: z.boolean().default(true).optional(),
    youtubeAspect: z.enum(["16:9", "9:16", "1:1"]).default("16:9").optional(),
  }),
  image: z.object({
    mediaId: uuid,
    caption: optionalText(200),
    link: imageLink,
  }),
  cta: z.object({
    heading: shortText(120),
    text: optionalText(300),
    action: ctaActionSchema,
    /** Variante de preço usa o mesmo tipo de banco para manter compatibilidade do CMS. */
    variant: z.enum(["default", "pricing", "discount"]).default("default").optional(),
    pricingEyebrow: optionalText(100),
    oldPrice: optionalText(40),
    price: optionalText(40),
    installment: optionalText(80),
    pricingBenefits: z.string().trim().max(1200).optional(),
    urgency: optionalText(120),
    /** Imagem do bloco de desconto. `mediaId` segue a convenção extraída pelo banco. */
    mediaId: uuid.optional(),
    /** Compatibilidade com blocos salvos antes da correção do nome da referência. */
    discountImageId: uuid.optional(),
    discountLabel: optionalText(100),
    discountPercent: optionalText(20),
    discountSuffix: optionalText(60),
    discountBadge: optionalText(80),
  }),
  features: z.object({
    heading: optionalText(120),
    items: z.array(featureItem).min(1).max(12),
  }),
  steps: z.object({
    heading: optionalText(120),
    ...stepLabel,
    items: z.array(listItem.extend({ label: itemLabel })).min(1).max(12),
  }),
  /** Passo a passo com imagem por etapa, em carrossel (3 por vez). */
  steps_carousel: z.object({
    heading: optionalText(120),
    ...stepLabel,
    items: z
      .array(z.object({ key: blockId, label: itemLabel, title: shortText(80), text: optionalText(400), mediaId: uuid.optional() }))
      .min(1)
      .max(12),
    autoplay: z.boolean().default(true),
    intervalSeconds: z.union([z.literal(4), z.literal(5), z.literal(6), z.literal(8)]).default(5),
  }),
  /** Fluxo do atendimento: cartões com ícone ligados por uma linha dourada. */
  care_flow: z.object({
    eyebrow: optionalText(60),
    heading: optionalText(120),
    ...stepLabel,
    items: z
      .array(z.object({ key: blockId, icon: z.enum(FLOW_ICON_KEYS), label: itemLabel, title: shortText(80), text: optionalText(240) }))
      .min(2)
      .max(6),
  }),
  notice: z.object({
    tone: z.enum(["info", "important"]),
    text: shortText(500),
  }),
  faq_list: z.object({
    heading: optionalText(120),
    entryIds: z.array(uuid).min(1).max(30),
  }),
  treatment_list: z.object({
    heading: optionalText(120),
    entryIds: z.array(uuid).min(1).max(24),
  }),
  category_list: z.object({
    heading: optionalText(120),
  }),
  concern_list: z.object({
    heading: optionalText(120),
    area: z.enum(["facial", "corporal"]).optional(),
  }),
  promotion_list: z.object({
    heading: optionalText(120),
    limit: z.number().int().min(1).max(12).default(6),
  }),
  testimonial_list: z.object({
    heading: optionalText(120),
    entryIds: z.array(uuid).min(1).max(12),
  }),
  team_list: z.object({
    heading: optionalText(120),
    entryIds: z.array(uuid).min(1).max(24),
  }),
  gallery: z.object({
    heading: optionalText(120),
    mediaIds: z.array(uuid).min(1).max(24),
    /** Link por imagem: chave = id da imagem. */
    links: z.record(uuid, safeHrefSchema).optional(),
    /** Grade (3 por linha, última centralizada) ou carrossel (3 por vez). */
    layout: z.enum(["grid", "carousel"]).default("grid"),
    autoplay: z.boolean().default(true),
    intervalSeconds: z.union([z.literal(4), z.literal(5), z.literal(6), z.literal(8)]).default(5),
  }),
  contact: z.object({
    heading: optionalText(120),
    showMap: z.boolean().default(true),
    showForm: z.boolean().default(true),
  }),
} as const;

export type BlockType = keyof typeof blockSchemas;
export const BLOCK_TYPES = Object.keys(blockSchemas) as BlockType[];

export type Block = {
  [K in BlockType]: z.infer<(typeof blockSchemas)[K]> & { id: string; type: K; style?: BlockStyle; backdrop?: BlockBackdrop };
}[BlockType];

type BlockVariant = z.ZodObject<{ id: typeof blockId; type: z.ZodLiteral<BlockType> }>;

export const blockSchema = z.discriminatedUnion(
  "type",
  BLOCK_TYPES.map((type) =>
    blockSchemas[type].extend({ id: blockId, type: z.literal(type), style: blockStyleSchema.optional(), backdrop: blockBackdropSchema.optional() }),
  ) as unknown as [BlockVariant, ...BlockVariant[]],
) as unknown as z.ZodType<Block>;

export const blocksSchema = z.array(blockSchema).max(60);

/** Rótulos e ajuda exibidos no editor do painel. */
export const BLOCK_META: Record<BlockType, { label: string; help: string }> = {
  hero: { label: "Destaque (hero)", help: "Título principal, subtítulo, imagem e botões." },
  banner_carousel: {
    label: "Carrossel de banners",
    help: "Vários banners que passam sozinhos (com pausa) ou pelas setas. Não coloque texto importante só dentro da imagem e não deixe informação essencial apenas no carrossel.",
  },
  rich_text: { label: "Texto", help: "Parágrafos, subtítulos, listas e links." },
  image: { label: "Imagem", help: "Uma imagem (escolha na biblioteca ou envie na hora)." },
  cta: { label: "Chamada para ação", help: "Convite com um botão (avaliação, WhatsApp ou link)." },
  features: { label: "Diferenciais", help: "Itens curtos e verificáveis." },
  steps: { label: "Passo a passo", help: "Como funciona, em etapas." },
  steps_carousel: {
    label: "Passo a passo com imagens (carrossel)",
    help: "Itens com imagem, na ordem cadastrada. Até 6: grade em destaque (a 1ª imagem fica grande). Mais de 6: carrossel, 3 por vez.",
  },
  care_flow: {
    label: "Fluxo do atendimento",
    help: "Etapas em cartões com ícone, ligadas por uma linha dourada animada (2 a 6 etapas).",
  },
  notice: { label: "Aviso", help: "Ex.: necessidade de avaliação individual." },
  faq_list: { label: "Perguntas frequentes", help: "Escolha FAQs publicadas." },
  treatment_list: { label: "Tratamentos em destaque", help: "Escolha tratamentos publicados." },
  category_list: { label: "Categorias", help: "Lista as categorias publicadas." },
  concern_list: { label: "O que você deseja tratar?", help: "Lista os objetivos publicados." },
  promotion_list: { label: "Promoções vigentes", help: "Mostra só promoções dentro do prazo." },
  testimonial_list: { label: "Depoimentos", help: "Somente depoimentos com autorização registrada." },
  team_list: { label: "Equipe", help: "Escolha profissionais publicados." },
  gallery: { label: "Galeria", help: "Várias imagens (escolha na biblioteca ou envie na hora)." },
  contact: { label: "Contato", help: "Canais, mapa (com consentimento) e formulário." },
};

/** Gera id curto para um bloco novo. */
export function newBlockId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 12);
}
