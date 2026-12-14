export type PostStatus = "draft" | "submitted" | "published" | "rejected";

export type EditorialPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  tags: string[];
  status: PostStatus;
  review_note: string | null;
  author_name: string | null;
  submitted_at: string | null;
  updated_at: string;
};

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  draft: "Bozza",
  submitted: "In attesa di approvazione",
  published: "Pubblicato",
  rejected: "Da rivedere",
};
