import type { Metadata } from "next";
import { BlackLandingPage } from "@/components/site/black-landing-page";
import { getMedia, getPublishedEntry } from "@/lib/cms/public-data";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedEntry("landing", "black");
  const image = page ? await getMedia(page.seo.mediaId) : null;
  return buildMetadata({
    title: page?.title || "Lista VIP",
    description: page?.summary || "Entre para a lista VIP da Innovip e receba novidades, condições especiais e atendimento próximo.",
    path: "/black",
    seo: page?.seo,
    image,
  });
}

export default function VipLandingRoute() {
  return <BlackLandingPage />;
}
