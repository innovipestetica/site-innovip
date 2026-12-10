import { ImageResponse } from "next/og";
import { join } from "node:path";
import sharp from "sharp";

/**
 * Imagem padrão de compartilhamento (WhatsApp, redes sociais) para páginas
 * sem imagem própria no CMS. Gerada no build (não depende da requisição).
 * buildMetadata (src/lib/seo.ts) aponta para esta rota quando a página não
 * tem imagem, pois o openGraph da página substitui o do layout.
 */
export const alt = "Innovip — Clínica de estética em São Paulo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// O gerador não lê WebP: converte a logo para PNG uma vez, no carregamento do módulo.
const logoPng = await sharp(join(process.cwd(), "public/brand/innovip-logo.webp")).resize(340, 340).png().toBuffer();
const logoSrc = `data:image/png;base64,${logoPng.toString("base64")}`;

// Mesmos valores dos tokens de src/app/globals.css (o gerador não lê CSS).
const brand800 = "#22574a";
const brand900 = "#183f35";
const gold300 = "#e5c88b";
const gold700 = "#8a6a2a";
const ivory = "#f7f4ee";
const ink = "#1e2b27";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: ivory }}>
        <div
          style={{
            display: "flex",
            width: 500,
            height: "100%",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(160deg, ${brand800} 0%, ${brand900} 100%)`,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 380,
              height: 380,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 9999,
              background: ivory,
              border: `4px solid ${gold300}`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={logoSrc} width={320} height={320} />
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 6, color: gold700, textTransform: "uppercase" }}>
            Clínica de estética
          </div>
          <div style={{ display: "flex", marginTop: 16, fontSize: 112, fontWeight: 700, letterSpacing: -2, color: brand800, lineHeight: 1 }}>
            Innovip
          </div>
          <div style={{ display: "flex", width: 96, height: 4, marginTop: 32, background: gold300, borderRadius: 4 }} />
          <div style={{ display: "flex", marginTop: 32, fontSize: 34, lineHeight: 1.25, color: ink }}>
            Clínica de estética em São Paulo
          </div>
          <div style={{ display: "flex", marginTop: 14, fontSize: 24, color: "#55625e" }}>
            Cuidado facial e corporal com avaliação individual
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
