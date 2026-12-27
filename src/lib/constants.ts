export const ROLE_INFO: Record<string, { label: string; blurb: string; emoji: string }> = {
  author: { label: "Author", blurb: "Publish books, earn, and grow your readers.", emoji: "✍️" },
  reader: { label: "Reader", blurb: "Discover books, build shelves and join clubs.", emoji: "📖" },
  editor: { label: "Editor", blurb: "Offer manuscript editing and developmental work.", emoji: "🪶" },
  reviewer: { label: "Reviewer", blurb: "Review books and guide readers with taste.", emoji: "🌿" },
  publisher: { label: "Publisher", blurb: "Find manuscripts and build an imprint.", emoji: "🏛️" },
  designer: { label: "Designer", blurb: "Sell covers, layouts and visual campaigns.", emoji: "🎨" },
  promoter: { label: "Promoter", blurb: "Run launches and reader marketing.", emoji: "📣" },
};

export const GENRES = [
  "Fiction",
  "Literary Fiction",
  "Romance",
  "Thriller",
  "Mystery",
  "Fantasy",
  "Science Fiction",
  "Historical",
  "Poetry",
  "Non-fiction",
  "Memoir",
  "Business",
  "Self-help",
  "Children",
  "Young Adult",
  "Christian",
  "Academic",
] as const;

export const SERVICE_CATEGORIES = [
  "Editing",
  "Cover Design",
  "Proofreading",
  "Formatting",
  "Ghostwriting",
  "Marketing",
  "Beta Reading",
  "Illustration",
  "Printing",
  "Book Tour",
] as const;

export const CURRENCIES = ["NGN"] as const;
