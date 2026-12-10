import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SOCIAL_ICONS } from "@/components/brand/icons";
import { ConsentManager, ConsentPreferencesButton } from "@/components/consent/consent-manager";
import { trackingConfig } from "@/lib/consent/tracking-config";
import { addressParts, formatPhone } from "@/lib/cms/format";
import { getLegalLinks, getNavigation } from "@/lib/cms/navigation";
import { getPublicSettings } from "@/lib/cms/public-data";
import { phoneHref, whatsappHref } from "@/lib/cms/settings";

const DEFAULT_NOTE = "Clínica de estética facial e corporal em São Paulo.";

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-semibold tracking-[0.16em] text-gold-300 uppercase">{children}</h2>;
}

/** Rodapé: só mostra o que está preenchido nas Configurações públicas. */
export async function SiteFooter({ reduced = false }: { reduced?: boolean }) {
  const [s, nav, legal] = await Promise.all([getPublicSettings(), reduced ? Promise.resolve([]) : getNavigation(), getLegalLinks()]);
  const wa = whatsappHref(s);
  const tel = phoneHref(s);
  const address = addressParts(s.address);
  const socials = Object.entries(s.social ?? {}).filter(([, url]) => !!url) as [string, string][];
  const name = s.business_name || "Innovip";
  const tracking = trackingConfig();
  const policyHref = legal.find((l) => l.href === "/cookies")?.href ?? legal.find((l) => l.href === "/privacidade")?.href ?? null;
  const linkCls = "inline-flex min-h-11 items-center text-white/85 underline-offset-4 transition-colors hover:text-white hover:underline";
  const hasContact = !!(wa || tel || s.email || address.length || s.map_url);

  return (
    <footer className="mt-auto rounded-t-[var(--radius-sheet)] bg-brand-900 text-white/85">
      <div className="container-site grid gap-x-10 gap-y-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:py-16">
        {/* Marca: logo + nome + frase curta + redes. */}
        <div className="flex flex-col items-start gap-4">
          <Link href="/" className="flex items-center gap-3 rounded-[var(--radius-control)]" aria-label={`${name} — página inicial`}>
            {/* Fundo marfim: o verde da logo não tem contraste sobre o verde escuro. */}
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-surface shadow-[var(--shadow-card)]">
              <Logo size={56} alt="" className="size-14" />
            </span>
            <span className="font-display text-lg leading-tight font-bold text-white">{name}</span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed">{s.footer_note || DEFAULT_NOTE}</p>
          {s.responsible_technical ? <p className="text-xs text-white/70">Responsável técnico: {s.responsible_technical}</p> : null}
          {socials.length ? (
            <ul className="flex flex-wrap gap-2" aria-label="Redes sociais">
              {socials.map(([net, url]) => {
                const meta = SOCIAL_ICONS[net];
                const label = meta?.label ?? net;
                return (
                  <li key={net}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${label} (abre em nova aba)`}
                      className="grid size-11 place-items-center rounded-full border border-white/20 text-white/90 transition-colors hover:border-gold-300 hover:bg-white/10 hover:text-white"
                    >
                      {meta ? <meta.Icon className="size-5" /> : <span aria-hidden="true" className="text-xs font-semibold uppercase">{net.slice(0, 2)}</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        {hasContact ? (
          <div>
            <ColumnTitle>Contato</ColumnTitle>
            <ul className="mt-3 text-sm">
              {wa ? <li><a href={wa} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-cta-location="footer" className={linkCls}>WhatsApp<span className="sr-only"> (abre em nova aba)</span></a></li> : null}
              {tel && s.phone ? <li><a href={tel} className={linkCls}>{formatPhone(s.phone)}</a></li> : null}
              {s.email ? <li><a href={`mailto:${s.email}`} className={`${linkCls} break-all`}>{s.email}</a></li> : null}
              {address.length ? (
                <li className="mt-2">
                  <address className="leading-relaxed not-italic">
                    {address.map((line) => <span key={line} className="block">{line}</span>)}
                  </address>
                </li>
              ) : null}
              {s.map_url ? <li><a href={s.map_url} target="_blank" rel="noopener noreferrer" className={linkCls}>Ver no mapa<span className="sr-only"> (abre em nova aba)</span></a></li> : null}
            </ul>
          </div>
        ) : null}

        {s.hours?.length ? (
          <div>
            <ColumnTitle>Horários</ColumnTitle>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {s.hours.map((h, i) => (
                <div key={i} className="contents"><dt className="font-semibold text-white">{h.label}</dt><dd>{h.value}</dd></div>
              ))}
            </dl>
          </div>
        ) : null}

        {nav.length ? (
          <div>
            <ColumnTitle>Navegação</ColumnTitle>
            <ul className="mt-3 text-sm">
              {nav.map((n) => <li key={n.href}><Link href={n.href} className={linkCls}>{n.label}</Link></li>)}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="border-t border-white/15">
        <div className="container-site flex flex-col gap-2 py-4 text-xs text-white/70 md:flex-row md:items-center md:justify-between">
          <p>
            © {name}
            {s.legal_name ? ` · ${s.legal_name}` : ""}
            {s.cnpj ? ` · CNPJ ${s.cnpj}` : ""}
          </p>
          {legal.length || tracking.enabled ? (
            <ul className="flex flex-wrap gap-x-5" aria-label="Informações legais">
              {legal.map((l) => <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
              {tracking.enabled ? (
                <li><ConsentPreferencesButton className={`${linkCls} cursor-pointer`} /></li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </div>
      {/* Banner/preferências: só existem quando o rastreamento está ligado. */}
      {tracking.enabled ? (
        <Suspense fallback={null}>
          <ConsentManager gtmId={tracking.gtmId} siteName={name} policyHref={policyHref} />
        </Suspense>
      ) : null}
    </footer>
  );
}
