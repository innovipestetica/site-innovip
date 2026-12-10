"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { alertDialog, confirmDialog, promptDialog } from "@/components/admin/dialog";
import { toast } from "@/components/admin/toast";
import { slugify, type LifecycleStatus } from "@/lib/cms/content-types";
import {
  checkPublishAction,
  duplicateAction,
  publishAction,
  unpublishAction,
} from "@/app/admin/(painel)/conteudo/actions";

const action =
  "inline-flex min-h-11 items-center rounded-[var(--radius-control)] px-2.5 text-sm font-semibold hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Ações rápidas na lista (sem abrir o item): publicar a última revisão
 * salva, despublicar, duplicar e ver no site. Mesmas Server Actions e
 * checagens do editor.
 */
export function RowActions(props: {
  id: string;
  title: string;
  slug: string | null;
  segment: string;
  status: LifecycleStatus;
  latestVersionId: string | null;
  latestRevision: number | null;
  publishedRevision: number | null;
  publicPath: string | null;
  canDuplicate: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const needsPublish =
    props.status !== "archived" && !!props.latestVersionId && (props.status !== "published" || props.publishedRevision !== props.latestRevision);

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  }

  const publish = () =>
    run("publish", async () => {
      const check = await checkPublishAction(props.latestVersionId!);
      if (!check.ok) return void toast(check.message, "error");
      if (check.data.problems.length) {
        await alertDialog(`Ainda não dá para publicar “${props.title}”:\n\n• ${check.data.problems.join("\n• ")}\n\nAbra o item para corrigir.`);
        return;
      }
      if (!(await confirmDialog(`Publicar “${props.title}” (revisão ${props.latestRevision})? O site atualiza em até 1 minuto.`, { confirmLabel: "Publicar" }))) return;
      const res = await publishAction(props.id, props.latestVersionId!);
      if (!res.ok) {
        toast(res.message, "error");
        // Lista desatualizada: recarrega para mostrar a revisão atual.
        if (res.kind === "conflict") router.refresh();
        return;
      }
      toast(`“${props.title}” publicado.`);
      router.refresh();
    });

  const unpublish = () =>
    run("unpublish", async () => {
      if (!(await confirmDialog(`Despublicar “${props.title}”? Sai do site; as versões ficam guardadas.`, { confirmLabel: "Despublicar", danger: true }))) return;
      const res = await unpublishAction(props.id);
      if (!res.ok) return void toast(res.message, "error");
      toast(`“${props.title}” despublicado.`);
      router.refresh();
    });

  const duplicate = () =>
    run("duplicate", async () => {
      const slug = await promptDialog(`Endereço (slug) da cópia de “${props.title}”:`, `${props.slug ?? "copia"}-copia`, "Endereço (slug)");
      if (!slug) return;
      const res = await duplicateAction(props.id, slugify(slug));
      if (!res.ok) return void toast(res.message, "error");
      toast("Cópia criada como rascunho.");
      router.refresh();
    });

  return (
    <span className="flex flex-wrap items-center gap-0.5">
      {needsPublish ? (
        <button type="button" className={`${action} text-brand-800`} disabled={busy !== null} onClick={() => void publish()}>
          {busy === "publish" ? "Publicando…" : props.status === "published" ? "Publicar alterações" : "Publicar"}
          <span className="sr-only"> {props.title}</span>
        </button>
      ) : null}
      {props.status === "published" ? (
        <button type="button" className={`${action} text-danger hover:bg-danger-bg`} disabled={busy !== null} onClick={() => void unpublish()}>
          {busy === "unpublish" ? "Despublicando…" : "Despublicar"}
          <span className="sr-only"> {props.title}</span>
        </button>
      ) : null}
      {props.canDuplicate ? (
        <button type="button" className={`${action} text-brand-800`} disabled={busy !== null} onClick={() => void duplicate()}>
          {busy === "duplicate" ? "Duplicando…" : "Duplicar"}
          <span className="sr-only"> {props.title}</span>
        </button>
      ) : null}
      {props.publicPath && props.status === "published" ? (
        <a href={props.publicPath} target="_blank" rel="noopener" className={`${action} text-brand-800`}>
          Ver no site ↗<span className="sr-only"> {props.title} (nova aba)</span>
        </a>
      ) : null}
    </span>
  );
}
