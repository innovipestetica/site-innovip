"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

/**
 * Busca e filtros da lista com efeito imediato (sem botão "Filtrar"):
 * digita → a lista atualiza após uma pausa curta. Continua funcionando sem
 * JavaScript (formulário GET com botão).
 */
export function ListFilters(props: {
  q: string;
  status: string;
  sort: string;
  statuses: { value: string; label: string }[];
  sorts: { value: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(props.q);
  const [status, setStatus] = useState(props.status);
  const [sort, setSort] = useState(props.sort);
  const timer = useRef<number | undefined>(undefined);

  function apply(next: { q?: string; status?: string; sort?: string }) {
    const params = new URLSearchParams();
    const values = { q, status, sort, ...next };
    if (values.q.trim()) params.set("q", values.q.trim().slice(0, 80));
    if (values.status !== "all") params.set("status", values.status);
    if (values.sort !== "updated") params.set("ordem", values.sort);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  return (
    <form
      method="get"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        window.clearTimeout(timer.current);
        apply({});
      }}
      className="mb-4 grid gap-3 rounded-[var(--radius-card)] border border-line bg-surface-raised p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="busca" className="text-sm font-semibold">Buscar</label>
        <input
          id="busca"
          name="q"
          value={q}
          type="search"
          maxLength={80}
          placeholder="Título ou endereço"
          onChange={(e) => {
            const value = e.target.value;
            setQ(value);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => apply({ q: value }), 350);
          }}
          className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-raised px-3"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="estado" className="text-sm font-semibold">Estado</label>
        <select id="estado" name="status" value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            apply({ status: e.target.value });
          }}
          className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-raised px-3">
          {props.statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ordem" className="text-sm font-semibold">Ordenar</label>
        <select id="ordem" name="ordem" value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            apply({ sort: e.target.value });
          }}
          className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-raised px-3">
          {props.sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      <p className="text-sm text-muted sm:col-span-3" role="status" aria-live="polite">{pending ? "Atualizando a lista…" : ""}</p>
      <noscript>
        <button type="submit" className="min-h-11 rounded-[var(--radius-control)] border border-brand-700 px-5 font-semibold text-brand-800">Filtrar</button>
      </noscript>
    </form>
  );
}
