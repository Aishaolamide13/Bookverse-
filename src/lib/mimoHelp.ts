import type { MimoRoleGroup } from "@/components/mimo/MimoContext";

export type QuickAction = { label: string; href?: string; prompt?: string };

/* ── Quick-action shortcuts. Every href is a real BookVerse route. ───────── */

export function quickActions(role: MimoRoleGroup, signedIn: boolean): QuickAction[] {
  const base: Record<MimoRoleGroup, QuickAction[]> = {
    reader: [
      { label: "Explore the bookstore", href: "/discover" },
      { label: "Find my next read", prompt: "Help me find my next book to read. Ask me about the mood and genre I want." },
      { label: "Open my library", href: signedIn ? "/dashboard/library" : "/login?next=/dashboard/library" },
      { label: "How do book previews work?", prompt: "How do free samples and previews work on BookVerse?" },
      { label: "Finding reviews", prompt: "Where can I find and write book reviews on BookVerse?" },
      { label: "Change colours and fonts", href: signedIn ? "/dashboard/settings" : "/login?next=/dashboard/settings" },
    ],
    author: [
      { label: "Help me publish a book", prompt: "Help me publish a book on BookVerse. Walk me through what I need." },
      { label: "How do I upload my manuscript?", prompt: "How do I upload my manuscript and cover?" },
      { label: "Find an editor", href: "/services" },
      { label: "Show my earnings", href: signedIn ? "/dashboard/wallet" : "/login?next=/dashboard/wallet" },
      { label: "Explain my dashboard", prompt: "Explain my author dashboard and what each section does." },
      { label: "Help me market my book", href: signedIn ? "/dashboard/studio/planner" : "/login?next=/dashboard/studio/planner" },
    ],
    provider: [
      { label: "Help me create a service listing", href: signedIn ? "/dashboard/marketplace" : "/login?next=/dashboard/marketplace" },
      { label: "Explore the marketplace", href: "/services" },
      { label: "Show my earnings", href: signedIn ? "/dashboard/wallet" : "/login?next=/dashboard/wallet" },
      { label: "Manage my orders", prompt: "How do I manage my service orders and proposals in the marketplace desk?" },
      { label: "Responding to proposals", prompt: "How should I respond to a client proposal?" },
      { label: "Open messages", href: signedIn ? "/dashboard/messages" : "/login?next=/dashboard/messages" },
    ],
    publisher: [
      { label: "Review submissions", prompt: "How do I manage submissions and review manuscripts on BookVerse?" },
      { label: "Manage authors", prompt: "How do I manage authors and their books in the publishing workflow?" },
      { label: "Explore the bookstore", href: "/discover" },
      { label: "Find an editor", href: "/services" },
      { label: "Open messages", href: signedIn ? "/dashboard/messages" : "/login?next=/dashboard/messages" },
      { label: "Publishing workflow", href: "/welcome" },
    ],
  };
  return base[role] ?? base.reader;
}

export function groupForRole(roles: string[], primaryRole: string): MimoRoleGroup {
  const set = new Set([...(roles || []), primaryRole].filter(Boolean));
  if (set.has("author")) return "author";
  if (set.has("publisher")) return "publisher";
  if (set.has("editor") || set.has("designer") || set.has("promoter") || set.has("reviewer")) return "provider";
  return "reader";
}

/* ── Predefined help. Used when the AI provider is off or a request fails. ─ */

type Help = { text: string; href?: string; label?: string };

const AUTHOR_TOPICS: [RegExp, Help][] = [
  [
    /publish|go live|release/i,
    {
      text:
        "To publish a book:\n1. Open My books, then Start a new book.\n2. Add the title, description (at least 160 characters), genre and price.\n3. Upload a cover image and the manuscript file (PDF, DOCX, EPUB, TXT or RTF).\n4. Paste at least one sample chapter under Sample chapters.\n5. Save the draft, then use Publish on My books. Your book goes live once every rule is met.\n\nYou can also paste full chapters under Read inside BookVerse so readers can read it page by page on any device.",
      href: "/dashboard/books/new",
      label: "Start a book",
    },
  ],
  [
    /upload|manuscript|cover|file/i,
    {
      text:
        "Upload steps:\n1. Go to My books and open your book (or start a new one).\n2. Under Cover & manuscript, choose Upload cover and Upload manuscript.\n3. The cover accepts JPG, PNG, WebP or GIF up to 5 MB.\n4. Manuscripts accept PDF, DOCX, DOC, EPUB, RTF or TXT up to 25 MB.\n5. Save. If an upload fails, check the file type and size, then try again.",
      href: "/dashboard/books",
      label: "Open My books",
    },
  ],
  [
    /price|pricing|how much|charge/i,
    {
      text:
        "Set the price in the Price section of the book form. Pick Paid book and enter at least ₦100, or choose Free book. Authors receive 85% of each sale and BookVerse keeps 15%. The price is shown in Naira.",
      href: "/dashboard/books",
      label: "Open My books",
    },
  ],
  [
    /description|blurb|synopsis|about the book/i,
    {
      text:
        "Write the description the way you would tell a friend what the book is about: who the main character is, what they want, what stands in the way, and why a reader should care. Keep it at least 160 characters. I can also help you draft a blurb: paste your premise here.",
    },
  ],
  [
    /dashboard|analytics|stats|overview/i,
    {
      text:
        "Your dashboard shows:\n• At your desk: your books, their status and sales.\n• Continue reading: books you are reading and your saved place.\n• Notes: real notifications about sales, orders and proposals.\n• Marketplace: proposals and service orders.\n• Quick links: earnings, campaigns, clubs and settings.\nIf you have no books yet, start with one book and one sample chapter.",
      href: "/dashboard",
      label: "Open dashboard",
    },
  ],
  [
    /market|promo|launch|advert|campaign|sell more/i,
    {
      text:
        "To market your book:\n1. Make a launch poster in the Creative Studio.\n2. Build a 14-day plan in the Marketing planner.\n3. Share your book page link with its free sample so readers can try before they buy.\n4. Ask readers to leave reviews after they finish.",
      href: "/dashboard/studio/planner",
      label: "Open planner",
    },
  ],
  [
    /earning|wallet|money|payout|withdraw|sale/i,
    {
      text:
        "Earnings shows your available balance, pending funds, lifetime earnings and every ledger entry. In this beta, wallet balances are test funds and withdrawals are off. Each paid sale records the full price, your 85% share and the platform fee.",
      href: "/dashboard/wallet",
      label: "Open Earnings",
    },
  ],
  [
    /editor|designer|cover design|hire|professional|proofread/i,
    {
      text:
        "Browse Book services to find editors, cover designers, proofreaders and promoters. Open a listing, read what they deliver and their delivery time, then send a proposal with your budget and brief. You can message them first from the listing.",
      href: "/services",
      label: "Browse services",
    },
  ],
  [
    /chapter|read inside|in-app/i,
    {
      text:
        "Under Read inside BookVerse in the book form, paste your full book chapter by chapter. Readers with access then read it page by page inside BookVerse with light, sepia and dark reading themes. Turn on Let readers download my manuscript file only if you want readers to have the file.",
      href: "/dashboard/books",
      label: "Open My books",
    },
  ],
  [
    /publish.*book|book.*publish|my book/i,
    {
      text:
        "To publish a book, open My books and choose Start a new book. You need a cover, a description, the manuscript and one sample chapter. Save the draft, then press Publish.",
      href: "/dashboard/books/new",
      label: "Start a book",
    },
  ],
];

const PROVIDER_TOPICS: [RegExp, Help][] = [
  [
    /listing|offer a service|create a service|gig/i,
    {
      text:
        "To create a service listing:\n1. Open your marketplace desk.\n2. Choose Offer a service.\n3. Add a clear title, category, price, delivery days and what the client receives.\n4. Publish the listing. You can pause or reactivate it at any time.",
      href: "/dashboard/marketplace",
      label: "Open marketplace desk",
    },
  ],
  [
    /portfolio|sample|work/i,
    {
      text:
        "Show your best work in your profile and in each service listing. Add a clear bio and what you deliver in the listing description. Link clients to your listings from messages so they can see your price and delivery time.",
      href: "/dashboard/profile",
      label: "Open profile",
    },
  ],
  [
    /order|manage|deliver|complete/i,
    {
      text:
        "When a client accepts your proposal, an order opens in your marketplace desk. Talk to the client in Messages, mark the order delivered when the work is ready, and the client accepts it to complete the order. Completed orders add test-fund earnings to your wallet.",
      href: "/dashboard/marketplace",
      label: "Open marketplace desk",
    },
  ],
  [
    /proposal|respond|reply|accept|decline/i,
    {
      text:
        "Open your marketplace desk to see new proposals. Read the brief and budget, then choose Accept or Decline. Accepting opens an order and a message thread with the client.",
      href: "/dashboard/marketplace",
      label: "Open marketplace desk",
    },
  ],
  [
    /earning|wallet|money|payout/i,
    {
      text:
        "Earnings shows your balance and every ledger entry. Service earnings in this beta are test funds. Withdrawals are off until live payouts are connected.",
      href: "/dashboard/wallet",
      label: "Open Earnings",
    },
  ],
];

const PUBLISHER_TOPICS: [RegExp, Help][] = [
  [
    /submission|manuscript|review/i,
    {
      text:
        "Authors upload manuscripts to their own books in BookVerse. You can review a book from its page or from My books when an author shares access. Use Messages to discuss edits with the author, and ask them to add you as a publisher role in their profile.",
      href: "/dashboard/messages",
      label: "Open messages",
    },
  ],
  [
    /author|manage|team/i,
    {
      text:
        "Ask the author to add the publisher role to their account under Profile & roles. You can then work with them from Messages and the marketplace desk. BookVerse does not let one account edit another author's books.",
      href: "/dashboard/profile",
      label: "Open profile",
    },
  ],
  [
    /publish|workflow|progress|track/i,
    {
      text:
        "A book goes through: draft, files uploaded, sample chapter added, publish rules met, live. The author controls Publish in My books. You can follow progress from the book page and coordinate with the author in Messages.",
      href: "/welcome",
      label: "See how BookVerse works",
    },
  ],
];

const READER_TOPICS: [RegExp, Help][] = [
  [
    /discover|find a book|find.*read|recommend|next book|bookstore|browse|shelf/i,
    {
      text:
        "Open Discover to browse the shelf by genre and price. Open any book page to read a free sample before you buy. Add books to your reading list so you can come back to them.",
      href: "/discover",
      label: "Open Discover",
    },
  ],
  [
    /genre|categories|shelf/i,
    {
      text:
        "Use the genre filters on Discover to browse Literary Fiction, Romance, Thriller, Science Fiction, Fantasy, Poetry, Business, Children and more. Every book page also shows its genre and tags.",
      href: "/discover",
      label: "Open Discover",
    },
  ],
  [
    /library|purchased|bought|my books|owned/i,
    {
      text:
        "My library holds every book you own and your reading list. Open a book to continue where you left off. Reading progress is saved to your account by chapter.",
      href: "/dashboard/library",
      label: "Open my library",
    },
  ],
  [
    /preview|sample|free|try/i,
    {
      text:
        "Every book can have free sample chapters. Open a book page and choose Read the sample. The sample opens in the BookVerse reader with light, sepia and dark themes. Paid books stay locked until payment is confirmed; free books are open to signed-in readers.",
      href: "/discover",
      label: "Find a book",
    },
  ],
  [
    /review|rating|rate/i,
    {
      text:
        "Open a book page and scroll to the reviews section. If you are signed in, choose a star rating, write what stayed with you, and post it. Reviews show your name and are public.",
      href: "/discover",
      label: "Find a book",
    },
  ],
  [
    /read|reader|theme|dark|sepia|font/i,
    {
      text:
        "When you open a book, the reader has three themes in the Aa button: Light, Sepia and Dark. You can also change the text size there. Your choice is saved on this device.",
      href: "/dashboard/library",
      label: "Open my library",
    },
  ],
];

const GENERAL_TOPICS: [RegExp, Help][] = [
  [
    /who are you|what can you do|help|mimo/i,
    {
      text:
        "I'm Mimo, your BookVerse assistant. I can help you find books, open your library, publish a book, upload a manuscript, understand your dashboard, find an editor and manage marketplace orders. Use the quick actions below or ask me a question.",
    },
  ],
  [
    /studio|poster|design|cover art/i,
    {
      text:
        "The Creative Studio makes posters and graphics. Open Studio, pick a template or a blank canvas, click a picture to upload your image, drag to move, and double-click text to edit it. Use the zoom bar to zoom in and out.",
      href: "/dashboard/studio",
      label: "Open the Studio",
    },
  ],
  [
    /theme|dark mode|colour|color|font/i,
    {
      text:
        "Open Colours & fonts to pick one of the app themes and font pairs. The change shows at once and stays on this device.",
      href: "/dashboard/settings",
      label: "Open Colours & fonts",
    },
  ],
  [
    /club|reading room|event/i,
    {
      text:
        "Reading rooms are clubs where readers share posts and events. Open Reading rooms to join one or start a club of your own.",
      href: "/clubs",
      label: "Open Reading rooms",
    },
  ],
  [
    /account|sign in|sign up|register|role/i,
    {
      text:
        "Sign in or join BookVerse at the top of the page. You can add or change roles under Profile & roles after you sign in.",
      href: "/register",
      label: "Join BookVerse",
    },
  ],
];

export function localHelp(query: string, role: MimoRoleGroup): Help | null {
  const q = query.trim();
  if (!q) return null;
  const groups: [RegExp, Help][][] =
    role === "author"
      ? [AUTHOR_TOPICS, PROVIDER_TOPICS, READER_TOPICS, GENERAL_TOPICS]
      : role === "provider"
        ? [PROVIDER_TOPICS, AUTHOR_TOPICS, READER_TOPICS, GENERAL_TOPICS]
        : role === "publisher"
          ? [PUBLISHER_TOPICS, AUTHOR_TOPICS, GENERAL_TOPICS, READER_TOPICS]
          : [READER_TOPICS, AUTHOR_TOPICS, GENERAL_TOPICS];
  for (const group of groups) {
    for (const [pattern, help] of group) {
      if (pattern.test(q)) return help;
    }
  }
  return null;
}

/** Short line shown under a local answer so the user knows it is predefined help. */
export const LOCAL_HELP_NOTE =
  "Advanced AI assistance is not available right now. This is a ready-made guide from BookVerse.";
