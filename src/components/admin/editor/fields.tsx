"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import type { ContentType } from "@/lib/cms/content-types";
import { CONTENT_TYPES, LIFECYCLE_LABEL, type LifecycleStatus } from "@/lib/cms/content-types";
import { centsToInput, localInputToUtc, parseBrlToCents, utcToLocalInput } from "@/lib/cms/format";
import { parseRichText, richTextToSource, type RichText } from "@/lib/cms/rich-text";
import type { MediaOption } from "@/lib/admin/media-types";
import { MediaField, MediaGalleryField } from "@/components/admin/media/media-field";
import { matchesSearch, moneyInputNeedsSync } from "@/lib/admin/autofill";
import { QuickEntryDialog } from "./quick-create";

const inputClass =
  "min-h-11 w-full rounded-[var(--radius-control)] border bg-surface-raised px-3 text-base text-ink";

function Described({
  id,
  label,
  hint,
  error,
  counter,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Contador de caracteres: tamanho atual e limite recomendado. */
  counter?: { length: number; recommended: number };
  children: (describedBy: string | undefined) => ReactNode;
}) {
  const hintId = hint ? `${id}-dica` : undefined;
  const errorId = error ? `${id}-erro` : undefined;
  const counterId = counter ? `${id}-contador` : undefined;
  const describedBy = [hintId, counterId, errorId].filter(Boolean).join(" ") || undefined;
  const over = counter ? counter.length > counter.recommended : false;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
        {counter ? (
          <span id={counterId} className={`shrink-0 text-xs tabular-nums ${over ? "font-semibold text-gold-700" : "text-muted"}`}>
            {counter.length}/{counter.recommended}
            <span className="sr-only"> caracteres{over ? ", acima do recomendado" : ""}</span>
          </span>
        ) : null}
      </div>
      {hint ? <p id={hintId} className="text-sm text-muted">{hint}</p> : null}
      {children(describedBy)}
      {error ? <p id={errorId} className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function TextInput(props: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  maxLength?: number;
  hint?: string;
  error?: string;
  type?: "text" | "date" | "url" | "tel" | "email";
  required?: boolean;
  placeholder?: string;
  /** Mostra contador com o limite recomendado. */
  recommended?: number;
  onBlur?: () => void;
  spellCheck?: boolean;
}) {
  const id = useId();
  const counter = props.recommended ? { length: (props.value ?? "").length, recommended: props.recommended } : undefined;
  return (
    <Described id={id} label={props.label} hint={props.hint} error={props.error} counter={counter}>
      {(describedBy) => (
        <input
          id={id}
          type={props.type ?? "text"}
          value={props.value ?? ""}
          maxLength={props.maxLength}
          required={props.required}
          placeholder={props.placeholder}
          spellCheck={props.spellCheck}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={describedBy}
          onBlur={props.onBlur}
          onChange={(e) => props.onChange(e.target.value === "" ? undefined : e.target.value)}
          className={`${inputClass} ${props.error ? "border-danger" : "border-line"}`}
        />
      )}
    </Described>
  );
}

export function TextArea(props: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  maxLength?: number;
  rows?: number;
  hint?: string;
  error?: string;
  placeholder?: string;
  recommended?: number;
}) {
  const id = useId();
  const counter = props.recommended ? { length: (props.value ?? "").length, recommended: props.recommended } : undefined;
  return (
    <Described id={id} label={props.label} hint={props.hint} error={props.error} counter={counter}>
      {(describedBy) => (
        <textarea
          id={id}
          rows={props.rows ?? 3}
          value={props.value ?? ""}
          maxLength={props.maxLength}
          placeholder={props.placeholder}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => props.onChange(e.target.value === "" ? undefined : e.target.value)}
          className={`${inputClass} py-2 ${props.error ? "border-danger" : "border-line"}`}
        />
      )}
    </Described>
  );
}

/** Texto rico editado com marcação leve; guarda o documento estruturado. */
export function RichTextArea(props: {
  label: string;
  value: RichText;
  onChange: (v: RichText) => void;
  error?: string;
}) {
  // Estado local do texto para não "pular" o cursor ao converter.
  const [source, setSource] = useState(() => richTextToSource(props.value));
  // Último documento enviado ao pai: se o valor mudar POR FORA (restaurar
  // rascunho, recarregar versão), o texto na tela é refeito a partir dele.
  const [emitted, setEmitted] = useState<RichText>(props.value);
  if (props.value !== emitted) {
    setEmitted(props.value);
    setSource(richTextToSource(props.value));
  }
  const id = useId();
  return (
    <Described
      id={id}
      label={props.label}
      error={props.error}
      hint="Parágrafos separados por linha em branco. ## subtítulo · - lista · 1. lista numerada · **negrito** · *itálico* · [texto](https://link ou /pagina)"
    >
      {(describedBy) => (
        <textarea
          id={id}
          rows={8}
          value={source}
          maxLength={20000}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const doc = parseRichText(e.target.value);
            setSource(e.target.value);
            setEmitted(doc);
            props.onChange(doc);
          }}
          className={`${inputClass} py-2 font-mono text-sm ${props.error ? "border-danger" : "border-line"}`}
        />
      )}
    </Described>
  );
}

export function Checkbox(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
        className="mt-1 size-5 accent-brand-700"
        aria-describedby={props.hint ? `${id}-dica` : undefined}
      />
      <div>
        <label htmlFor={id} className="text-sm font-semibold text-ink">{props.label}</label>
        {props.hint ? <p id={`${id}-dica`} className="text-sm text-muted">{props.hint}</p> : null}
      </div>
    </div>
  );
}

export function Select<T extends string>(props: {
  label: string;
  value: T | undefined;
  options: { value: T; label: string }[];
  onChange: (v: T | undefined) => void;
  emptyLabel?: string;
  hint?: string;
  error?: string;
}) {
  const id = useId();
  return (
    <Described id={id} label={props.label} hint={props.hint} error={props.error}>
      {(describedBy) => (
        <select
          id={id}
          value={props.value ?? ""}
          aria-describedby={describedBy}
          onChange={(e) => props.onChange((e.target.value || undefined) as T | undefined)}
          className={`${inputClass} border-line`}
        >
          {props.emptyLabel !== undefined ? <option value="">{props.emptyLabel}</option> : null}
          {props.options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}
    </Described>
  );
}

export function MoneyInput(props: {
  label: string;
  cents: number | undefined;
  onChange: (cents: number | undefined) => void;
  hint?: string;
  error?: string;
}) {
  const [text, setText] = useState(centsToInput(props.cents));
  const [localError, setLocalError] = useState<string>();
  // Valor mudou por fora (restaurar rascunho/versão): mostra o novo valor.
  const [prevCents, setPrevCents] = useState(props.cents);
  if (props.cents !== prevCents) {
    setPrevCents(props.cents);
    if (moneyInputNeedsSync(text, props.cents)) {
      setText(centsToInput(props.cents));
      setLocalError(undefined);
    }
  }
  const id = useId();
  return (
    <Described id={id} label={props.label} hint={props.hint ?? "Em reais, ex.: 199,90. Deixe vazio para não exibir preço."} error={localError ?? props.error}>
      {(describedBy) => (
        <input
          id={id}
          inputMode="decimal"
          value={text}
          aria-invalid={localError || props.error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            setText(e.target.value);
            const cents = parseBrlToCents(e.target.value);
            if (cents === null) {
              setLocalError("Valor inválido.");
            } else {
              setLocalError(undefined);
              props.onChange(cents);
            }
          }}
          className={`${inputClass} ${localError || props.error ? "border-danger" : "border-line"}`}
        />
      )}
    </Described>
  );
}

export function DateTimeInput(props: {
  label: string;
  value: string | undefined;
  onChange: (iso: string | undefined) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <Described id={id} label={props.label} hint="Horário de Brasília (America/Sao_Paulo)." error={props.error}>
      {(describedBy) => (
        <input
          id={id}
          type="datetime-local"
          value={utcToLocalInput(props.value)}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => props.onChange(e.target.value ? localInputToUtc(e.target.value) : undefined)}
          className={`${inputClass} ${props.error ? "border-danger" : "border-line"}`}
        />
      )}
    </Described>
  );
}

export type RefOption = {
  id: string | null;
  type: ContentType | null;
  title: string | null;
  slug: string | null;
  lifecycle_status: LifecycleStatus | null;
};

/** Escolha de vários conteúdos (ordem = ordem de seleção). */
export function EntryMultiPicker(props: {
  label: string;
  types: ContentType[];
  options: RefOption[];
  value: string[];
  onChange: (ids: string[]) => void;
  hint?: string;
  error?: string;
}) {
  const [filter, setFilter] = useState("");
  const [created, setCreated] = useState<RefOption[]>([]);
  const [creating, setCreating] = useState(false);
  const groupId = useId();
  const options = useMemo(() => [...created, ...props.options], [created, props.options]);
  const candidates = useMemo(
    () =>
      options.filter(
        (o) => o.id && o.type && props.types.includes(o.type) && matchesSearch(o.title, filter),
      ),
    [options, props.types, filter],
  );
  const byId = new Map(options.map((o) => [o.id, o]));
  const createType = props.types.length === 1 ? props.types[0]! : null;

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={props.error ? `${groupId}-erro` : undefined}>
      <legend className="text-sm font-semibold text-ink">{props.label}</legend>
      {props.hint ? <p className="text-sm text-muted">{props.hint}</p> : null}
      {props.value.length > 0 ? (
        <ol className="flex flex-col gap-1 text-sm">
          {props.value.map((id, idx) => {
            const o = byId.get(id);
            const editHref = o?.type ? `/admin/conteudo/${CONTENT_TYPES[o.type].segment}/${id}` : null;
            return (
              <li key={id} className="flex items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-1">
                <span>
                  {idx + 1}. {o?.title ?? "(item removido)"}
                  {o?.lifecycle_status && o.lifecycle_status !== "published" ? (
                    <span className="ml-2 text-xs text-gold-700">({LIFECYCLE_LABEL[o.lifecycle_status]} — precisa estar publicado)</span>
                  ) : null}
                </span>
                <span className="flex items-center gap-1">
                  {editHref && o?.lifecycle_status !== "published" ? (
                    <a href={editHref} target="_blank" rel="noopener" className="min-h-9 content-center rounded px-2 text-xs font-semibold text-brand-800 underline underline-offset-2 hover:bg-brand-100">
                      Abrir<span className="sr-only"> {o?.title} em nova aba</span> ↗
                    </a>
                  ) : null}
                  <button type="button" className="min-h-9 min-w-9 rounded hover:bg-brand-100" aria-label={`Subir ${o?.title ?? "item"}`} disabled={idx === 0}
                    onClick={() => { const n = [...props.value]; [n[idx - 1], n[idx]] = [n[idx]!, n[idx - 1]!]; props.onChange(n); }}>↑</button>
                  <button type="button" className="min-h-9 min-w-9 rounded hover:bg-brand-100" aria-label={`Remover ${o?.title ?? "item"}`}
                    onClick={() => props.onChange(props.value.filter((v) => v !== id))}>✕</button>
                </span>
              </li>
            );
          })}
        </ol>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label={`Filtrar ${props.label.toLowerCase()}`}
          placeholder="Filtrar por título"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={`${inputClass} min-w-48 flex-1 border-line`}
        />
        {createType ? (
          <button type="button" onClick={() => setCreating(true)}
            className="min-h-11 rounded-[var(--radius-control)] border border-dashed border-brand-700 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50">
            + Criar {CONTENT_TYPES[createType].label.toLowerCase()}
          </button>
        ) : null}
      </div>
      <div className="max-h-56 overflow-y-auto rounded-lg border border-line">
        {candidates.length === 0 ? (
          <p className="p-3 text-sm text-muted">
            Nenhum item encontrado{filter ? ` para “${filter}”` : ""}.
            {createType ? " Use “Criar” acima para cadastrar sem sair desta página." : ` Crie em ${props.types.map((t) => CONTENT_TYPES[t].plural).join(", ")}.`}
          </p>
        ) : (
          candidates.map((o) => {
            const checked = props.value.includes(o.id!);
            return (
              <label key={o.id} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 hover:bg-brand-50">
                <input
                  type="checkbox"
                  className="size-5 accent-brand-700"
                  checked={checked}
                  onChange={(e) =>
                    props.onChange(e.target.checked ? [...props.value, o.id!] : props.value.filter((v) => v !== o.id))
                  }
                />
                <span className="text-sm">{o.title}</span>
                {o.lifecycle_status ? <span className="ml-auto text-xs text-muted">{LIFECYCLE_LABEL[o.lifecycle_status]}</span> : null}
              </label>
            );
          })
        )}
      </div>
      {props.error ? <p id={`${groupId}-erro`} className="text-sm text-danger">{props.error}</p> : null}
      {createType ? (
        <QuickEntryDialog
          open={creating}
          onClose={() => setCreating(false)}
          type={createType}
          initialTitle={filter}
          onCreated={(option) => {
            setCreated((list) => [option, ...list]);
            props.onChange([...props.value, option.id!]);
            setFilter("");
          }}
        />
      ) : null}
    </fieldset>
  );
}

export type { MediaOption } from "@/lib/admin/media-types";

/**
 * Escolha de UMA imagem: miniatura + diálogo com biblioteca e envio ali mesmo
 * (sem precisar ir à aba Mídia).
 */
export function MediaPicker(props: {
  label: string;
  value: string | undefined;
  options: MediaOption[];
  onChange: (id: string | undefined) => void;
  hint?: string;
  error?: string;
  inherited?: { mediaId: string | undefined; label: string; applyLabel?: string };
}) {
  return <MediaField {...props} />;
}

/** Escolha de VÁRIAS imagens, com ordem (galerias e carrosséis). */
export function MediaMultiPicker(props: {
  label: string;
  value: string[];
  options: MediaOption[];
  onChange: (ids: string[]) => void;
  hint?: string;
  error?: string;
}) {
  return <MediaGalleryField {...props} />;
}
