export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_url: string | null;
  author_name: string | null;
  tags: string[];
  published_at: string;
};
