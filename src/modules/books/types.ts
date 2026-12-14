export type Book = {
  id: string;
  isbn13: string | null;
  title: string;
  subtitle: string | null;
  authors: string[];
  publisher: string | null;
  published_date: string | null;
  page_count: number | null;
  categories: string[];
  cover_url: string | null;
  cover_thumb_url: string | null;
  description: string | null;
};

export type BookInput = Omit<Book, "id"> & {
  isbn10: string | null;
  language: string | null;
  height_cm: number | null;
  source: "google_books" | "open_library" | "manual";
};
