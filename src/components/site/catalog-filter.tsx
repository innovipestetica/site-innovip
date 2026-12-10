"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { hiddenCss, matchCatalog, type CatalogItem, type CatalogValues } from "./catalog-match";
import { useHydrated } from "@/components/ui/use-hydrated";

type Option = { slug: string; name: string };
export type { CatalogItem, CatalogValues };

const field =
  "h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 text-base text-ink transition-colors hover:border-brand-300 focus-visible:border-brand-700";
const label = "text-sm font-semibold text-ink";

/**
 * Filtro do catálogo que responde enquanto a pessoa digita ou escolhe, sem
 * recarregar a página. O estado fica no endereço (?q=&objetivo=&categoria=),
 * então links filtrados continuam funcionando. Sem JavaScript, o formulário
 * envia por GET com o botão "Filtrar" (servidor filtra igual).
 * Os cards ficam fora deste componente (lista `listId`); aqui só se decide
 * quais ids aparecem.
 */
export function CatalogFilter({
  items,
  concerns,
  categories,
  initial,
  listId,
  idPrefix = "",
}: {
  items: CatalogItem[];
  concerns: Option[];
  categories: Option[];
  initial: CatalogValues;
  listId: string;
  idPrefix?: string;
}) {
  const hydrated = useHydrated();
  const [values, setValues] = useState<CatalogValues>(initial);
  const set = (patch: Partial<CatalogValues>) => setValues((v) => ({ ...v, ...patch }));

  const filtered = useMemo(() => matchCatalog(items, values), [items, values]);
  const css = hiddenCss(listId, items, filtered);

  // Endereço acompanha os filtros (com pausa curta: alguns navegadores limitam
  // o número de replaceState por segundo).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (values.q.trim()) params.set("q", values.q.trim());
      if (values.objetivo) params.set("objetivo", values.objetivo);
      if (values.categoria) params.set("categoria", values.categoria);
      const qs = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    }, 300);
    return () => window.clearTimeout(t);
  }, [values]);

  const active = [
    concerns.find((c) => c.slug === values.objetivo)?.name,
    categories.find((c) => c.slug === values.categoria)?.name,
    values.q.trim() ? `“${values.q.trim()}”` : null,
  ].filter(Boolean);

  const chip =
    "inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-surface px-4 text-sm font-semibold text-brand-800 transition-colors hover:border-brand-300 hover:bg-brand-50 has-[:checked]:border-brand-700 has-[:checked]:bg-brand-700 has-[:checked]:text-white has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-700";

  return (
    <>
      {css ? <style>{css}</style> : null}
      <form
        method="get"
        role="search"
        aria-label="Filtrar tratamentos"
        onSubmit={(e) => hydrated && e.preventDefault()}
        className="card grid gap-5 p-5 sm:p-6"
      >
        <div className={`grid gap-4 ${concerns.length ? "sm:grid-cols-2" : ""}`}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}busca`} className={label}>Buscar pelo nome ou palavra</label>
            <input id={`${idPrefix}busca`} name="q" type="search" value={values.q} maxLength={60} placeholder="Ex.: manchas, flacidez"
              onChange={(e) => set({ q: e.target.value })} className={field} />
          </div>
          {concerns.length ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${idPrefix}objetivo`} className={label}>O que deseja tratar</label>
              <select id={`${idPrefix}objetivo`} name="objetivo" value={values.objetivo} onChange={(e) => set({ objetivo: e.target.value })} className={field}>
                <option value="">Todos os objetivos</option>
                {concerns.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
          ) : null}
        </div>
        {categories.length ? (
          <fieldset>
            <legend className={`${label} mb-2`}>Categoria</legend>
            <div className="flex flex-wrap gap-2">
              {[{ slug: "", name: "Todas" }, ...categories].map((c) => (
                <label key={c.slug || "todas"} className={chip}>
                  <input
                    type="radio"
                    name="categoria"
                    value={c.slug}
                    checked={values.categoria === c.slug}
                    onChange={() => set({ categoria: c.slug })}
                    className="sr-only"
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <noscript>
          <button type="submit" className="btn btn-primary">Filtrar</button>
        </noscript>
      </form>

      <p className="mb-5 mt-8 min-h-5 text-sm text-muted" role="status">
        {active.length ? (
          <>
            {filtered.length} resultado(s) para {active.join(" · ")}.{" "}
            <Link href="/tratamentos" className="font-semibold text-brand-800 underline underline-offset-4"
              onClick={(e) => {
                if (!hydrated) return;
                e.preventDefault();
                setValues({ q: "", objetivo: "", categoria: "" });
              }}>
              Limpar filtros
            </Link>
          </>
        ) : null}
        {filtered.length === 0 ? (
          <span className="mt-2 block text-base">Nenhum tratamento com esses filtros. Fale com a equipe na avaliação.</span>
        ) : null}
      </p>
    </>
  );
}
