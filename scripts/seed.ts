import { randomUUID } from "node:crypto";
import { ensureSchema, query, transaction } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";
import { postTransaction } from "../src/lib/ledger";
import { splitSale } from "../src/lib/money";
import { generateCampaign } from "../src/lib/campaign";
import { TEMPLATES } from "../src/lib/studio";

const id = () => randomUUID();
const DEMO_PASSWORD = "BookVerse2026!";

const BOOKS = [
  {
    author: "author",
    title: "The Salt Road",
    subtitle: "A novel of inheritance and return",
    genre: "Literary Fiction",
    price: 450000,
    pages: 348,
    tags: ["family", "coast", "inheritance", "literary"],
    description:
      "When Ifeoma Adeyemi returns to her coastal hometown to bury her mother, she finds a house full of strangers, a ledger of debts she never knew existed, and a half-sister who has been waiting nineteen years for an explanation. The Salt Road is a warm, unflinching story about the things families carry in silence — and the courage it takes to put them down. For readers of quiet literary fiction and big family secrets.",
    samples: [
      {
        title: "Chapter one — The house on the hill",
        content: `The house had been painted the colour of weak tea.\n\nIfeoma noticed this before she noticed the crowd, before the canopy, before the woman in the blue scarf who was crying with the ease of someone paid to cry. The house had been cream when she left it. Now it was tea, and the gate had been widened, and a small sign she did not recognise hung beside the intercom: ADEYEMI FAMILY RESIDENCE.\n\nFamily. The word sat in her mouth like a stone.\n\nShe had flown from Houston with one suitcase and a folder of documents. In the folder were her mother's death certificate, a letter from a lawyer she had never met, and a photograph of a girl who looked exactly like her at seventeen.\n\n"You came," said a voice behind her.\n\nThe woman was tall, and her face had the same high forehead Ifeoma saw in the mirror every morning. She wore no scarf. Her hands were empty.\n\n"I came," Ifeoma said.\n\nThe heat pressed down on both of them. Somewhere inside the house, a kettle began to sing.`,
      },
      {
        title: "Chapter two — What the ledger kept",
        content: `Her mother had kept the books in a tin that once held Bournvita.\n\nIfeoma found it under the bed, wrapped in a scarf the colour of ripe plantain. The entries went back to 2003. Each page had a date, a name, an amount, and a column her mother had labelled simply: OWE.\n\nOn the last page was a name she knew. Her own.\n\nBeside it, in her mother's careful hand: Forgive me. I did what a mother could do.\n\nOutside, the generator coughed and then settled into its evening song. Ifeoma sat on the floor of her mother's room and read the ledger from the beginning, the way you read a book you have been avoiding, the way you finally look at a wound.`,
      },
    ],
  },
  {
    author: "tunde",
    title: "Dry Season Boys",
    subtitle: "A coming-of-age story",
    genre: "Young Adult",
    price: 300000,
    pages: 264,
    tags: ["friendship", "coming of age", "summer", "family"],
    description:
      "Three boys, one borrowed motorcycle, and a long dry holiday that changes everything. Deji wants to be a musician, Simi wants to leave town, and Femi wants his father to look at him once without calculating. A funny, tender novel about the year the dust came early and stayed.",
    samples: [
      {
        title: "Chapter one — The dusty season",
        content: `The dry season came early that year, the way bad news sometimes does.\n\nDeji woke with his lips cracked and his mother already at the door, broom in hand, chasing dust that would return before lunch. Outside, the sky was the colour of old newspaper. Somewhere beyond the compound wall, Simi was honking the borrowed motorcycle twice, then once, then twice again — their code since primary five.\n\n"Your friend is a menace," his mother said.\n\n"He is," Deji agreed, and reached for his shoes.\n\nThey had one holiday left before results came out. One holiday before everything became either possible or finished. In the back of his throat, the dust tasted like the beginning of something.`,
      },
    ],
  },
  {
    author: "ifeoma",
    title: "Small Gods of the Market",
    subtitle: "Stories from the old market",
    genre: "Fiction",
    price: 250000,
    pages: 198,
    tags: ["short stories", "market", "faith", "community"],
    description:
      "Nine linked stories set in the old market, where a trader bargains with a god, a tailor keeps a customer's ghost, and a girl sells tomatoes with the confidence of a small general. Warm, funny and quietly devastating, these are stories about faith negotiated at the level of daily bread.",
    samples: [
      {
        title: "The tomato girl",
        content: `My mother says a woman who can price tomatoes can price anything: a husband, a house, a lie.\n\nI am nine and I already know this is true. On Mondays I sit between the baskets with their red-and-green heap and I watch the customers decide. The ones who want to be convinced stand at the edge and pretend to look at the yam. The ones who have already decided walk straight and bend low.\n\nAuntie Shade is a straight-walker. She has been married four times and has never once asked a price. "Give me what will not spoil before Wednesday," she says, and I give her the ones from the top of the basket, the ones my mother has already judged unworthy of a rich customer.\n\nMy mother would beat me. But Auntie Shade overpays at Christmas. A girl in this market learns which accounts to keep.`,
      },
    ],
  },
  {
    author: "author",
    title: "Letters to a New Writer",
    subtitle: "An honest guide to finishing and publishing",
    genre: "Non-fiction",
    price: 200000,
    pages: 176,
    tags: ["writing", "publishing", "craft", "career"],
    description:
      "A practical, encouraging guide for writers who are tired of advice written for somebody else. Twelve letters cover the first page, the middle slog, editing without shame, querying, self-publishing, pricing your work, and building a relationship with readers that lasts longer than launch week.",
    samples: [
      {
        title: "Letter one — Start badly",
        content: `Dear writer,\n\nStart badly. I mean it. The page does not owe you dignity in the first draft.\n\nMost people who never finish a book are not lazy and not untalented. They are waiting for a version of themselves strong enough to write well on the first attempt. That version does not exist. There is only the person who writes a bad paragraph, reads it, and writes another one anyway.\n\nYou have permission to be clumsy today. In fact, it is the price of a good sentence later. Write the bad page. I will wait.`,
      },
    ],
  },
  {
    author: "tunde",
    title: "The Harbour Agent",
    subtitle: "A thriller",
    genre: "Thriller",
    price: 350000,
    pages: 312,
    tags: ["thriller", "politics", "suspense", "diplomacy"],
    description:
      "A junior diplomat with a tidy life and an untidy secret is offered one file at a harbour cocktail party. By midnight the file is gone, her contact is dead, and the only person who can help her is the journalist who ruined her father. A fast, sharp coastal thriller.",
    samples: [
      {
        title: "Chapter one — One file",
        content: `The man gave her the envelope the way you give away something stolen: quickly, and while looking somewhere else.\n\nBola was holding a glass of Chapman that she had no intention of drinking. Her shoes hurt. The party around her sounded like money — laughter timed to the rhythm of the waves below the balcony, glasses touching like small bells.\n\n"Don't open it here," he said. "Don't open it tonight."\n\nHe was gone before she could ask the two questions that mattered: why her, and why now.\n\nShe put the envelope in her bag. It weighed less than her phone. It would take the rest of her life to become heavy.`,
      },
    ],
  },
  {
    author: "ifeoma",
    title: "Cocoa Season",
    subtitle: "A generational story",
    genre: "Historical",
    price: 400000,
    pages: 402,
    tags: ["cocoa", "history", "family", "estate"],
    description:
      "In 1954, a cocoa farmer's daughter inherits a trade, a feud and a name she is not sure belongs to her. Spanning four decades of a country's history, Cocoa Season is about what a family decides to remember.",
    samples: [
      {
        title: "Chapter one — The weighing",
        content: `The cocoa was weighed at dawn, when the road was still soft and the mist stood in the trees like a held breath.\n\nAdebusola watched her father place the last bag on the scale. The scale was dented at the corner; her grandfather had bought it the year the railway came, and her father still called it "the Englishman", though no Englishman had touched it since before she was born.\n\nThe buyer did not look at the beans. He looked at the ledger. "Same as last season," he said, and her father's jaw tightened because same as last season was not the price, and they both knew it.\n\nSome negotiations happen in the mouth. Others happen in the shoulders. Adebusola was fourteen, and she was learning to read both.`,
      },
    ],
  },
];

const COVER_USERS = [
  { key: "author", email: "author@bookverse.app", name: "Amaka Obi", pen: "Amaka Obi", role: "author", roles: ["author", "publisher"], bio: "Novelist, writing teacher and publisher. Two books, one kettle, a window that faces the rain." },
  { key: "tunde", email: "tunde@bookverse.app", name: "Tunde Bakare", pen: "Tunde Bakare", role: "author", roles: ["author"], bio: "Writer of coming-of-age fiction and thrillers. Former journalist." },
  { key: "ifeoma", email: "ifeoma@bookverse.app", name: "Ifeoma Eze", pen: "Ifeoma Eze", role: "author", roles: ["author", "reviewer"], bio: "Short story writer and cultural critic." },
  { key: "reader", email: "reader@bookverse.app", name: "Ada Nwosu", pen: null, role: "reader", roles: ["reader", "reviewer"], bio: "Reader, book club host, reviewer of quiet fiction." },
  { key: "editor", email: "editor@bookverse.app", name: "Bisi Adeleke", pen: null, role: "editor", roles: ["editor", "reviewer"], bio: "Developmental editor for literary and upmarket fiction. 11 years, 40+ books." },
  { key: "designer", email: "designer@bookverse.app", name: "Kelechi Umeh", pen: null, role: "designer", roles: ["designer"], bio: "Book cover designer and art director. Warm, typographic covers for bold stories." },
  { key: "promoter", email: "promoter@bookverse.app", name: "Seyi Bankole", pen: null, role: "promoter", roles: ["promoter"], bio: "Reader marketing for authors. Launches that feel like conversations." },
  { key: "publisher", email: "publisher@bookverse.app", name: "Ruve Press", pen: null, role: "publisher", roles: ["publisher"], bio: "An independent press publishing bold new voices." },
];

async function main() {
  await ensureSchema();
  const existing = await query<{ n: number }>("select count(*)::int as n from users");
  if ((existing[0]?.n ?? 0) > 0) {
    console.log("Database already has users. Seed skipped.");
    process.exit(0);
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const users: Record<string, string> = {};

  await transaction(async (q) => {
    for (const person of COVER_USERS) {
      const userId = id();
      users[person.key] = userId;
      await q(
        `insert into users (id, email, password_hash, name, pen_name, slug, bio, roles, primary_role, city)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [userId, person.email, passwordHash, person.name, person.pen, person.email.split("@")[0], person.bio, person.roles, person.role, "Online"],
      );
    }

    const bookIds: Record<string, string> = {};
    for (const book of BOOKS) {
      const bookId = id();
      bookIds[book.title] = bookId;
      const slug = book.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      await q(
        `insert into books (id, author_id, title, slug, subtitle, description, genre, tags, language, samples, price_kobo, is_free, status, pages, published_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,'English',$9,$10,false,'published',$11, now() - ($12 || ' days')::interval)`,
        [bookId, users[book.author], book.title, slug, book.subtitle, book.description, book.genre, book.tags, JSON.stringify(book.samples), book.price, book.pages, String(30 - BOOKS.indexOf(book) * 4)],
      );
      // Give every demo book a readable manuscript so the reader works end to end.
      const manuscriptText = book.samples.map((sample) => `${sample.title}\n\n${sample.content}`).join("\n\n");
      const manuscriptId = id();
      const manuscriptName = `${slug}.txt`;
      const manuscriptBytes = Buffer.from(manuscriptText, "utf8");
      await q(
        "insert into files (id, owner_id, name, mime, size, kind, data) values ($1,$2,$3,'text/plain',$4,'manuscript',$5)",
        [manuscriptId, users[book.author], manuscriptName, manuscriptBytes.length, manuscriptBytes],
      );
      await q("update books set manuscript_file_id = $1, manuscript_name = $2 where id = $3", [manuscriptId, manuscriptName, bookId]);
    }

    // A free reader bonus and a private draft for the demo author.
    const freeId = id();
    await q(
      `insert into books (id, author_id, title, slug, subtitle, description, genre, tags, samples, price_kobo, is_free, status, pages, published_at)
       values ($1,$2,'The First Page','the-first-page','Five openings from five strong novels','A free taste of five strong openings, collected by BookVerse for readers who choose by the first line. Includes notes on why each opening holds the reader.', 'Fiction', $3, $4, 0, true, 'published', 28, now())`,
      [freeId, users.author, ["openings", "free", "samples"], JSON.stringify([{ title: "Opening one", content: "The house had been painted the colour of weak tea.\n\nThat is how you begin a story about family: with a familiar thing made unfamiliar. Read the first line aloud. Notice the small wrongness. That is where the reader enters." }])],
    );
    const draftId = id();
    await q(
      `insert into books (id, author_id, title, slug, subtitle, description, genre, tags, samples, price_kobo, is_free, status, pages)
       values ($1,$2,'The Second Wife','the-second-wife','A novel in progress','A wealthy household, a new wife, and a cook who sees everything. Draft in progress — private until the author is ready. Any reader trying this link gets a 404 by design.', 'Literary Fiction', $3, '[]', 350000, false, 'draft', 210)`,
      [draftId, users.author, ["draft", "family"]],
    );

    // Reading club + events + posts.
    const club1 = id();
    const club2 = id();
    await q("insert into clubs (id, owner_id, name, slug, description, city, is_virtual) values ($1,$2,'The Reading Room','the-reading-room','A monthly club for people who like their fiction with a little argument. We meet online, read one book a month, and take the work seriously without taking ourselves too seriously.', 'Online', true)", [club1, users.reader]);
    await q("insert into clubs (id, owner_id, name, slug, description, city, is_virtual) values ($1,$2,'Quiet Readers','quiet-readers','For readers who prefer small groups and long conversations. Tea, short stories and no pressure to finish.', 'Online', true)", [club2, users.ifeoma]);
    for (const key of ["reader", "author", "editor", "ifeoma"]) {
      await q("insert into club_members (club_id, user_id) values ($1,$2) on conflict do nothing", [club1, users[key]]);
    }
    for (const key of ["ifeoma", "reader", "publisher"]) {
      await q("insert into club_members (club_id, user_id) values ($1,$2) on conflict do nothing", [club2, users[key]]);
    }
    await q(
      `insert into club_posts (id, club_id, user_id, body) values
       ($1,$2,$3,'For March we are reading The Salt Road. Be warned: chapter nine will make you call your mother. Who is in?'),
       ($4,$2,$5,'In. My copy just arrived. The first line alone is worth the meeting.'),
       ($6,$2,$7,'Could we do the Saturday afternoon slot again? The online room worked well for the diaspora members.')`,
      [id(), club1, users.reader, id(), users.author, id(), users.editor],
    );
    await q(
      `insert into club_events (id, club_id, title, description, starts_at, location) values
       ($1,$2,'March reading: The Salt Road','A loose, warm conversation about family, inheritance and what we owe our mothers. Bring one line you underlined.', now() + interval '9 days', 'The Reading Room + online'),
       ($3,$4,'Short story evening: Small Gods of the Market','Ifeoma Eze reads from her collection and takes questions.', now() + interval '16 days', 'Online')`,
      [id(), club1, id(), club2],
    );

    // Services.
    const listings: Record<string, string> = {};
    const listingSeed = [
      ["edit-dev", "editor", "Developmental edit for literary fiction", "Editing", 7500000, 21, "A full developmental read of your manuscript: structure, pacing, character arcs, point of view and the honest conversation your book needs before line editing. You get a 12–18 page editorial letter, a marked-up manuscript and a 60-minute call. I work in Google Docs and Track Changes. Writers everywhere are welcome."],
      ["edit-proof", "editor", "Final proofread (up to 90k words)", "Proofreading", 2500000, 7, "A careful final pass for typos, consistency and small errors after your layout. Two rounds, a clean style sheet and a tracked changes file. I do not rewrite your sentences."],
      ["cover-warm", "designer", "Warm editorial book cover + ebook files", "Cover Design", 4500000, 10, "A bespoke cover with two initial directions and two revision rounds. You receive front cover, full wraparound paperback and ebook JPG/PNG, plus social crops. I read the sample first; the cover should feel like the book, not like a trend."],
      ["launch-14", "promoter", "14-day Instagram + WhatsApp launch", "Marketing", 3000000, 14, "A complete launch built with you: positioning, 14-day content calendar, hooks, captions, hashtags, WhatsApp status scripts, three emails and a launch-day flow. Daily check-ins in one message thread and a post-launch review."],
      ["beta-read", "reader", "Thoughtful beta read with reader notes", "Beta Reading", 1000000, 14, "I read for the reader's experience: where I got bored, where I got lost, what I felt and why. A five-page reader report plus inline notes at the big moments. No grammar corrections."],
    ] as const;
    for (const [key, person, title, category, price, days, description] of listingSeed) {
      const listingId = id();
      listings[key] = listingId;
      await q(
        "insert into service_listings (id, provider_id, title, category, description, price_kobo, delivery_days) values ($1,$2,$3,$4,$5,$6,$7)",
        [listingId, users[person], title, category, description, price, days],
      );
    }

    // Reviews.
    const reviewData: [string, string, number, string][] = [
      ["The Salt Road", "reader", 5, "I read this in two sittings and then called my mother. The ledger chapters are extraordinary — quiet, specific, devastating. The ending refuses the easy forgiveness and is better for it."],
      ["The Salt Road", "editor", 5, "A structurally brave novel. The dual timeline earns its keep, and Ifeoma is one of the most convincing characters I have read this year."],
      ["Dry Season Boys", "reader", 4, "Funny and tender. The motorcycle scenes had me laughing out loud, and the last chapter is genuinely moving. A strong recommendation for older teens."],
      ["Small Gods of the Market", "reader", 5, "These stories understand that faith is negotiated at the level of daily bread. The tomato girl is an all-timer."],
      ["The Harbour Agent", "reader", 4, "Sharp and fast. I wanted one more chapter with the journalist, but the pacing is excellent and the harbour details ring true."],
      ["Letters to a New Writer", "editor", 5, "The most useful book on writing I have read in years. The letter on editing without shame should be printed and pinned above every desk."],
    ];
    for (const [title, person, rating, body] of reviewData) {
      await q("insert into reviews (id, book_id, user_id, rating, body) values ($1,$2,$3,$4,$5)", [id(), bookIds[title], users[person], rating, body]);
    }

    // A verified test-mode book purchase by the demo reader.
    const orderId = id();
    const reference = `seed_bv_${Date.now().toString(36)}`;
    const split = splitSale(450000);
    await q(
      `insert into orders (id, buyer_id, book_id, reference, amount_kobo, author_share_kobo, platform_fee_kobo, status, payment_mode, paid_at)
       values ($1,$2,$3,$4,$5,$6,$7,'paid','test', now() - interval '3 days')`,
      [orderId, users.reader, bookIds["The Salt Road"], reference, split.amountKobo, split.authorShareKobo, split.platformFeeKobo],
    );
    await postTransaction(q, {
      kind: "book_sale",
      ref: reference,
      description: "Book sale — The Salt Road",
      mode: "test",
      lines: [
        { account: "house:paystack", direction: "debit", amountKobo: split.amountKobo },
        { account: `user:${users.author}:available`, direction: "credit", amountKobo: split.authorShareKobo },
        { account: "house:revenue", direction: "credit", amountKobo: split.platformFeeKobo },
      ],
    });
    await q("insert into reading_list (user_id, book_id) values ($1,$2) on conflict do nothing", [users.reader, bookIds["Dry Season Boys"]]);
    await q("insert into reading_progress (user_id, book_id, percent, chapter) values ($1,$2,42,0) on conflict do nothing", [users.reader, bookIds["The Salt Road"]]);

    // A completed service engagement with messages.
    const proposalId = id();
    const serviceOrderId = id();
    const threadId = id();
    await q(
      "insert into proposals (id, listing_id, client_id, provider_id, message, amount_kobo, status) values ($1,$2,$3,$4,$5,$6,'accepted')",
      [proposalId, listings["edit-dev"], users.author, users.editor, "I have a 92k-word literary novel in its second draft. I need structural feedback before I send it to my publisher. Family saga, dual timeline, a coastal city and Houston.", 7500000],
    );
    await q(
      "insert into service_orders (id, proposal_id, listing_id, client_id, provider_id, title, amount_kobo, status) values ($1,$2,$3,$4,$5,'Developmental edit for literary fiction',$6,'active')",
      [serviceOrderId, proposalId, listings["edit-dev"], users.author, users.editor, 7500000],
    );
    await q(
      "insert into message_threads (id, subject, user_a, user_b, order_id, last_message_at) values ($1,'Developmental edit for literary fiction',$2,$3,$4, now() - interval '1 day')",
      [threadId, users.author, users.editor, serviceOrderId],
    );
    await q(
      `insert into messages (id, thread_id, sender_id, body, created_at) values
       ($1,$2,$3,'Hello Bisi, the manuscript and the synopsis are ready. I am nervous but ready. When do we start?', now() - interval '2 days'),
       ($4,$2,$5,'Amaka, I have read the first 50 pages. There is something real here. Let us talk Thursday about the timeline — I have one structural question that may change the middle. No panic needed.', now() - interval '1 day')`,
      [id(), threadId, users.author, id(), users.editor],
    );

    // Notifications.
    const notifications = [
      [users.author, "sale", "You made a sale", "The Salt Road sold for ₦4,500. Test funds were added to your ledger.", "/dashboard/wallet"],
      [users.author, "review", "A new reader review", "Ada Nwosu rated The Salt Road 5/5.", "/books/the-salt-road"],
      [users.reader, "success", "Your book is ready", "The Salt Road is in your library. Happy reading.", "/dashboard/library"],
      [users.editor, "message", "Message from Amaka Obi", "The manuscript and the synopsis are ready…", "/dashboard/messages"],
    ];
    for (const [userId, kind, title, body, href] of notifications) {
      await q("insert into notifications (id, user_id, kind, title, body, href) values ($1,$2,$3,$4,$5,$6)", [id(), userId, kind, title, body, href]);
    }

    // A sample design and campaign.
    await q("insert into designs (id, user_id, title, template, data) values ($1,$2,'The Salt Road — launch poster','launch-noir',$3)", [
      id(),
      users.author,
      JSON.stringify(TEMPLATES[0].data),
    ]);
    const campaign = generateCampaign({
      bookTitle: "The Salt Road",
      author: "Amaka Obi",
      genre: "Literary Fiction",
      price: "4500",
      objective: "Sell 150 copies in the first 30 days",
      durationDays: 14,
      startDate: new Date().toISOString().slice(0, 10),
      seed: 42,
    });
    await q("insert into campaigns (id, user_id, book_id, title, data) values ($1,$2,$3,$4,$5)", [
      id(),
      users.author,
      bookIds["The Salt Road"],
      "The Salt Road — 30 day launch",
      JSON.stringify(campaign),
    ]);

    await q("insert into schema_meta (key, value) values ('seed_version', '1') on conflict (key) do update set value = excluded.value");
  });

  console.log("Seeded BookVerse demo data.");
  console.log(`Demo password for seeded accounts: ${DEMO_PASSWORD}`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
