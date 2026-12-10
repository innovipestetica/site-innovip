import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ usePathname: () => "/tratamentos/limpeza" }));
const { RenderBlocks } = await import("@/components/blocks/render-blocks");
const { heroFacts, heroPlace, heroShortcuts } = await import("@/components/blocks/hero");
const { splitMoreLabel } = await import("@/components/blocks/section-heading");
const { TabBarList, splitCtaLabel, tabBarCtaIndex, tabBarItems } = await import("@/components/site/tab-bar-parts");
const { TabBar } = await import("@/components/site/tab-bar");
import type { Block } from "@/lib/cms/blocks";
import type { RenderContext } from "@/lib/cms/render-context";

const A = "7d9f1c2a-1b2c-4d3e-8f90-112233445566";
const C1 = "aaaaaaaa-0000-4000-8000-000000000001";
const media = { id: A, alt: "Sala", width: 1200, height: 900, sources: [{ url: "https://cdn.test/a.webp", width: 1200 }] };
const base = { mode: "public", entries: new Map(), media: new Map([[A, media]]), settings: {}, categories: [], concerns: [], promotions: [] } as unknown as RenderContext;
const full = {
  ...base,
  settings: {
    business_name: "Innovip",
    whatsapp: "5511999990000",
    address: { street: "Rua A", number: "10", district: "Moema", city: "São Paulo", state: "SP" },
    hours: [{ label: "Seg a sex", value: "9h às 19h" }, { label: "Sáb", value: "9h às 14h" }],
  },
  categories: [
    { id: C1, name: "Facial", slug: "facial", description: null },
    { id: "c2", name: "Corporal", slug: "corporal", description: null },
  ],
  concerns: [
    { id: "o1", name: "Manchas", slug: "manchas", description: null, area: "facial" },
    { id: "o2", name: "Celulite", slug: "celulite", description: null, area: "corporal" },
  ],
} as unknown as RenderContext;
const render = (block: object, ctx = base, pageHasTitle = false) =>
  renderToStaticMarkup(<RenderBlocks blocks={[{ id: "abcdef1", ...block } as Block]} ctx={ctx} pageHasTitle={pageHasTitle} />);

describe("destaque (hero) estilo app", () => {
  it("chips de confiança só com fatos das Configurações e do conteúdo", () => {
    expect(heroFacts(base)).toEqual([]);
    expect(heroFacts(full).map((f) => f.text)).toEqual([
      "Avaliação individual",
      "Tratamentos faciais e corporais",
      "Moema, São Paulo",
      "Seg a sex: 9h às 19h",
    ]);
    expect(heroPlace({ address: { city: "São Paulo" } } as RenderContext["settings"])).toBe("São Paulo");
    expect(heroPlace({} as RenderContext["settings"])).toBeNull();
  });

  it("atalhos: categorias publicadas; sem elas, objetivos (catálogo filtrado)", () => {
    expect(heroShortcuts(full)).toEqual([
      { label: "Facial", href: "/tratamentos/categoria/facial" },
      { label: "Corporal", href: "/tratamentos/categoria/corporal" },
    ]);
    expect(heroShortcuts({ ...full, categories: [] })[0]).toEqual({ label: "Manchas", href: "/tratamentos?objetivo=manchas" });
  });

  it("tela de app com dados reais (agendar, horários, bairro) e botão com ícone do WhatsApp", () => {
    const out = render({ type: "hero", heading: "Bem-vinda", mediaId: A, primary: { kind: "evaluation", label: "Agendar avaliação" } }, full);
    expect(out).toMatch(/<h1[^>]*>Bem-vinda/);
    expect(out).toContain("Clínica de estética · São Paulo");
    expect(out).toContain('data-cta-location="hero_app"');
    expect(out).toContain("/tratamentos/categoria/facial");
    expect(out).toContain("9h às 14h");
    expect(out).toContain("Moema, São Paulo");
    // Botão principal: pílula com ícone do WhatsApp (svg antes do texto).
    expect(out).toMatch(/<a [^>]*class="btn btn-lg btn-primary"[^>]*data-cta-location="hero"[^>]*><svg/);
    // Nada inventado: sem notas, avaliações de clientes ou contagens.
    expect(out).not.toMatch(/★|estrelas|clientes|avaliações de/i);
  });

  it("sem dados não há tela de app; dentro de página com título, sem chips nem tela", () => {
    const bare = render({ type: "hero", heading: "Oi" });
    expect(bare).not.toContain('role="group"');
    expect(bare).toContain("text-center");
    const inPage = render({ type: "hero", heading: "Oi", mediaId: A }, full, true);
    expect(inPage).not.toContain("hero_app");
    expect(inPage).not.toContain("Sobre a clínica");
    expect(inPage).toContain("https://cdn.test/a.webp");
  });
});

describe("diferenciais em bento", () => {
  it("1 cartão grande + menores com ícone em chip; quantidade no data-count", () => {
    const items = ["Avaliação", "Naturalidade", "Tecnologia"].map((title, i) => ({ title, icon: (["care", "leaf", "sparkle"] as const)[i] }));
    const out = render({ type: "features", heading: "Por que escolher", items });
    expect(out).toContain('class="bento" data-count="3"');
    expect(out).toContain("band-white");
    expect(out.match(/icon-chip/g)).toHaveLength(2);
    expect(out).toContain("cta-card on-media"); // grande, sem foto: cartão verde em degradê
  });

  it("muitos itens: grade uniforme", () => {
    const items = Array.from({ length: 8 }, (_, i) => ({ title: `Item ${i}` }));
    const out = render({ type: "features", items });
    expect(out).not.toContain("bento");
    expect(out).toContain("lg:grid-cols-3");
  });
});

describe("objetivos e tratamentos estilo app", () => {
  it("chips mantêm os links do catálogo filtrado e viram trilho no celular", () => {
    const out = render({ type: "concern_list" }, full);
    expect(out).toContain('href="/tratamentos?objetivo=manchas"');
    expect(out).toContain('class="chip group"');
    expect(out).toContain("rail rail-fade");
    expect(out).toContain("md:flex-wrap");
  });

  it("cartão de tratamento: selo da categoria sobre a foto e seta circular", () => {
    const T = "bbbbbbbb-0000-4000-8000-000000000001";
    const ctx = {
      ...full,
      entries: new Map([[T, { id: T, type: "treatment", slug: "limpeza", title: "Limpeza", summary: "Resumo", data: { mediaId: A }, published: true, categoryIds: [C1] }]]),
    } as unknown as RenderContext;
    const out = render({ type: "treatment_list", heading: "Faciais", entryIds: [T] }, ctx);
    expect(out).toMatch(/glass-dark[^"]*">Facial</);
    expect(out).toContain("line-clamp-2");
    expect(out).toContain('class="card-media"');
    expect(splitMoreLabel("Ver todos em Facial")).toEqual({ short: "Ver todos", rest: " em Facial" });
    expect(splitMoreLabel("Catálogo")).toEqual({ short: "Catálogo", rest: "" });
  });

  it("chamada final: cartão em degradê com botão claro em pílula", () => {
    const out = render({ type: "cta", heading: "Vamos conversar?", action: { kind: "whatsapp", label: "Falar no WhatsApp" } }, full);
    expect(out).toContain("cta-card on-media");
    expect(out).toMatch(/class="btn btn-lg btn-on-dark"[^>]*data-cta="whatsapp"[^>]*data-cta-location="cta"[^>]*><svg/);
  });

  it("como funciona: faixa verde-clara, chips de ícone e pílula numerada", () => {
    const items = [
      { key: "k00001", icon: "calendario-relogio", title: "Agende" },
      { key: "k00002", icon: "pessoa-conversa", title: "Converse" },
    ];
    const out = render({ type: "care_flow", showLabel: false, items });
    expect(out).toContain("band-mint");
    expect(out.match(/icon-chip/g)).toHaveLength(2);
    expect(out).toContain(">01<");
  });
});

describe("barra de abas do celular", () => {
  const nav = [
    { label: "Tratamentos", href: "/tratamentos" },
    { label: "Instagram", href: "https://instagram.com/x" },
    { label: "Blog", href: "/blog" },
  ];

  it("Início + links internos do menu; botão central no meio", () => {
    const tabs = tabBarItems(nav);
    expect(tabs.map((t) => t.href)).toEqual(["/", "/tratamentos", "/blog"]);
    expect(tabs.map((t) => t.icon)).toEqual(["home", "sparkle", "book"]);
    expect(tabBarItems([...nav, { label: "A", href: "/a" }, { label: "B", href: "/b" }, { label: "C", href: "/c" }])).toHaveLength(4);
    expect(tabBarCtaIndex(3)).toBe(2);
    expect(tabBarCtaIndex(2)).toBe(1);
    expect(splitCtaLabel("Agendar avaliação")).toEqual({ short: "Agendar", rest: " avaliação" });
    expect(splitCtaLabel("Agendar")).toEqual({ short: "Agendar", rest: "" });
  });

  it("menu padrão (Início, Tratamentos, Blog, Sobre) vira Início, Tratamentos, [Agendar], Blog, Sobre", () => {
    const menu = [
      { label: "Início", href: "/" },
      { label: "Tratamentos", href: "/tratamentos" },
      { label: "Blog", href: "/blog" },
      { label: "Sobre", href: "/sobre" },
    ];
    const tabs = tabBarItems(menu);
    expect(tabs.map((t) => t.label)).toEqual(["Início", "Tratamentos", "Blog", "Sobre"]);
    expect(tabs.map((t) => t.icon)).toEqual(["home", "sparkle", "book", "info"]);
    const cta = <a href="https://wa.me/x">Agendar</a>;
    const out = renderToStaticMarkup(<TabBarList tabs={tabs} cta={cta} pathname="/sobre" />);
    expect([...out.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual(["/", "/tratamentos", "https://wa.me/x", "/blog", "/sobre"]);
    expect(out.match(/aria-current/g)).toHaveLength(1);
  });

  it("marca a aba atual com aria-current (subpáginas inclusas) e mantém o CTA no meio", () => {
    const cta = <a href="https://wa.me/x" data-cta="evaluation" data-cta-location="mobile_bar">Agendar</a>;
    const out = renderToStaticMarkup(<TabBar tabs={tabBarItems(nav)} cta={cta} />);
    expect(out).toMatch(/<a [^>]*aria-current="page"[^>]*href="\/tratamentos"|<a [^>]*href="\/tratamentos"[^>]*aria-current="page"/);
    expect(out.match(/aria-current/g)).toHaveLength(1);
    const order = [...out.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["/", "/tratamentos", "https://wa.me/x", "/blog"]);
    // Sem JS (fallback do servidor): nenhuma aba marcada.
    expect(renderToStaticMarkup(<TabBarList tabs={tabBarItems(nav)} cta={cta} pathname={null} />)).not.toContain("aria-current");
  });
});
