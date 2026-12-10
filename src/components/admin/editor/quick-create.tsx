"use client";

import { useState } from "react";
import { Modal } from "@/components/admin/modal";
import { toast } from "@/components/admin/toast";
import { Alert, buttonPrimary, buttonSecondary } from "@/components/ui/form";
import { normalizeSlugInput } from "@/lib/admin/autofill";
import { CONTENT_TYPES, slugify, type ContentType } from "@/lib/cms/content-types";
import { saveTaxonomyAction } from "@/app/admin/(painel)/taxonomias/actions";
import { createEntryAction } from "@/app/admin/(painel)/conteudo/actions";
import { Checkbox, Select, TextInput, type RefOption } from "./fields";

export type TaxonomyKind = "categories" | "concerns";
export type CreatedTaxonomy = { id: string; name: string; status: string };

const KIND_LABEL: Record<TaxonomyKind, { article: string; created: (name: string) => string }> = {
  categories: { article: "Nova categoria", created: (n) => `Categoria “${n}” criada e marcada.` },
  concerns: { article: "Novo objetivo", created: (n) => `Objetivo “${n}” criado e marcado.` },
};

/**
 * Criar categoria/objetivo sem sair do editor (mesma Server Action da página
 * Categorias e objetivos). Já volta marcada no conteúdo.
 */
export function QuickTaxonomyDialog(props: {
  open: boolean;
  onClose: () => void;
  kind: TaxonomyKind;
  initialName?: string;
  onCreated: (item: CreatedTaxonomy) => void;
}) {
  return (
    <Modal open={props.open} onClose={props.onClose} title={KIND_LABEL[props.kind].article} size="sm"
      description="Fica salva em Categorias e objetivos e já entra marcada aqui.">
      <TaxonomyForm {...props} />
    </Modal>
  );
}

function TaxonomyForm(props: Parameters<typeof QuickTaxonomyDialog>[0]) {
  const [name, setName] = useState(props.initialName ?? "");
  const [slug, setSlug] = useState(slugify(props.initialName ?? ""));
  const [slugTouched, setSlugTouched] = useState(false);
  const [area, setArea] = useState<"facial" | "corporal" | undefined>();
  const [publish, setPublish] = useState(true);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    setError(null);
    const res = await saveTaxonomyAction({
      kind: props.kind,
      name,
      slug: slugify(slug),
      area: props.kind === "concerns" ? area : undefined,
      sort_order: 0,
      status: publish ? "published" : "draft",
    });
    setPending(false);
    if (!res.ok) {
      setError(res.message);
      setIssues(Object.fromEntries((res.issues ?? []).map((i) => [i.path, i.message])));
      return;
    }
    props.onCreated({ id: res.data.id, name: name.trim(), status: publish ? "published" : "draft" });
    toast(KIND_LABEL[props.kind].created(name.trim()));
    props.onClose();
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {error ? <Alert tone="error">{error}</Alert> : null}
      <TextInput label="Nome" value={name} maxLength={80} required error={issues.name}
        onChange={(v) => {
          setName(v ?? "");
          if (!slugTouched) setSlug(slugify(v ?? ""));
        }} />
      <TextInput label="Endereço (slug)" value={slug} maxLength={80} error={issues.slug} spellCheck={false}
        hint="Gerado a partir do nome. Letras minúsculas, números e hífens."
        onChange={(v) => {
          setSlugTouched(true);
          setSlug(normalizeSlugInput(v ?? ""));
        }} />
      {props.kind === "concerns" ? (
        <Select label="Área" value={area} emptyLabel="Ambas" options={[{ value: "facial", label: "Facial" }, { value: "corporal", label: "Corporal" }]}
          onChange={setArea} />
      ) : null}
      <Checkbox label="Publicar agora" checked={publish} onChange={setPublish}
        hint="Publicada, ela pode aparecer nas listas do site. Desmarque para criar como rascunho (o conteúdo só poderá ser publicado depois que ela for publicada)." />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={buttonSecondary} onClick={props.onClose}>Cancelar</button>
        <button type="submit" className={buttonPrimary} disabled={pending || !name.trim()}>{pending ? "Criando…" : "Criar e marcar"}</button>
      </div>
    </form>
  );
}

/**
 * Criar um item referenciado (ex.: tratamento de uma promoção) como RASCUNHO,
 * sem sair do editor. Ele já entra selecionado; para aparecer no site precisa
 * ser completado e publicado (link abre em nova aba, sem perder esta edição).
 */
export function QuickEntryDialog(props: {
  open: boolean;
  onClose: () => void;
  type: ContentType;
  initialTitle?: string;
  onCreated: (option: RefOption) => void;
}) {
  return (
    <Modal open={props.open} onClose={props.onClose} title={`Novo: ${CONTENT_TYPES[props.type].label.toLowerCase()}`} size="sm"
      description="Criado como rascunho e já selecionado aqui. Complete e publique depois (abre em nova aba).">
      <EntryForm {...props} />
    </Modal>
  );
}

function EntryForm(props: Parameters<typeof QuickEntryDialog>[0]) {
  const [title, setTitle] = useState(props.initialTitle ?? "");
  const [slug, setSlug] = useState(slugify(props.initialTitle ?? ""));
  const [slugTouched, setSlugTouched] = useState(false);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const meta = CONTENT_TYPES[props.type];

  async function save() {
    setPending(true);
    setError(null);
    const finalSlug = slugify(slug);
    const res = await createEntryAction({ type: props.type, title, slug: finalSlug });
    setPending(false);
    if (!res.ok) {
      setError(res.message);
      setIssues(Object.fromEntries((res.issues ?? []).map((i) => [i.path, i.message])));
      return;
    }
    props.onCreated({ id: res.data.id, type: props.type, title: title.trim(), slug: finalSlug, lifecycle_status: "draft" });
    toast(`“${title.trim()}” criado como rascunho e selecionado.`);
    props.onClose();
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {error ? <Alert tone="error">{error}</Alert> : null}
      <TextInput label="Título" value={title} maxLength={200} required error={issues.title}
        onChange={(v) => {
          setTitle(v ?? "");
          if (!slugTouched) setSlug(slugify(v ?? ""));
        }} />
      <TextInput label="Endereço (slug)" value={slug} maxLength={120} error={issues.slug} spellCheck={false}
        hint={meta.publicPrefix ? `Ficará em ${meta.publicPrefix}${slug || "…"}` : "Identificador interno."}
        onChange={(v) => {
          setSlugTouched(true);
          setSlug(normalizeSlugInput(v ?? ""));
        }} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={buttonSecondary} onClick={props.onClose}>Cancelar</button>
        <button type="submit" className={buttonPrimary} disabled={pending || !title.trim()}>{pending ? "Criando…" : "Criar rascunho"}</button>
      </div>
    </form>
  );
}
