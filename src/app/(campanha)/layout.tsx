import { SiteFooter } from "@/components/site/site-footer";

/**
 * Landing pages de campanha: sem o menu do site, mas com o rodapé reduzido
 * (CNPJ, responsável técnico, links legais e o banner/preferências de cookies,
 * que também condiciona o Pixel da Meta ao consentimento).
 */
export default function CampaignLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter reduced />
    </>
  );
}
