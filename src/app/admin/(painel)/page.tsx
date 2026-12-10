import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/admin";
import { dashboardCounts, type DashboardItem } from "@/lib/cms/admin-data";
import { CONTENT_TYPES, CONTENT_TYPE_LIST, publicPath } from "@/lib/cms/content-types";
import { AdminMain, EmptyState, PageHeader, StatusBadge, formatDateTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Início" };

const QUICK_ACTIONS: { href: string; label: string; help: string; external?: boolean; icon: string }[] = [
  { href: "/admin/conteudo/tratamentos/novo", label: "Novo tratamento", help: "Cria o rascunho e abre o editor.", icon: "M12 5v14M5 12h14" },
  { href: "/admin/conteudo/promocoes/novo", label: "Nova promoção", help: "Com datas, preço e condições.", icon: "M19 5 5 19M7 7.5a1.5 1.5 0 1 0 0-.01M17 17.5a1.5 1.5 0 1 0 0-.01" },
  { href: "/admin/midia", label: "Enviar imagens", help: "Arraste várias de uma vez.", icon: "M12 16V4m0 0-4 4m4-4 4 4M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" },
  { href: "/", label: "Ver site", help: "Abre o site em nova aba.", external: true, icon: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" },
];

export default function AdminHomePage() {
  return (
    <AdminMain>
      <PageHeader title="Painel Innovip" description="Atalhos, o que está em andamento e o resumo do conteúdo." />
      <Suspense fallback={<p className="mt-4 text-sm text-muted" role="status">Carregando…</p>}>
        <Dashboard />
      </Suspense>
    </AdminMain>
  );
}

async function Dashboard() {
  const admin = await requireAdmin();
  const { counts, recent, unpublished, mediaWithoutAlt } = await dashboardCounts();

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="atalhos">
        <h2 id="atalhos" className="sr-only">Atalhos</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((a) => {
            const Tag = a.external ? "a" : Link;
            return (
            <li key={a.href}>
              <Tag
                href={a.href}
                target={a.external ? "_blank" : undefined}
                rel={a.external ? "noopener" : undefined}
                className="group flex h-full items-start gap-3 rounded-[var(--radius-card)] border border-line bg-surface-raised p-4 hover:border-brand-700 hover:bg-brand-50"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={a.icon} />
                  </svg>
                </span>
                <span>
                  <span className="block font-semibold text-ink">
                    {a.label}
                    {a.external ? <span className="sr-only"> (abre em nova aba)</span> : null}
                  </span>
                  <span className="block text-sm text-muted">{a.help}</span>
                </span>
              </Tag>
            </li>
            );
          })}
        </ul>
      </section>

      {mediaWithoutAlt > 0 ? (
        <p className="rounded-[var(--radius-control)] border border-gold-300 bg-gold-100 px-4 py-3 text-sm text-gold-700">
          <strong>{mediaWithoutAlt}</strong> imagem(ns) sem texto alternativo.{" "}
          <Link href="/admin/midia?sem-texto=1" className="font-semibold underline underline-offset-4">Completar agora</Link>
          {" "}— ajuda quem usa leitor de tela e o Google.
        </p>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="pendentes">
          <h2 id="pendentes" className="mb-3 text-lg font-semibold text-brand-800">Rascunhos e alterações não publicadas</h2>
          <EntryList items={unpublished} empty="Nada pendente: tudo o que foi salvo está publicado." showPending />
        </section>
        <section aria-labelledby="recentes">
          <h2 id="recentes" className="mb-3 text-lg font-semibold text-brand-800">Editados recentemente</h2>
          <EntryList items={recent} empty="Nenhum conteúdo criado ainda." />
        </section>
      </div>

      <section aria-labelledby="resumo">
        <h2 id="resumo" className="mb-3 text-lg font-semibold text-brand-800">Conteúdo do site</h2>
        {/* Números reais do banco: nada de exemplo. */}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CONTENT_TYPE_LIST.map((type) => {
            const c = counts.get(type) ?? { published: 0, draft: 0, other: 0 };
            return (
              <li key={type}>
                <Link
                  href={`/admin/conteudo/${CONTENT_TYPES[type].segment}`}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-line bg-surface-raised p-4 hover:border-brand-300 hover:bg-brand-50"
                >
                  <span>
                    <span className="font-semibold text-ink">{CONTENT_TYPES[type].plural}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {c.published} publicado(s) · {c.draft} rascunho(s)
                      {c.other ? ` · ${c.other} outro(s)` : ""}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-brand-700">→</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="text-xs text-muted">
        Conectado como <strong className="text-ink">{admin.email ?? "administrador"}</strong>, com verificação em duas etapas.
      </p>
    </div>
  );
}

function EntryList({ items, empty, showPending }: { items: DashboardItem[]; empty: string; showPending?: boolean }) {
  if (items.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface-raised">
      {items.map((r) => {
        const path = r.lifecycleStatus === "published" && r.slug ? publicPath(r.type, r.slug) : null;
        return (
          <li key={r.id} className="flex items-center gap-2 pr-2 hover:bg-brand-50">
            <Link href={`/admin/conteudo/${CONTENT_TYPES[r.type].segment}/${r.id}`} className="flex min-h-14 min-w-0 flex-1 flex-col justify-center px-4 py-2">
              <span className="truncate font-medium text-ink">{r.title || "(sem título)"}</span>
              <span className="text-xs text-muted">
                {CONTENT_TYPES[r.type].label} · {formatDateTime(r.updatedAt)}
                {showPending && r.pendingChanges ? " · alterações salvas, não publicadas" : ""}
              </span>
            </Link>
            <StatusBadge status={r.lifecycleStatus} />
            {path ? (
              <a href={path} target="_blank" rel="noopener" className="min-h-11 content-center rounded px-2 text-sm text-brand-800 hover:bg-brand-100" aria-label={`Ver “${r.title}” no site (nova aba)`}>
                ↗
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
