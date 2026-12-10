import { Fragment } from "react";
import { type Block, type Inline, parseMarkdown } from "@/lib/markdown";

type MarkdownProps = { text: string };

/** Renders a note's Markdown subset as React elements (JSX text only, never HTML). */
export function Markdown({ text }: MarkdownProps) {
  return (
    <div className="flex flex-col gap-2 break-words text-sm">
      {parseMarkdown(text).map((block, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: derived from the text, never reordered
        <BlockView key={i} block={block} />
      ))}
    </div>
  );
}

const HEADING_SIZE = { 1: "text-lg", 2: "text-base", 3: "text-sm" } as const;

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "heading":
      return (
        <p className={`font-semibold ${HEADING_SIZE[block.level]}`}>
          <Inlines nodes={block.children} />
        </p>
      );
    case "paragraph":
      return (
        <p>
          <Lines rows={block.lines} />
        </p>
      );
    case "quote":
      return (
        <blockquote className="border-s-2 ps-3 text-muted-foreground">
          <Lines rows={block.lines} />
        </blockquote>
      );
    case "code":
      return (
        <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
          {block.text}
        </pre>
      );
    case "list": {
      const items = block.items.map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: derived from the text, never reordered
        <li key={i}>
          <Inlines nodes={item} />
        </li>
      ));
      return block.ordered ? (
        <ol className="list-decimal ps-5">{items}</ol>
      ) : (
        <ul className="list-disc ps-5">{items}</ul>
      );
    }
  }
}

function Lines({ rows }: { rows: Inline[][] }) {
  return rows.map((row, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: derived from the text, never reordered
    <Fragment key={i}>
      {i > 0 ? <br /> : null}
      <Inlines nodes={row} />
    </Fragment>
  ));
}

function Inlines({ nodes }: { nodes: Inline[] }) {
  return nodes.map((node, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: derived from the text, never reordered
    <InlineView key={i} node={node} />
  ));
}

function InlineView({ node }: { node: Inline }) {
  switch (node.kind) {
    case "text":
      return node.text;
    case "code":
      return <code className="rounded bg-muted px-1 font-mono text-xs">{node.text}</code>;
    case "strong":
      return (
        <strong>
          <Inlines nodes={node.children} />
        </strong>
      );
    case "em":
      return (
        <em>
          <Inlines nodes={node.children} />
        </em>
      );
  }
}
