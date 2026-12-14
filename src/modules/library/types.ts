import type { Book } from "@/modules/books/types";

export type ReadingStatus = "to_read" | "reading" | "read" | "abandoned";

export type LibraryItem = {
  id: string;
  status: ReadingStatus;
  position: number;
  rating: number | null;
  shelf_id: string | null;
  book: Pick<Book, "id" | "title" | "authors" | "cover_url" | "cover_thumb_url" | "page_count" | "categories">;
};

export type Shelf = { id: string; name: string; position: number };

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  reading: "Sto leggendo",
  to_read: "Da leggere",
  read: "Letti",
  abandoned: "Abbandonati",
};
