/** Rules a book must meet before it can be published. Used by the form and enforced by the server. */
export type PublishCandidate = {
  title?: string | null;
  description?: string | null;
  cover_file_id?: string | null;
  manuscript_file_id?: string | null;
  samples?: unknown;
};

export const MIN_DESCRIPTION = 80;

export function sampleList(samples: unknown): { title: string; content: string }[] {
  let list: unknown = samples;
  if (typeof samples === "string") {
    try {
      list = JSON.parse(samples);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((s) => ({
      title: typeof s?.title === "string" ? s.title : "",
      content: typeof s?.content === "string" ? s.content : "",
    }))
    .filter((s) => s.content.trim().length > 0);
}

/** Reading chapters for the in-app reader. Up to 80 chapters, 60k characters each. */
export function chapterList(chapters: unknown): { title: string; content: string }[] {
  let list: unknown = chapters;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((s, i) => ({
      title: typeof s?.title === "string" && s.title.trim() ? s.title.slice(0, 120) : `Chapter ${i + 1}`,
      content: typeof s?.content === "string" ? s.content.slice(0, 60000) : "",
    }))
    .filter((s) => s.content.trim().length > 0)
    .slice(0, 80);
}

export function publishProblems(book: PublishCandidate): string[] {
  const problems: string[] = [];
  if (!book.title || !String(book.title).trim()) problems.push("Add a title.");
  if (!book.cover_file_id) problems.push("Upload a cover image.");
  const description = (book.description ?? "").trim();
  if (description.length < MIN_DESCRIPTION) {
    problems.push(`Write a description of at least ${MIN_DESCRIPTION} characters so readers know what the book is about.`);
  }
  if (!book.manuscript_file_id) problems.push("Upload the full manuscript.");
  if (sampleList(book.samples).length === 0) problems.push("Add at least one sample chapter with text in it.");
  return problems;
}
