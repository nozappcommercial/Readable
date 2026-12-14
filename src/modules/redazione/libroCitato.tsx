"use client";

import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { IconaLibroAperto } from "@/ui/icone";

/** Titoli dei libri citati, per mostrarli nel nodo (il testo salvato contiene solo l'ISBN). */
export const titoliCitati = new Map<string, string>();

function Vista({ node, deleteNode, editor }: ReactNodeViewProps) {
  const isbn = String(node.attrs.isbn);
  const titolo = titoliCitati.get(isbn);
  return (
    <NodeViewWrapper data-cited-book={isbn} contentEditable={false} className="my-4 flex items-center gap-3 rounded-m border border-linea bg-carta-bassa p-3 font-sans text-piccolo">
      <IconaLibroAperto size={20} className="text-ambra" />
      <span className="flex-1">
        <span className="block font-semibold">{titolo ?? "Libro citato"}</span>
        <span className="block text-didascalia text-inchiostro-3 tabular">ISBN {isbn}</span>
      </span>
      {editor.isEditable && (
        <button type="button" onClick={deleteNode} className="min-h-11 px-2 font-semibold text-errore hover:underline">
          Togli
        </button>
      )}
    </NodeViewWrapper>
  );
}

/** Nodo «citedBook»: <div data-cited-book="ISBN"></div>, reso nel blog come card del libro. */
export const LibroCitato = Node.create({
  name: "citedBook",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { isbn: { default: null, parseHTML: (el) => el.getAttribute("data-cited-book"), renderHTML: (a) => ({ "data-cited-book": a.isbn }) } };
  },
  parseHTML() {
    return [{ tag: "div[data-cited-book]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes)];
  },
  addNodeView() {
    return ReactNodeViewRenderer(Vista);
  },
});
