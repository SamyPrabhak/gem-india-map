import { firstIssue } from "./issue-1";

export type CoverLine = { kicker: string; text: string };

export type Page = {
  type:
    | "cover"
    | "ad"
    | "toc"
    | "letter"
    | "news"
    | "trends"
    | "feature-opener"
    | "body"
    | "photo"
    | "interview-opener"
    | "qa"
    | "listings"
    | "column";
  section?: string;
  title?: string;
  kicker?: string;
  dek?: string;
  byline?: string;
  intro?: string;
  image?: string;
  portrait?: string;
  half?: "left" | "right";
  caption?: string;
  credit?: string;
  brand?: string;
  tagline?: string;
  smallprint?: string;
  paragraphs?: string[];
  dropCap?: boolean;
  pullQuote?: string;
  end?: boolean;
  signature?: string;
  name?: string;
  role?: string;
  coverLines?: CoverLine[];
  entries?: { page: number; section: string; title: string; dek: string }[];
  items?: { headline?: string; title?: string; body: string; image?: string; category?: string; meta?: string }[];
  qa?: { q: string; a: string }[];
};

export type Issue = {
  id: string;
  masthead: string;
  issueNumber: string;
  date: string;
  price?: string;
  pages: Page[];
};

export const issues: Record<string, Issue> = {
  "1": firstIssue,
};

export function getIssue(id: string): Issue | undefined {
  return issues[id];
}
