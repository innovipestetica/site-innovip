import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { RenderBlocks } from "@/components/blocks/render-blocks";
import { JsonLd, PageOpening } from "@/components/site/page-parts";
import { getMedia, getPublicSettings, getPublishedEntry, loadPublicContext } from "@/lib/cms/public-data";
import type { SiteSettings } from "@/lib/cms/settings";
import { absoluteUrl, buildMetadata, canonicalOrigin, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";

export async function generateMetadata(): Promise<Metadata> {
  const [home, settings] = await Promise.all([getPublishedEntry("home", "home"), getPublicSettings()]);
  if (!home) {
    return { title: { absolute: "Innovip — Clínica de Estética" }, robots: { index: false, follow: false } };
  }
  const image = await getMedia(home.seo.mediaId ?? (home.data.mediaId as string | undefined));
  return {
    ...buildMetadata({
      title: home.seo.title || settings.seo_default_title || home.title,
      description: home.seo.description || settings.seo_default_description || home.summary,
      path: "/",
      seo: home.seo,
      image,
    }),
    title: { absolute: home.seo.title || settings.seo_default_title || home.title },
  };
}

/**
 * Negócio local (schema.org) só com dados factuais das Configurações públicas.
 * Horários ficam de fora: no painel são texto livre ("Seg a sex: 9h às 19h"),
 * e gerar openingHoursSpecification a partir disso seria inventar estrutura.
 */
function localBusiness(s: SiteSettings) {
  if (!s.business_name) return null;
  const a = s.address;
  const sameAs = Object.values(s.social ?? {}).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": ["MedicalBusiness", "HealthAndBeautyBusiness"],
    "@id": `${canonicalOrigin()}/#clinica`,
    name: s.business_name,
    ...(s.legal_name ? { legalName: s.legal_name } : {}),
    url: absoluteUrl("/"),
    // Arquivo público estável (sem hash de build).
    logo: absoluteUrl("/brand/innovip-logo.webp"),
    image: absoluteUrl(DEFAULT_OG_IMAGE.url),
    priceRange: "$$",
    ...(s.phone ? { telephone: `+${s.phone}` } : {}),
    ...(s.email ? { email: s.email } : {}),
    ...(a?.street && a.city
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: [a.street, a.number, a.complement].filter(Boolean).join(", "),
            addressLocality: a.city,
            ...(a.state ? { addressRegion: a.state } : {}),
            ...(a.postal_code ? { postalCode: a.postal_code } : {}),
            addressCountry: "BR",
          },
        }
      : {}),
    ...(s.map_url ? { hasMap: s.map_url } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export default async function HomePage() {
  const [home, settings] = await Promise.all([getPublishedEntry("home", "home"), getPublicSettings()]);

  // Sem Home publicada: página provisória (noindex), sem conteúdo inventado.
  if (!home) {
    return (
      <main id="conteudo" className="section container-prose flex flex-1 flex-col items-center justify-center text-center" {...pageAttrs("home")}>
        <Logo size={200} priority />
        <h1 className="title-page mt-8">Site em construção</h1>
        <p className="lead mt-4 max-w-md">Em breve, o novo site da Innovip.</p>
      </main>
    );
  }

  const ctx = await loadPublicContext({ blocks: home.blocks, data: home.data });
  const business = localBusiness(settings);
  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("home")}>
      <PageOpening firstBlockType={home.blocks[0]?.type} title={home.title} summary={home.summary} />
      <RenderBlocks blocks={home.blocks} ctx={ctx} />
      {business ? <JsonLd data={business} /> : null}
    </main>
  );
}
