"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Alert, buttonPrimary, buttonSecondary } from "@/components/ui/form";
import { useHydrated } from "@/components/ui/use-hydrated";
import { StatusBadge, formatDateTime } from "@/components/admin/ui";
import { toast } from "@/components/admin/toast";
import { useSaveShortcut, useUnsavedChangesGuard } from "@/components/admin/use-unsaved";
import { useLocalDraft } from "@/components/admin/use-local-draft";
import { MediaLibraryProvider } from "@/components/admin/media/media-library";
import { draftKey } from "@/lib/admin/local-draft";
import { SEO_DESCRIPTION_RECOMMENDED, normalizeSlugInput } from "@/lib/admin/autofill";
import {
  CONTENT_TYPES,
  publicPath,
  slugify,
  type ContentType,
  type LifecycleStatus,
  type VersionPayload,
} from "@/lib/cms/content-types";
import type { Block } from "@/lib/cms/blocks";
import {
  archiveAction,
  changeSlugAction,
  checkPublishAction,
  duplicateAction,
  publishAction,
  saveVersionAction,
  unarchiveAction,
  unpublishAction,
} from "@/app/admin/(painel)/conteudo/actions";
import { BlocksEditor } from "./blocks-editor";
import {
  Checkbox,
  DateTimeInput,
  EntryMultiPicker,
  MediaPicker,
  MoneyInput,
  TextArea,
  TextInput,
  type MediaOption,
  type RefOption,
} from "./fields";
import { confirmDialog, promptDialog } from "@/components/admin/dialog";
import { ColorField } from "./style-editor";
import { SeoPanel } from "./seo-panel";
import { QuickTaxonomyDialog, type TaxonomyKind } from "./quick-create";

export type Taxonomy = { id: string; name: string; status: string };

export type EditorProps = {
  entry: {
    id: string;
    type: ContentType;
    slug: string;
    lifecycleStatus: LifecycleStatus;
    latestRevision: number;
    latestVersionId: string;
    publishedRevision: number | null;
    firstPublishedAt?: string | null;
    schemaMismatch: boolean;
  };
  initialPayload: VersionPayload;
  refOptions: RefOption[];
  mediaOptions: MediaOption[];
  categories: Taxonomy[];
  concerns: Taxonomy[];
};

type Message = { tone: "error" | "success" | "info"; text: string; list?: string[]; link?: { href: string; label: string } };
type DraftValue = { payload: VersionPayload; slug: string };
type SaveResult = { revision: number; versionId: string } | null;

export function EntryEditor(props: EditorProps) {
  return (
    <MediaLibraryProvider initial={props.mediaOptions}>
      <EntryEditorInner {...props} />
    </MediaLibraryProvider>
  );
}

function EntryEditorInner(props: EditorProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { entry } = props;
  const meta = CONTENT_TYPES[entry.type];
  const hasSlug = entry.type !== "home";
  const neverPublished = entry.publishedRevision === null && !entry.firstPublishedAt;
  const isArchived = entry.lifecycleStatus === "archived";

  const [payload, setPayload] = useState<VersionPayload>(props.initialPayload);
  const [saved, setSaved] = useState(() => JSON.stringify(props.initialPayload));
  const [revision, setRevision] = useState(entry.latestRevision);
  const [versionId, setVersionId] = useState(entry.latestVersionId);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [slugValue, setSlugValue] = useState(entry.slug);
  const [savedSlug, setSavedSlug] = useState(entry.slug);
  // Endereço acompanha o título enquanto nunca publicado e não editado à mão.
  const [slugAuto, setSlugAuto] = useState(
    () => hasSlug && neverPublished && entry.type !== "landing" && entry.slug === slugify(props.initialPayload.title),
  );
  const [createdCategories, setCreatedCategories] = useState<Taxonomy[]>([]);
  const [createdConcerns, setCreatedConcerns] = useState<Taxonomy[]>([]);

  const payloadJson = useMemo(() => JSON.stringify(payload), [payload]);
  const payloadDirty = payloadJson !== saved;
  const slugDirty = hasSlug && !!slugify(slugValue) && slugify(slugValue) !== savedSlug;
  const dirty = payloadDirty || slugDirty;
  // Outra aba/pessoa salvou uma revisão mais nova que a deste editor.
  const staleExternal = entry.latestRevision > revision;
  // Remonta os campos quando o conteúdo é trocado por fora (rascunho
  // restaurado, versão recarregada): campos com texto local (texto rico,
  // preço) refazem o que mostram.
  const [formNonce, setFormNonce] = useState(0);
  // Página preservada pelo Next (Activity) e revisão nova vinda do servidor
  // (ex.: "Restaurar versão" no histórico): sem alterações locais, recarrega
  // tudo das props. Com alterações, mostra o aviso e bloqueia publicar/prévia.
  if (staleExternal && !dirty && !busy) {
    setPayload(props.initialPayload);
    setSaved(JSON.stringify(props.initialPayload));
    setRevision(entry.latestRevision);
    setVersionId(entry.latestVersionId);
    setSlugValue(entry.slug);
    setSavedSlug(entry.slug);
    setIssues({});
    setConflict(false);
    setMessage(null);
    setFormNonce((n) => n + 1);
  }
  // Endereço automático só enquanto nunca publicado (desliga ao publicar).
  const slugAutoOn = slugAuto && neverPublished;

  const draftValue = useMemo<DraftValue>(() => ({ payload, slug: slugValue }), [payload, slugValue]);
  const [pendingRestore, setPendingRestore] = useState(true);
  const localDraft = useLocalDraft<DraftValue>(draftKey("conteudo", entry.id), {
    value: draftValue,
    // Enquanto há um rascunho antigo para decidir, não sobrescreve.
    dirty: dirty && !pendingRestore,
    baseRevision: revision,
  });
  const found = localDraft.found;
  const initialPayloadJson = useMemo(() => JSON.stringify(props.initialPayload), [props.initialPayload]);
  const restorable = useMemo(() => {
    if (!found) return null;
    const draftJson = JSON.stringify(found.value.payload);
    // Diferente do que veio do servidor E do que já está na tela.
    const differsFromServer = draftJson !== initialPayloadJson || found.value.slug !== entry.slug;
    const differsFromScreen = draftJson !== payloadJson || found.value.slug !== slugValue;
    return differsFromServer && differsFromScreen ? found : null;
  }, [found, initialPayloadJson, entry.slug, payloadJson, slugValue]);
  if (pendingRestore && !restorable && hydrated) setPendingRestore(false);

  useUnsavedChangesGuard(dirty, { hasLocalDraft: true });

  const set = <K extends keyof VersionPayload>(key: K, value: VersionPayload[K]) =>
    setPayload((p) => ({ ...p, [key]: value }));
  const setData = (key: string, value: unknown) =>
    setPayload((p) => ({ ...p, data: { ...p.data, [key]: value === "" ? undefined : value } }));
  const setDetail = (key: string, value: unknown) =>
    setPayload((p) => ({ ...p, details: { ...p.details, [key]: value === "" ? undefined : value } }));
  const d = payload.data as Record<string, string | undefined>;
  const det = payload.details as Record<string, unknown>;

  function onTitle(title: string) {
    set("title", title);
    if (slugAutoOn && slugify(title)) setSlugValue(slugify(title));
  }

  async function run<T>(label: string, fn: () => Promise<T>): Promise<T | undefined> {
    if (busy) return undefined;
    setBusy(label);
    setMessage(null);
    try {
      return await fn();
    } finally {
      setBusy(null);
    }
  }

  /** Leva o foco ao primeiro campo com erro (depois de renderizar). */
  function focusFirstError() {
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>("#editor-conteudo [aria-invalid=true], #editor-conteudo .border-danger [data-block-toggle]");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    });
  }

  /** Salva versão (se mudou) e endereço (se mudou). Devolve a versão atual. */
  /** Endereço já publicado vai mudar: confirma (o antigo vira 301). */
  async function confirmSlugChange(): Promise<boolean> {
    if (!slugDirty || neverPublished) return true;
    return confirmDialog(
      `O endereço vai mudar de “${savedSlug}” para “${slugify(slugValue)}”. Quem acessar o endereço antigo será redirecionado (301) para o novo. Continuar?`,
      { confirmLabel: "Mudar endereço e salvar" },
    );
  }

  async function save(opts: { slugConfirmed?: boolean } = {}): Promise<SaveResult> {
    if (!opts.slugConfirmed && !(await confirmSlugChange())) return null;
    let current: SaveResult = { revision, versionId };
    const snapshot = payload;
    const snapshotJson = payloadJson;
    if (payloadDirty) {
      const res = await saveVersionAction({ entryId: entry.id, type: entry.type, baseRevision: revision, payload: snapshot });
      if (!res.ok) {
        setIssues(Object.fromEntries((res.issues ?? []).map((i) => [i.path, i.message])));
        if (res.kind === "conflict") setConflict(true);
        const count = res.issues?.length ?? 0;
        setMessage({ tone: "error", text: res.message, list: res.issues?.slice(0, 8).map((i) => i.message) });
        toast(count ? `Não foi salvo: ${count} campo(s) para corrigir.` : res.message, "error");
        focusFirstError();
        return null;
      }
      current = { revision: res.data.revision, versionId: res.data.versionId };
      setIssues({});
      setRevision(res.data.revision);
      setVersionId(res.data.versionId);
      setSaved(snapshotJson);
    }
    if (slugDirty) {
      const nextSlug = slugify(slugValue);
      const res = await changeSlugAction(entry.id, nextSlug);
      if (!res.ok) {
        setIssues((cur) => ({ ...cur, slug: res.message }));
        toast(`Endereço não alterado: ${res.message}`, "error");
        focusFirstError();
        if (payloadDirty) router.refresh();
        return null;
      }
      setSlugValue(nextSlug);
      setSavedSlug(nextSlug);
      setIssues((cur) => {
        const next = { ...cur };
        delete next.slug;
        return next;
      });
    }
    localDraft.discard();
    router.refresh();
    return current;
  }

  async function onSave() {
    if (!dirty) {
      toast("Nada novo para salvar.", "info", 2000);
      return;
    }
    if (conflict || isArchived) return;
    await run("save", async () => {
      const res = await save();
      if (res) toast(payloadDirty ? `Salvo (revisão ${res.revision}). O site só muda quando você publicar.` : "Endereço alterado.");
    });
  }

  useSaveShortcut(() => void onSave());

  async function onPreview() {
    if (staleExternal || busy) return;
    if (!dirty) {
      window.open(`/admin/previa/${versionId}`, "_blank", "noopener");
      return;
    }
    // Mudança de endereço publicado: confirma ANTES de abrir qualquer aba.
    const needsConfirm = slugDirty && !neverPublished;
    if (needsConfirm && !(await confirmSlugChange())) return;
    // Sem diálogo no meio, abre a aba já (o clique ainda vale para o bloqueador
    // de pop-ups); depois de um diálogo, só abre quando a prévia estiver pronta.
    const win = needsConfirm ? null : window.open("about:blank", "_blank");
    await run("preview", async () => {
      const res = await save({ slugConfirmed: true });
      if (!res) {
        win?.close();
        return;
      }
      const url = `/admin/previa/${res.versionId}`;
      if (win) {
        win.opener = null;
        win.location.href = url;
        toast(`Salvo (revisão ${res.revision}) e aberto na prévia.`);
        return;
      }
      window.open(url, "_blank", "noopener");
      // Pode ter sido barrada pelo bloqueador de pop-ups: deixa um link.
      setMessage({ tone: "info", text: `Salvo (revisão ${res.revision}). Se a prévia não abriu, use o link:`, link: { href: url, label: "Abrir prévia" } });
    });
  }

  async function onPublish() {
    if (staleExternal) return;
    await run("publish", async () => {
      // Salva antes, se preciso: "Salvar e publicar" num clique.
      let current: SaveResult = { revision, versionId };
      if (dirty) {
        current = await save();
        if (!current) return;
      }
      const check = await checkPublishAction(current.versionId);
      if (!check.ok) return setMessage({ tone: "error", text: check.message });
      if (check.data.problems.length) {
        setMessage({ tone: "error", text: "Ainda não dá para publicar:", list: check.data.problems });
        toast("Ainda não dá para publicar: veja os itens indicados.", "error");
        return;
      }
      if (!(await confirmDialog(`Publicar a revisão ${current.revision}? Ela substituirá a versão no ar em até 1 minuto.`, { confirmLabel: "Publicar" }))) return;
      const res = await publishAction(entry.id, current.versionId);
      if (!res.ok) {
        if (res.kind === "conflict") router.refresh();
        return setMessage({ tone: "error", text: res.message, list: res.problems });
      }
      toast(`Revisão ${current.revision} publicada. O site atualiza em até 1 minuto.`);
      router.refresh();
    });
  }

  async function lifecycle(kind: "unpublish" | "archive" | "unarchive") {
    const confirmText = {
      unpublish: "Despublicar? O conteúdo sai do site (as versões ficam guardadas).",
      archive: "Arquivar? O conteúdo sai do site e da lista principal.",
      unarchive: "Tirar do arquivo? Ele volta como despublicado/rascunho.",
    }[kind];
    if (!(await confirmDialog(confirmText, { confirmLabel: { unpublish: "Despublicar", archive: "Arquivar", unarchive: "Tirar do arquivo" }[kind], danger: kind !== "unarchive" }))) return;
    await run(kind, async () => {
      const fn = { unpublish: unpublishAction, archive: archiveAction, unarchive: unarchiveAction }[kind];
      const res = await fn(entry.id);
      if (!res.ok) return setMessage({ tone: "error", text: res.message });
      toast({ unpublish: "Conteúdo despublicado.", archive: "Conteúdo arquivado.", unarchive: "Conteúdo fora do arquivo." }[kind]);
      router.refresh();
    });
  }

  async function onDuplicate() {
    const slug = await promptDialog("Endereço (slug) da cópia:", `${entry.slug}-copia`, "Endereço (slug)");
    if (!slug) return;
    await run("duplicate", async () => {
      const res = await duplicateAction(entry.id, slugify(slug));
      if (!res.ok) return setMessage({ tone: "error", text: res.message });
      toast("Cópia criada como rascunho.");
      router.push(`/admin/conteudo/${meta.segment}/${res.data.id}`);
    });
  }

  function restoreDraft() {
    if (!restorable) return;
    setPayload(restorable.value.payload);
    // Salva sobre a revisão em que o rascunho foi feito: se houver revisão mais
    // nova no servidor, o salvamento acusa conflito em vez de sobrescrever.
    if (restorable.baseRevision < revision) setRevision(restorable.baseRevision);
    setFormNonce((n) => n + 1);
    if (hasSlug) {
      setSlugValue(restorable.value.slug);
      setSlugAuto(false);
    }
    localDraft.dismiss();
    setPendingRestore(false);
    toast("Rascunho local restaurado. Confira e clique em Salvar.", "info");
  }

  const path = entry.type === "landing" && entry.slug === "black"
    ? "/black"
    : publicPath(entry.type, entry.slug);
  const draftPath = hasSlug ? publicPath(entry.type, slugify(slugValue) || entry.slug) : path;
  const disabled = !hydrated || busy !== null;
  const unpublishedChanges = entry.publishedRevision !== null && entry.publishedRevision !== revision;
  const canPublishNow = !isArchived && !conflict && (dirty || entry.publishedRevision !== revision || entry.lifecycleStatus !== "published");

  const titleLabel = entry.type === "faq" ? "Pergunta" : entry.type === "team_member" ? "Nome" : entry.type === "testimonial" ? "Identificação interna" : "Título";

  return (
    <div id="editor-conteudo" className="flex flex-col gap-6">
      {/* Barra fixa: estado + ações sempre à mão (Ctrl+S salva). */}
      <div className="sticky top-0 z-30 -mx-4 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-surface/80 sm:mx-0 sm:rounded-[var(--radius-card)] sm:border sm:bg-surface-raised/95 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm" role="status" aria-live="polite">
            <StatusBadge status={entry.lifecycleStatus} />
            <span className="text-muted">
              Revisão {revision}
              {entry.publishedRevision !== null ? ` · no ar: ${entry.publishedRevision}` : " · nunca publicado"}
            </span>
            {dirty ? (
              <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-700">alterações não salvas</span>
            ) : unpublishedChanges ? (
              <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-700">salvo, ainda não publicado</span>
            ) : (
              <span className="rounded-full bg-success-bg px-2 py-0.5 text-xs font-semibold text-success">tudo salvo</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={buttonSecondary} disabled={disabled || staleExternal} onClick={() => void onPreview()}
              title={dirty ? "Salva as alterações e abre a prévia em nova aba" : "Abre a prévia em nova aba"}>
              {busy === "preview" ? "Abrindo…" : "Prévia ↗"}
            </button>
            <button type="button" className={buttonSecondary} disabled={disabled || !dirty || isArchived || conflict} onClick={() => void onSave()}
              aria-keyshortcuts="Control+S" title="Salvar (Ctrl+S)">
              {busy === "save" ? "Salvando…" : "Salvar"}
            </button>
            {!isArchived ? (
              <button type="button" className={buttonPrimary} disabled={disabled || !canPublishNow || staleExternal} onClick={() => void onPublish()}>
                {busy === "publish" ? "Publicando…" : dirty ? "Salvar e publicar" : `Publicar revisão ${revision}`}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {restorable ? (
        <Alert tone="info">
          <p className="font-semibold">Encontramos um rascunho não salvo deste conteúdo, de {formatDateTime(new Date(restorable.savedAt).toISOString())}.</p>
          {restorable.baseRevision !== revision ? (
            <p className="mt-1">Ele foi feito sobre a revisão {restorable.baseRevision}; a atual é a {revision}. Confira antes de salvar.</p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={buttonPrimary} onClick={restoreDraft}>Restaurar rascunho</button>
            <button type="button" className={buttonSecondary} onClick={() => {
              localDraft.discard();
              setPendingRestore(false);
            }}>Descartar</button>
          </div>
        </Alert>
      ) : null}

      {staleExternal && !conflict ? (
        <Alert tone="info">
          <p>Há uma revisão mais nova salva no servidor (revisão {entry.latestRevision}) do que a base destas alterações (revisão {revision}).
            Publicar e Prévia ficam bloqueados; ao salvar, o sistema avisa do conflito em vez de sobrescrever.</p>
          <button type="button" className="mt-2 min-h-11 font-semibold underline" onClick={() => {
            localDraft.discard();
            window.location.reload();
          }}>
            Carregar a versão mais nova (descarta o que não foi salvo aqui)
          </button>
        </Alert>
      ) : null}

      {message ? (
        <Alert tone={message.tone}>
          <p>{message.text}</p>
          {message.list?.length ? <ul className="mt-1 list-disc pl-5">{message.list.map((t) => <li key={t}>{t}</li>)}</ul> : null}
          {message.link ? (
            <a href={message.link.href} target="_blank" rel="noopener" className="mt-1 inline-flex min-h-11 items-center font-semibold underline">{message.link.label} ↗</a>
          ) : null}
          {conflict ? (
            <button type="button" className="mt-2 min-h-11 font-semibold underline" onClick={() => {
            localDraft.discard();
            window.location.reload();
          }}>
              Recarregar a versão mais nova (descarta o que não foi salvo)
            </button>
          ) : null}
        </Alert>
      ) : null}
      {entry.schemaMismatch ? (
        <Alert tone="info">Este conteúdo foi salvo num formato de blocos antigo. Revise os blocos antes de salvar.</Alert>
      ) : null}
      {isArchived ? <Alert tone="info">Conteúdo arquivado: tire do arquivo para editar ou publicar.</Alert> : null}

      <fieldset key={formNonce} disabled={isArchived} className="flex min-w-0 flex-col gap-6">
        <section aria-labelledby="dados-gerais" className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface-raised p-5">
          <h2 id="dados-gerais" className="text-lg font-semibold text-brand-800">Dados gerais</h2>
          <TextInput label={titleLabel} value={payload.title} maxLength={200} required error={issues.title}
            onChange={(v) => onTitle(v ?? "")} />
          {entry.type !== "faq" && entry.type !== "testimonial" ? (
            <TextArea label="Resumo" value={payload.summary} maxLength={500} error={issues.summary} recommended={SEO_DESCRIPTION_RECOMMENDED}
              hint="Usado em listagens e como descrição padrão para buscadores." onChange={(v) => set("summary", v)} />
          ) : null}
          {hasSlug ? (
            <div className="flex flex-col gap-2">
              <TextInput
                label={meta.publicPrefix ? "Endereço (slug)" : "Identificador interno (slug)"}
                value={slugValue}
                maxLength={120}
                spellCheck={false}
                error={issues.slug}
                hint={
                  meta.publicPrefix
                    ? `${draftPath ?? ""}${!neverPublished ? " · Ao mudar, o endereço antigo redireciona (301) para o novo." : ""}`
                    : "Este tipo não tem página própria no site."
                }
                onChange={(v) => {
                  setSlugAuto(false);
                  setSlugValue(normalizeSlugInput(v ?? ""));
                }}
                onBlur={() => setSlugValue((s) => slugify(s) || entry.slug)}
              />
              {neverPublished && entry.type !== "landing" ? (
                <Checkbox label="Gerar o endereço automaticamente a partir do título" checked={slugAutoOn}
                  hint="Sem acentos e em minúsculas. Desmarca sozinho se você editar o endereço."
                  onChange={(on) => {
                    setSlugAuto(on);
                    if (on) setSlugValue(slugify(payload.title));
                  }} />
              ) : null}
            </div>
          ) : null}
        </section>

        <TypeFields
          type={entry.type}
          d={d}
          det={det}
          setData={setData}
          setDetail={setDetail}
          payload={payload}
          setPayload={setPayload}
          issues={issues}
          refOptions={props.refOptions}
          mediaOptions={props.mediaOptions}
          categories={[...props.categories, ...createdCategories]}
          concerns={[...props.concerns, ...createdConcerns]}
          onTaxonomyCreated={(kind, item) => (kind === "categories" ? setCreatedCategories : setCreatedConcerns)((list) => [...list, item])}
        />

        {meta.usesBlocks ? (
          <BlocksEditor
            blocks={payload.blocks}
            allowed={meta.allowedBlocks}
            onChange={(blocks: Block[]) => set("blocks", blocks)}
            refOptions={props.refOptions}
            mediaOptions={props.mediaOptions}
            issues={issues}
            independentLinks={entry.type === "landing"}
          />
        ) : null}

        {meta.publicPrefix ? (
          <SeoPanel
            seo={payload.seo}
            onChange={(seo) => set("seo", seo)}
            title={payload.title}
            summary={payload.summary}
            path={draftPath}
            coverMediaId={entry.type === "landing" ? undefined : d.mediaId}
            mediaOptions={props.mediaOptions}
            issues={issues}
          />
        ) : null}
      </fieldset>

      <section aria-labelledby="mais-acoes" className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-line bg-surface-raised p-5">
        <h2 id="mais-acoes" className="text-base font-semibold text-brand-800">Mais ações</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline underline-offset-4" href={`/admin/conteudo/${meta.segment}/${entry.id}/historico`}>Histórico de versões</Link>
          {path && entry.lifecycleStatus === "published" ? (
            <a className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline underline-offset-4" href={path} target="_blank" rel="noopener">Ver no site ↗</a>
          ) : null}
          {entry.type !== "home" ? (
            <button type="button" disabled={disabled || dirty} onClick={() => void onDuplicate()} className="min-h-11 font-semibold text-brand-800 underline underline-offset-4 disabled:opacity-50"
              title={dirty ? "Salve antes de duplicar" : undefined}>Duplicar</button>
          ) : null}
          {entry.lifecycleStatus === "published" ? (
            <button type="button" disabled={disabled || dirty} onClick={() => void lifecycle("unpublish")} className="min-h-11 font-semibold text-danger underline underline-offset-4 disabled:opacity-50">Despublicar</button>
          ) : null}
          {entry.type !== "home" && !isArchived ? (
            <button type="button" disabled={disabled || dirty} onClick={() => void lifecycle("archive")} className="min-h-11 font-semibold text-danger underline underline-offset-4 disabled:opacity-50">Arquivar</button>
          ) : null}
          {isArchived ? (
            <button type="button" disabled={disabled} onClick={() => void lifecycle("unarchive")} className="min-h-11 font-semibold text-brand-800 underline underline-offset-4">Tirar do arquivo</button>
          ) : null}
        </div>
        <p className="text-xs text-muted">
          Atalho: <kbd className="rounded border border-line px-1">Ctrl</kbd>+<kbd className="rounded border border-line px-1">S</kbd> salva.
          O que você digita fica guardado neste navegador até salvar.
        </p>
      </section>
    </div>
  );
}

function TypeFields(props: {
  type: ContentType;
  d: Record<string, string | undefined>;
  det: Record<string, unknown>;
  setData: (k: string, v: unknown) => void;
  setDetail: (k: string, v: unknown) => void;
  payload: VersionPayload;
  setPayload: React.Dispatch<React.SetStateAction<VersionPayload>>;
  issues: Record<string, string>;
  refOptions: RefOption[];
  mediaOptions: MediaOption[];
  categories: Taxonomy[];
  concerns: Taxonomy[];
  onTaxonomyCreated: (kind: TaxonomyKind, item: Taxonomy) => void;
}) {
  const { type, d, det, setData, setDetail, issues, payload, setPayload } = props;
  const setRelations = (key: "categories" | "concerns" | "treatments", ids: string[]) =>
    setPayload((p) => ({ ...p, relations: { ...p.relations, [key]: ids } }));

  const cover = (
    <MediaPicker label="Imagem de capa" value={d.mediaId} options={props.mediaOptions} onChange={(v) => setData("mediaId", v)} />
  );

  const wrap = (title: string, children: React.ReactNode) => (
    <section className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface-raised p-5">
      <h2 className="text-lg font-semibold text-brand-800">{title}</h2>
      {children}
    </section>
  );

  switch (type) {
    case "treatment":
      return wrap("Tratamento", (
        <>
          {cover}
          <TaxonomyChecks kind="categories" label="Categorias" items={props.categories} value={payload.relations.categories}
            onChange={(ids) => setRelations("categories", ids)} onCreated={(item) => props.onTaxonomyCreated("categories", item)} />
          <TaxonomyChecks kind="concerns" label="Objetivos (o que a pessoa deseja tratar)" items={props.concerns} value={payload.relations.concerns}
            onChange={(ids) => setRelations("concerns", ids)} onCreated={(item) => props.onTaxonomyCreated("concerns", item)} />
        </>
      ));
    case "promotion":
      return wrap("Promoção", (
        <>
          {cover}
          <div className="grid gap-4 sm:grid-cols-2">
            <DateTimeInput label="Início" value={det.starts_at as string | undefined} error={issues["details.starts_at"]} onChange={(v) => setDetail("starts_at", v)} />
            <DateTimeInput label="Fim" value={det.ends_at as string | undefined} error={issues["details.ends_at"]} onChange={(v) => setDetail("ends_at", v)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyInput label="Preço promocional (opcional)" cents={det.price_cents as number | undefined} error={issues["details.price_cents"]} onChange={(v) => setDetail("price_cents", v)} />
            <MoneyInput label="Preço original (opcional)" cents={det.original_price_cents as number | undefined} onChange={(v) => setDetail("original_price_cents", v)}
              hint="Só se aprovado pela clínica." />
          </div>
          <TextArea label="Condições completas" rows={5} value={det.terms as string | undefined} maxLength={4000} error={issues["details.terms"]}
            hint="Obrigatórias para publicar. Sem escassez inventada." onChange={(v) => setDetail("terms", v)} />
          <EntryMultiPicker label="Tratamentos relacionados" types={["treatment"]} options={props.refOptions} value={payload.relations.treatments}
            onChange={(ids) => setRelations("treatments", ids)} />
        </>
      ));
    case "landing":
      return wrap("Identidade visual independente", (
        <>
          <p className="text-sm text-muted">Esta página não usa cabeçalho, rodapé, WhatsApp ou configurações públicas do site. Imagens, cores e links pertencem somente a ela.</p>
          <MediaPicker label="Logo própria (opcional)" value={d.logoMediaId} options={props.mediaOptions} onChange={(v) => setData("logoMediaId", v)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <ColorField label="Fundo geral" hint="Cor de fundo da página." value={d.pageBackground} onChange={(v) => setData("pageBackground", v)} />
            <ColorField label="Texto geral" hint="Cor padrão dos textos." value={d.pageText} onChange={(v) => setData("pageText", v)} />
            <ColorField label="Cor de destaque" hint="Linhas, detalhes e destaques." value={d.pageAccent} onChange={(v) => setData("pageAccent", v)} />
            <ColorField label="Fundo dos botões" hint="Cor padrão dos botões." value={d.buttonBackground} onChange={(v) => setData("buttonBackground", v)} />
            <ColorField label="Texto dos botões" hint="Cor do texto dos botões." value={d.buttonText} onChange={(v) => setData("buttonText", v)} />
          </div>
          <div className="mt-2 border-t border-line pt-4">
            <h3 className="mb-4 font-semibold text-ink">Textos complementares da landing</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Texto pequeno do topo" value={d.heroEyebrow} maxLength={120} placeholder="Experiências que começam antes" onChange={(v) => setData("heroEyebrow", v)} />
              <TextInput label="Título pequeno dos benefícios" value={d.benefitsLabel} maxLength={100} placeholder="Benefícios da lista" onChange={(v) => setData("benefitsLabel", v)} />
              <TextInput label="Informação 1 abaixo do botão" value={d.trustItem1} maxLength={100} placeholder="Entrada gratuita" onChange={(v) => setData("trustItem1", v)} />
              <TextInput label="Informação 2 abaixo do botão" value={d.trustItem2} maxLength={100} placeholder="Canal oficial" onChange={(v) => setData("trustItem2", v)} />
              <TextInput label="Informação 3 abaixo do botão" value={d.trustItem3} maxLength={100} placeholder="Saia quando quiser" onChange={(v) => setData("trustItem3", v)} />
              <TextInput label="Frase acima de “Veja a evolução”" value={d.storyEyebrow} maxLength={120} placeholder="Uma experiência em outro nível" onChange={(v) => setData("storyEyebrow", v)} />
              <TextInput label="Título pequeno dos passos" value={d.stepsLabel} maxLength={100} placeholder="Como funciona" onChange={(v) => setData("stepsLabel", v)} />
              <TextInput label="Título pequeno do FAQ" value={d.faqLabel} maxLength={100} placeholder="Perguntas frequentes" onChange={(v) => setData("faqLabel", v)} />
              <TextInput label="Texto pequeno da chamada final" value={d.footerEyebrow} maxLength={100} placeholder="Seu próximo passo" onChange={(v) => setData("footerEyebrow", v)} />
              <TextInput label="Observação no final da página" value={d.footerNote} maxLength={200} placeholder="Innovip Clínica de Estética · Atendimento individual e responsável." onChange={(v) => setData("footerNote", v)} />
            </div>
          </div>
        </>
      ));
    case "faq":
      return wrap("Resposta", (
        <TextArea label="Resposta" rows={6} value={d.answer} maxLength={3000} error={issues["data.answer"]} onChange={(v) => setData("answer", v)} />
      ));
    case "team_member":
      return wrap("Profissional", (
        <>
          <TextInput label="Função" value={d.role} maxLength={120} onChange={(v) => setData("role", v)} />
          <TextInput label="Registro profissional (se aplicável)" value={d.registration} maxLength={60}
            hint="Informe exatamente como no conselho. Não invente credenciais." onChange={(v) => setData("registration", v)} />
          <TextArea label="Apresentação" value={d.bio} maxLength={1500} rows={4} onChange={(v) => setData("bio", v)} />
          <MediaPicker label="Foto" value={d.mediaId} options={props.mediaOptions} onChange={(v) => setData("mediaId", v)} />
        </>
      ));
    case "testimonial":
      return wrap("Depoimento", (
        <>
          <TextArea label="Depoimento" value={d.quote} maxLength={1500} rows={4} onChange={(v) => setData("quote", v)} />
          <TextInput label="Como identificar a pessoa no site" value={d.author_display} maxLength={80} hint="Ex.: M. S., 34 anos — conforme autorizado." onChange={(v) => setData("author_display", v)} />
          <TextArea label="Registro da autorização (obrigatório para publicar)" value={d.authorization_note} maxLength={500}
            hint="Ex.: termo assinado em 10/10/2026, arquivado em Mídia > evidências. Não publique depoimentos fictícios."
            onChange={(v) => setData("authorization_note", v)} />
          <MediaPicker label="Foto (somente com autorização de imagem)" value={d.mediaId} options={props.mediaOptions} onChange={(v) => setData("mediaId", v)} />
        </>
      ));
    case "technology":
    case "blog_post":
      return wrap(type === "technology" ? "Tecnologia" : "Post", cover);
    default:
      return null;
  }
}

function TaxonomyChecks(props: {
  kind: TaxonomyKind;
  label: string;
  items: Taxonomy[];
  value: string[];
  onChange: (ids: string[]) => void;
  onCreated: (item: Taxonomy) => void;
}) {
  const [creating, setCreating] = useState(false);
  const noun = props.kind === "categories" ? "categoria" : "objetivo";
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-semibold">{props.label}</legend>
      {props.items.length === 0 ? (
        <p className="text-sm text-muted">Nenhum(a) {noun} cadastrado(a) ainda.</p>
      ) : (
        <div className="grid gap-1 sm:grid-cols-2">
          {props.items.map((t) => (
            <label key={t.id} className="flex min-h-11 items-center gap-3 rounded px-2 hover:bg-brand-50">
              <input type="checkbox" className="size-5 accent-brand-700" checked={props.value.includes(t.id)}
                onChange={(e) => props.onChange(e.target.checked ? [...props.value, t.id] : props.value.filter((v) => v !== t.id))} />
              <span className="text-sm">
                {t.name}
                {t.status === "archived" ? (
                  <span className="ml-1 text-xs text-gold-700">(arquivada — desmarque para publicar)</span>
                ) : t.status !== "published" ? (
                  <span className="ml-1 text-xs text-gold-700">(não publicada)</span>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setCreating(true)}
          className="min-h-11 rounded-[var(--radius-control)] border border-dashed border-brand-700 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50">
          + {props.kind === "categories" ? "Nova categoria" : "Novo objetivo"}
        </button>
        <Link className="text-sm text-muted underline underline-offset-4" href="/admin/taxonomias" target="_blank" rel="noopener">Gerenciar todas ↗</Link>
      </div>
      <QuickTaxonomyDialog
        open={creating}
        onClose={() => setCreating(false)}
        kind={props.kind}
        onCreated={(item) => {
          props.onCreated(item);
          props.onChange([...props.value, item.id]);
        }}
      />
    </fieldset>
  );
}
