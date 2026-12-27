export type CampaignDay = {
  day: number;
  date: string;
  channel: string;
  title: string;
  hook: string;
  caption: string;
  hashtags: string[];
  cta: string;
  visual: string;
};

export type CampaignEmail = { subject: string; preheader: string; body: string };
export type CampaignAngle = { title: string; hook: string; why: string };

export type CampaignData = {
  seed: number;
  objective: string;
  goal: string;
  audience: {
    name: string;
    age: string;
    location: string;
    interests: string[];
    pains: string[];
    places: string[];
  };
  angles: CampaignAngle[];
  durationDays: number;
  startDate: string;
  calendar: CampaignDay[];
  hashtags: string[];
  emails: CampaignEmail[];
  countdown: string[];
  engagement: string[];
  assets: string[];
  notes: string;
};

const CHANNELS = ["Instagram", "Instagram", "WhatsApp", "X / Twitter", "Email", "TikTok", "Facebook", "BookVerse"];

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return Math.abs(h);
}

const pick = <T,>(arr: T[], seed: number, offset = 0): T => arr[(seed + offset) % arr.length];

export function generateCampaign(input: {
  bookTitle: string;
  author: string;
  genre: string;
  price?: string;
  objective?: string;
  durationDays?: number;
  startDate?: string;
  seed?: number;
}): CampaignData {
  const seed = input.seed ?? hash(`${input.bookTitle}|${input.objective ?? "launch"}|${Date.now()}`);
  const book = input.bookTitle.trim() || "Your book";
  const author = input.author.trim() || "the author";
  const genre = input.genre.trim() || "fiction";
  const objective = input.objective?.trim() || "Sell 150 copies in the first 30 days";
  const duration = Math.min(30, Math.max(7, input.durationDays ?? 14));
  const start = input.startDate ? new Date(input.startDate) : new Date();
  if (Number.isNaN(start.getTime())) start.setTime(Date.now());

  const personas = [
    {
      name: "The Lagos book-club reader",
      age: "27–40",
      location: "Lagos, Abuja, Port Harcourt",
      interests: ["literary fiction", "book clubs", "brunch", "bookstagram"],
      pains: ["Too many unread books", "Wants stories that feel Nigerian", "Mistrusts hype"],
      places: ["Instagram", "WhatsApp groups", "Book clubs", "BookVerse clubs"],
    },
    {
      name: "The quiet night reader",
      age: "22–45",
      location: "Nigeria and the diaspora",
      interests: [genre, "slow evenings", "libraries", "audio books"],
      pains: ["Needs a book that holds attention", "Buys on impulse and forgets", "Wants a sample first"],
      places: ["Instagram Reels", "TikTok", "Newsletter", "BookVerse Discover"],
    },
    {
      name: "The gift buyer",
      age: "30–55",
      location: "Lagos, Ibadan, London, Houston",
      interests: ["gifting", "African literature", "signed editions"],
      pains: ["Wants a meaningful gift fast", "Unsure what is age-appropriate", "Needs delivery certainty"],
      places: ["WhatsApp status", "Facebook", "Instagram", "Church and office groups"],
    },
  ];

  const hooks = [
    `The first line of ${book} is a promise. Chapter one keeps it.`,
    `For everyone who has ever had to choose between home and becoming.`,
    `Some books are read. ${book} is inherited.`,
    `${book} is the book you pass to the friend who never borrows gently.`,
    `If you cried at the last page of your last favourite book, this one is for you.`,
    `A ${genre.toLowerCase()} story set where the harmattan meets the sea.`,
  ];

  const captions = [
    `I wrote ${book} because I kept meeting women who carried two lives and called it normal. It is a story about inheritance, small betrayals and the courage to start again. A sample is waiting on BookVerse — read the first chapter free.`,
    `There is a scene in ${book} that took me four years to write. I hope it finds you at the right time. Signed copies are limited this week.`,
    `Reader mail is the best part of publishing. "I saw my mother in this book" is the message I will never forget. ${book} is out now — sample it first, then tell me what you think.`,
    `Book club hosts: ${book} comes with a free discussion guide. Six questions, strong opinions guaranteed. Send a message and I will share it.`,
    `The cover, the title, the first paragraph. That is all a reader should need. Here is all three. ${book} is available in paperback and ebook.`,
  ];

  const visuals = [
    `Reel: your hand writing the title on a title page, candlelight, 9 seconds`,
    `Carousel: the cover, one quote, one reader reaction`,
    `Photo: the book on a café table beside a cup, morning light`,
    `Story: poll — "Which character would you defend?"`,
    `Flat-lay: book, pen, dried flowers, cream linen`,
    `Talking-head video: you read 45 seconds from chapter one`,
    `Screenshot of a reader message with permission, blurred name`,
  ];

  const percentages = [68, 72, 64, 70];
  const readerCount = 400 + (seed % 900);
  const angles: CampaignAngle[] = [
    {
      title: "The inheritance angle",
      hook: pick(hooks, seed),
      why: `Family and legacy are the emotional centre of a ${genre.toLowerCase()} book. Lead with what a reader will carry, not with the plot.`,
    },
    {
      title: "The reader-as-mirror angle",
      hook: `This is a book for the ${pick(["eldest daughter", "quiet friend", "one who left", "one who stayed"], seed, 3)}.`,
      why: "Specific identity language helps the right reader stop scrolling and share.",
    },
    {
      title: "The craft angle",
      hook: pick(hooks, seed, 2),
      why: "Bookish audiences share process content. It builds trust before the ask.",
    },
  ];

  const calendar: CampaignDay[] = [];
  const channels = ["Instagram", "WhatsApp status", "X / Twitter", "TikTok", "Email", "Instagram", "BookVerse"];
  for (let i = 0; i < duration; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const dayNumber = i + 1;
    const phase =
      dayNumber <= Math.ceil(duration * 0.3)
        ? "tease"
        : dayNumber <= Math.ceil(duration * 0.6)
          ? "launch"
          : "sustain";
    const dayHooks =
      phase === "tease"
        ? [
            `One line. No cover. Let them ask.`,
            `Show the desk, not the book: the mess behind the pages.`,
            `Ask your readers what they are reading this week.`,
          ]
        : phase === "launch"
          ? [
              `The sample is live. Lead with the first line.`,
              `Reader reaction screenshot + your reply.`,
              `Behind the cover: why this image, why this title.`,
            ]
          : [
              `Answer a real objection: "Is it like your last book?"`,
              `Invite 10 readers to a live reading.`,
              `Share a small win with numbers.`,
            ];
    const channel = pick(channels, seed + i, i);
    const caption = pick(captions, seed, i);
    calendar.push({
      day: dayNumber,
      date: date.toISOString().slice(0, 10),
      channel,
      title: `${phase === "tease" ? "Tease" : phase === "launch" ? "Launch" : "Sustain"} · ${dayHooks[i % 3].split(".")[0]}`,
      hook: dayHooks[i % 3],
      caption: `${caption}${i % 4 === 0 ? " Sample chapter free on BookVerse." : ""}`,
      hashtags: [`#${book.replace(/[^a-zA-Z0-9]/g, "")}`, "#NigerianStories", "#BookVerseNG", `#${genre.replace(/\s+/g, "")}`, "#NaijaWriters"].slice(0, 4),
      cta: phase === "tease" ? "Turn on notifications" : i % 3 === 0 ? "Read the free sample" : "Buy or read on BookVerse",
      visual: pick(visuals, seed, i + 2),
    });
  }

  const countdown = [
    `D−7: "A letter to my reader" — email + Instagram caption. No cover yet.`,
    `D−5: Cover reveal with the three words that shaped the book.`,
    `D−3: Read 60 seconds from chapter one, vertical video.`,
    `D−1: "Tomorrow" — one sentence, one image, one link in bio.`,
    `D−0: Launch day. Sample page, first reviews, signed copy note.`,
    `D+1: Thank you post with the first screenshot of a reader's message.`,
  ];

  const hashtagPool = [
    `#${book.replace(/[^a-zA-Z0-9]/g, "")}`,
    "#NigerianBooks",
    "#BookVerse",
    "#NaijaReads",
    "#AfricanLiterature",
    "#BookstagramNigeria",
    "#NewBookRelease",
    "#AuthorLife",
    "#LagosBookClub",
    "#ReadMoreNaija",
  ];

  return {
    seed,
    objective,
    goal: `${objective}. Track sample opens, orders and reader messages. Baseline: ${readerCount} readers see the first post if you post twice a week.`,
    audience: {
      ...pick(personas, seed),
      pains: [...pick(personas, seed).pains, "Limited book budget this month"],
    },
    angles,
    durationDays: duration,
    startDate: start.toISOString().slice(0, 10),
    calendar,
    hashtags: hashtagPool.slice(0, 8),
    emails: [
      {
        subject: `A first look at ${book}`,
        preheader: `The first chapter, before the launch noise begins.`,
        body: `Hello reader,\n\nFor the last ${2 + (seed % 4)} years I have been living with characters who refused to leave my head. One of them is ${pick(["Ifeoma", "Tunde", "Amara", "Sade", "Chidi"], seed)}. Another is a house that keeps its own memory.\n\n${book} is a ${genre.toLowerCase()} story about what we inherit without asking, and what we choose anyway. The sample chapter is open on BookVerse: {SAMPLE_LINK}\n\nIf it holds you, preorder the paperback. Signed copies come with a numbered bookmark.\n\nWith warmth,\n${author}`,
      },
      {
        subject: `Today is the day — ${book} is out`,
        preheader: `Read the first page, then decide.`,
        body: `Reader,\n\nIt is here. ${book} is live on BookVerse and on shelves this weekend.\n\nRead the free sample: {SAMPLE_LINK}\nOrder a signed copy: {ORDER_LINK}\n\nLaunch week price: ${input.price ? `₦${input.price}` : "₦5,000"} for the paperback. On Friday, it returns to full price.\n\nThank you for reading. Truly.\n${author}`,
      },
      {
        subject: `The chapter readers keep messaging me about`,
        preheader: `Chapter 9 had me choosing sides.`,
        body: `Reader,\n\nI did not expect chapter nine to be the one people quote back to me. Several readers told me they had to put the book down and call someone they love.\n\nIf you are waiting for a sign: read the sample, then keep going: {ORDER_LINK}\n\nAnd reply to this email with the line that stayed with you. I read every message.\n\n${author}`,
      },
    ],
    countdown,
    engagement: [
      `Ask a question only readers of this genre care about: "Which character did you forgive too easily?"`,
      `Run a "cast the film" thread and quote the best reply.`,
      `Offer 10 signed copies to the first 10 reader reviews on BookVerse.`,
      `Host a 30-minute live reading on Instagram, save it, then cut it into three clips.`,
      `Pair with a Nigerian book club for a buddy read; gift two copies.`,
      `Create a Spotify-style reading playlist and share it with the quote tiles.`,
    ],
    assets: [
      `Launch poster (BookVerse Studio template: "Launch — Midnight Edition")`,
      `Quote tiles ×3 from chapter one`,
      `Reader testimonial template with a real message`,
      `Countdown story set D−7 … D−1`,
      `Email header 1200×400 in cream and brown`,
      `Print flyer A5 for the event table`,
    ],
    notes: `Keep every claim true. Only count readers and sales you can verify. Post at 7–9pm WAT when Nigerian book readers are active. Batch the week's visuals in the Studio, then schedule.`,
  };
}

export function campaignToText(c: CampaignData, bookTitle: string): string {
  const lines: string[] = [
    `BOOKVERSE MARKETING CAMPAIGN — ${bookTitle}`,
    `Objective: ${c.objective}`,
    `Run: ${c.durationDays} days from ${c.startDate}`,
    "",
    "READER PROFILE",
    `${c.audience.name} · ${c.audience.age} · ${c.audience.location}`,
    `Interests: ${c.audience.interests.join(", ")}`,
    `Where they are: ${c.audience.places.join(", ")}`,
    "",
    "ANGLES",
    ...c.angles.map((a) => `- ${a.title}: ${a.hook}\n  Why: ${a.why}`),
    "",
    "CONTENT CALENDAR",
    ...c.calendar.map(
      (d) =>
        `Day ${d.day} · ${d.date} · ${d.channel}\nTitle: ${d.title}\nHook: ${d.hook}\nCaption: ${d.caption}\nCTA: ${d.cta}\nVisual: ${d.visual}\nTags: ${d.hashtags.join(" ")}\n`,
    ),
    "EMAILS",
    ...c.emails.map((e) => `Subject: ${e.subject}\nPreheader: ${e.preheader}\n${e.body}\n`),
    "COUNTDOWN",
    ...c.countdown.map((x) => `- ${x}`),
    "ENGAGEMENT",
    ...c.engagement.map((x) => `- ${x}`),
    "VISUAL ASSETS",
    ...c.assets.map((x) => `- ${x}`),
    `Hashtags: ${c.hashtags.join(" ")}`,
    c.notes,
  ];
  return lines.join("\n");
}
