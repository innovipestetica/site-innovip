import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Picture, RenderBlocks } from "@/components/blocks/render-blocks";
import { heroPlace } from "@/components/blocks/hero";
import { CmsPageView, cmsPageMetadata } from "@/components/site/cms-page";
import { EvaluationLink } from "@/components/site/evaluation-link";
import { Breadcrumbs, IntroActions, JsonLd, PageIntro, SectionHeading } from "@/components/site/page-parts";
import { aboutBlocks, aboutPhotoId, aboutSentence, clinicAreas, mentionsEvaluation } from "@/lib/cms/about";
import type { Block } from "@/lib/cms/blocks";
import { addressParts, formatPhone } from "@/lib/cms/format";
import { getPublicSettings, getPublicTaxonomies, getPublishedEntry, listPublished, loadPublicContext } from "@/lib/cms/public-data";
import { evaluationTarget, whatsappHref } from "@/lib/cms/settings";
import { absoluteUrl, buildMetadata, canonicalOrigin } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";

/**
 * /sobre — se houver no CMS uma página publicada "sobre", ela é exibida como
 * qualquer página institucional. Senão, uma página padrão montada SÓ com
 * dados reais: Configurações públicas, categorias com tratamento publicado e
 * blocos da Home (achados pelo tipo; editáveis no painel, na Home).
 * Nada de ano de fundação, nº de clientes, equipe, prêmios ou depoimentos.
 */

async function loadAbout() {
  const [home, settings, treatments, { categories, concerns }] = await Promise.all([
    getPublishedEntry("home", "home"),
    getPublicSettings(),
    listPublished("treatment"),
    getPublicTaxonomies(),
  ]);
  const name = settings.business_name || "Innovip";
  const blocks = aboutBlocks(home?.blocks ?? []);
  const intro = blocks.hero?.subheading || home?.summary || settings.seo_default_description || null;
  const usedCategories = new Set(treatments.flatMap((t) => t.treatment?.categoryIds ?? []));
  const treatmentCategories = categories.filter((c) => usedCategories.has(c.id));
  const areas = clinicAreas(treatmentCategories.map((c) => c.name), concerns.map((c) => c.area));
  const sentence = aboutSentence(name, areas, heroPlace(settings));
  const evaluation = mentionsEvaluation(blocks.hero?.heading, blocks.hero?.subheading, home?.summary);
  return { name, settings, blocks, intro, treatmentCategories, sentence, evaluation };
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedEntry("page", "sobre");
  if (page) return cmsPageMetadata(page);
  const { name, sentence } = await loadAbout();
  return buildMetadata({ title: `Sobre a ${name}`, description: sentence, path: "/sobre" });
}

export default async function AboutPage() {
  const page = await getPublishedEntry("page", "sobre");
  if (page) return <CmsPageView page={page} />;

  const { name, settings, blocks, intro, treatmentCategories, sentence, evaluation } = await loadAbout();
  const photoId = aboutPhotoId(blocks);
  // Títulos padrão quando o bloco da Home não tem título próprio.
  const why = blocks.why && { ...blocks.why, heading: blocks.why.heading || `Por que escolher a ${name}` };
  const flow = blocks.flow && { ...blocks.flow, heading: blocks.flow.heading || "Como funciona" };
  const homeBlocks = [why, flow].filter((b): b is NonNullable<typeof b> => !!b) as Block[];
  const ctx = await loadPublicContext({ blocks: [...homeBlocks, ...(blocks.cta ? [blocks.cta] : [])], extra: { mediaId: photoId } });
  const photo = photoId ? ctx.media.get(photoId) : undefined;

  const target = evaluationTarget(settings);
  const wa = whatsappHref(settings);
  const address = addressParts(settings.address);
  const place = heroPlace(settings);
  const hours = settings.hours ?? [];
  const title = `Sobre a ${name}`;

  const facts: { icon: IconName; title: string; body: ReactNode }[] = [];
  if (place || address.length) facts.push({ icon: "pin", title: "Endereço", body: place ?? address[0] });
  if (hours.length) facts.push({ icon: "clock", title: "Horários", body: hours.map((h) => `${h.label}: ${h.value}`).join(" · ") });
  if (settings.whatsapp) {
    facts.push({ icon: "chat", title: "Atendimento pelo WhatsApp", body: formatPhone(settings.whatsapp) });
  } else if (target?.mode === "link") {
    facts.push({ icon: "chat", title: "Agendamento", body: "Agendamento on-line pelo site" });
  }
  if (treatmentCategories.length) {
    facts.push({
      icon: "sparkle",
      title: "Tratamentos",
      body: (
        <span className="mt-1 flex flex-wrap gap-2">
          {treatmentCategories.map((c) => (
            <Link key={c.id} href={`/tratamentos/categoria/${c.slug}`} className="chip text-sm">{c.name}</Link>
          ))}
        </span>
      ),
    });
  }
  const credits = [
    settings.legal_name ? `Razão social: ${settings.legal_name}` : null,
    settings.responsible_technical ? `Responsável técnico: ${settings.responsible_technical}` : null,
  ].filter((c): c is string => !!c);
  const hasVisit = address.length > 0 || hours.length > 0 || !!settings.map_url;

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("page")}>
      <div className="band-mesh pb-6">
        <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Sobre", href: "/sobre" }]} />
        <PageIntro eyebrow="Sobre nós" title={title} summary={intro}>
          {target ? (
            <IntroActions>
              <EvaluationLink target={target} location="about_intro" showIcon className="btn btn-primary btn-lg" />
              <Link href="/tratamentos" className="btn btn-secondary btn-lg">Ver tratamentos</Link>
            </IntroActions>
          ) : null}
        </PageIntro>
      </div>

      {/* Quem somos: foto + texto factual + cartões de fato. */}
      <section aria-labelledby="quem-somos" className="section container-site">
        <div className={`grid items-center gap-10 ${photo ? "lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14" : ""}`}>
          {photo ? (
            <div className="relative">
              <div aria-hidden="true" className="absolute -inset-3 -z-10 rounded-[calc(var(--radius-sheet)+0.75rem)] bg-[radial-gradient(closest-side,rgb(229_200_139/0.35),transparent)]" />
              <div className="aspect-[4/3] overflow-hidden rounded-[var(--radius-sheet)] shadow-[var(--shadow-float)] lg:aspect-[4/5]">
                <Picture media={photo} sizes="(min-width: 1024px) 520px, 100vw" className="h-full w-full object-cover" />
              </div>
            </div>
          ) : null}
          <div className={photo ? "" : "max-w-3xl"}>
            <p className="eyebrow">{name}</p>
            <h2 id="quem-somos" className="title-section mt-3">Quem somos</h2>
            <p className="lead mt-5">{sentence}</p>
            {evaluation ? <p className="lead mt-3">Cada atendimento começa por uma avaliação individual.</p> : null}
            {facts.length ? (
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {facts.map((f) => (
                  <li key={f.title} className={`card flex items-start gap-4 p-4 ${f.icon === "sparkle" ? "sm:col-span-2" : ""}`}>
                    <span className="icon-chip"><Icon name={f.icon} /></span>
                    <div className="min-w-0 text-sm">
                      <p className="font-display text-base font-bold text-brand-800">{f.title}</p>
                      <div className="mt-0.5 leading-relaxed text-muted">{f.body}</div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            {credits.length ? <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">{credits.join(" · ")}</p> : null}
          </div>
        </div>
      </section>

      {/* "Por que escolher" e "Como funciona": os mesmos blocos da Home. */}
      {homeBlocks.length ? <RenderBlocks blocks={homeBlocks} ctx={ctx} pageHasTitle /> : null}

      {hasVisit ? (
        <section aria-labelledby="onde-estamos" className="section container-site">
          <SectionHeading id="onde-estamos" eyebrow="Visite a clínica" title="Onde estamos" />
          <div className="card grid gap-8 p-6 sm:p-8 md:grid-cols-2 md:gap-10">
            {address.length || settings.map_url ? (
              <div className="flex items-start gap-4">
                <span className="icon-chip"><Icon name="pin" /></span>
                <div>
                  <h3 className="font-display text-lg font-bold text-brand-800">Endereço</h3>
                  {address.length ? (
                    <address className="mt-1 leading-relaxed text-muted not-italic">
                      {address.map((line) => <span key={line} className="block">{line}</span>)}
                    </address>
                  ) : null}
                  <div className="mt-5 flex flex-wrap gap-3">
                    {settings.map_url ? (
                      <a href={settings.map_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                        Ver no mapa<span className="sr-only"> (abre em nova aba)</span>
                      </a>
                    ) : null}
                    {wa ? (
                      <a href={wa} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-cta-location="about_visit" className="btn btn-secondary">
                        WhatsApp<span className="sr-only"> (abre em nova aba)</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
            {hours.length ? (
              <div className="flex items-start gap-4">
                <span className="icon-chip"><Icon name="clock" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-bold text-brand-800">Horários</h3>
                  <dl className="mt-2 divide-y divide-line">
                    {hours.map((h, i) => (
                      <div key={i} className="flex flex-wrap justify-between gap-x-4 py-2">
                        <dt className="font-semibold text-ink">{h.label}</dt>
                        <dd className="text-muted">{h.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {blocks.cta ? (
        <RenderBlocks blocks={[blocks.cta]} ctx={ctx} pageHasTitle />
      ) : target ? (
        <section aria-labelledby="sobre-cta" className="section container-site">
          <div className="cta-card rounded-[var(--radius-sheet)] px-6 py-10 text-center text-white sm:px-12 sm:py-14">
            <h2 id="sobre-cta" className="font-display text-[clamp(1.625rem,1.25rem+1.5vw,2.25rem)] font-bold leading-tight tracking-[-0.03em]">
              Agende sua avaliação
            </h2>
            {place ? <p className="mx-auto mt-3 max-w-xl text-white/85">Na {name}, em {place}.</p> : null}
            <div className="mt-7 flex justify-center">
              <EvaluationLink target={target} location="about_cta" showIcon className="btn btn-on-dark btn-lg" />
            </div>
          </div>
        </section>
      ) : null}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: title,
          description: sentence,
          url: absoluteUrl("/sobre"),
          about: { "@id": `${canonicalOrigin()}/#clinica` },
          inLanguage: "pt-BR",
        }}
      />
    </main>
  );
}

type IconName = "pin" | "clock" | "chat" | "sparkle";

function Icon({ name }: { name: IconName }) {
  const d = {
    pin: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4.5l3 2",
    chat: "M4.5 18.5V6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8.5zM8.5 9.5h7M8.5 12.5h4.5",
    sparkle: "M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9z",
  }[name];
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
