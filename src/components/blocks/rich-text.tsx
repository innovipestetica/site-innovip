import Link from "next/link";
import type { InlineNode, RichText as RichTextDoc } from "@/lib/cms/rich-text";

/**
 * Renderiza texto rico estruturado. Todo texto passa pelo escape do React.
 * Hierarquia: o h2 do texto fica abaixo do título do bloco (.title-section,
 * até 36 px) e o h3 abaixo do h2; parágrafos com medida e entrelinha de leitura.
 */
const linkCls =
  "font-semibold text-brand-800 underline decoration-gold-500 decoration-2 underline-offset-4 transition-colors hover:decoration-brand-700";

function Inline({ nodes }: { nodes: InlineNode[] }) {
  return (
    <>
      {nodes.map((n, i) => {
        if (n.t === "link") {
          const internal = n.href.startsWith("/");
          const external = n.href.startsWith("https://");
          return internal ? (
            <Link key={i} href={n.href} className={linkCls}>{n.text}</Link>
          ) : (
            <a key={i} href={n.href} rel="noopener noreferrer" target={external ? "_blank" : undefined} className={linkCls}>
              {n.text}
              {external ? <span className="sr-only"> (abre em nova aba)</span> : null}
            </a>
          );
        }
        let el: React.ReactNode = n.text;
        if (n.italic) el = <em>{el}</em>;
        if (n.bold) el = <strong className="font-semibold text-ink">{el}</strong>;
        return <span key={i}>{el}</span>;
      })}
    </>
  );
}

export function RichText({ doc }: { doc: RichTextDoc }) {
  return (
    <div className="text-[1.0625rem] leading-[1.75] text-ink [&>*+*]:mt-5">
      {doc.map((node, i) => {
        switch (node.t) {
          case "p":
            return <p key={i}><Inline nodes={node.children} /></p>;
          case "h":
            return node.level === 2 ? (
              <h2 key={i} className="mt-10! text-[clamp(1.3125rem,1.15rem+0.7vw,1.625rem)] leading-tight font-bold tracking-[-0.01em] text-brand-800 first:mt-0!">
                <Inline nodes={node.children} />
              </h2>
            ) : (
              <h3 key={i} className="mt-8! text-lg leading-snug font-semibold text-brand-800 first:mt-0! sm:text-xl">
                <Inline nodes={node.children} />
              </h3>
            );
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6 marker:text-gold-500">
                {node.items.map((it, j) => <li key={j} className="pl-1"><Inline nodes={it} /></li>)}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-gold-700">
                {node.items.map((it, j) => <li key={j} className="pl-1"><Inline nodes={it} /></li>)}
              </ol>
            );
        }
      })}
    </div>
  );
}
