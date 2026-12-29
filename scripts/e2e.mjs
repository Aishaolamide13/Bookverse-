/**
 * End-to-end API test against a running BookVerse production build.
 * Usage: BASE_URL=http://localhost:3100 node scripts/e2e.mjs
 */
const BASE = process.env.BASE_URL || "http://localhost:3100";

class Jar {
  constructor() {
    this.cookies = new Map();
  }
  store(response) {
    const raw = response.headers.getSetCookie?.() ?? [];
    for (const line of raw) {
      const [pair] = line.split(";");
      const index = pair.indexOf("=");
      this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
  }
  header() {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

const results = [];
function check(name, condition, detail = "") {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? "PASS" : "FAIL"} · ${name}${detail ? ` — ${detail}` : ""}`);
}

async function call(jar, path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (jar.cookies.size) headers.cookie = jar.header();
  const res = await fetch(`${BASE}${path}`, { ...options, headers, redirect: "manual" });
  jar.store(res);
  return res;
}

async function jsonBody(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

const unique = Date.now().toString(36);
const readerEmail = `e2e-reader-${unique}@bookverse.test`;
const editorEmail = `e2e-editor-${unique}@bookverse.test`;
const password = "E2ePassword2026!";

// A valid 1x1 PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

async function main() {
  console.log(`BookVerse E2E against ${BASE}\n`);

  const health = await fetch(`${BASE}/api/health`);
  const healthBody = await health.json();
  check("health endpoint reports a working database", health.status === 200 && healthBody.database === "ok", JSON.stringify(healthBody));

  const anonymous = new Jar();
  const home = await call(anonymous, "/");
  check("landing page renders", home.status === 200);
  const dashboardAnon = await call(anonymous, "/dashboard");
  check("anonymous dashboard access redirects to login", [302, 307, 308].includes(dashboardAnon.status), `status ${dashboardAnon.status}`);

  // Registration + login for a fresh reader.
  const reader = new Jar();
  const register = await call(reader, "/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "E2E Reader", email: readerEmail, password, role: "reader" }),
  });
  check("register creates an account and a session", register.status === 201, `status ${register.status}`);
  const dash = await call(reader, "/dashboard");
  check("signed-in reader sees the dashboard", dash.status === 200);
  const profile = await call(reader, "/api/profile");
  const profileBody = await jsonBody(profile);
  const profileRaw = JSON.stringify(profileBody);
  check(
    "profile never returns the password hash",
    profile.status === 200 && profileBody.user?.email === readerEmail && !("password_hash" in profileBody.user) && !/password_hash|scrypt:/i.test(profileRaw),
  );
  const badLogin = await call(reader, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: readerEmail, password: "wrong-password" }),
  });
  check("login rejects a wrong password", badLogin.status === 401);

  const author = new Jar();
  const authorLogin = await call(author, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "author@bookverse.app", password: "BookVerse2026!" }),
  });
  check("seeded author can sign in", authorLogin.status === 200, `status ${authorLogin.status}`);

  // Book creation with real file uploads.
  const bookTitle = `E2E Book ${unique}`;
  const form = new FormData();
  form.set("title", bookTitle);
  form.set("description", "A full end-to-end test book with a cover and a manuscript, written to verify uploads, drafts, publishing and access control in the BookVerse API.");
  form.set("genre", "Fiction");
  form.set("price", "1200");
  form.set("is_free", "false");
  form.set("pages", "42");
  form.set("tags", "test, e2e");
  form.set("samples", JSON.stringify([{ title: "Chapter one", content: "This is the free sample of the E2E test book. It has enough words for a reader to feel the voice." }]));
  form.set("cover", new File([PNG], "cover.png", { type: "image/png" }));
  form.set("manuscript", new File([Buffer.from("An E2E manuscript. Chapter one. This file is private until payment.")], "manuscript.txt", { type: "text/plain" }));
  const created = await call(author, "/api/books", { method: "POST", body: form });
  const createdBody = await jsonBody(created);
  check("author uploads a book with cover and manuscript", created.status === 201, createdBody.error || "");
  const bookId = createdBody.id;

  const anonBook = await call(anonymous, `/books/${createdBody.slug}`);
  check("draft book is private to the public", anonBook.status === 404);
  const draftDashboard = await call(author, `/dashboard/books/${bookId}`);
  check("author can open their private draft editor", draftDashboard.status === 200);

  const publish = await call(author, `/api/books/${bookId}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "publish" }),
  });
  check("author publishes the book", publish.status === 200);
  const publicBook = await call(anonymous, `/books/${createdBody.slug}`);
  check("published book page is public", publicBook.status === 200);

  const hijack = await call(reader, `/api/books/${bookId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "Stolen" }),
  });
  check("another user cannot edit the book", [403, 400].includes(hijack.status), `status ${hijack.status}`);

  const discover = await call(anonymous, `/discover?q=${encodeURIComponent(bookTitle)}`);
  const discoverHtml = await discover.text();
  check("search finds the new book", discoverHtml.includes(bookTitle));

  // Checkout without Paystack keys must not pretend to charge.
  const order = await call(reader, "/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ bookId }),
  });
  const orderBody = await jsonBody(order);
  check("paid order is created in pending state", order.status === 201 && Boolean(orderBody.orderId));
  const pay = await call(reader, `/api/orders/${orderBody.orderId}/pay`, { method: "POST" });
  const payBody = await jsonBody(pay);
  check("checkout explains missing Paystack keys and does not charge", pay.status === 503 && payBody.configured === false, payBody.error || "");
  const checkoutPage = await call(reader, `/checkout/${orderBody.orderId}`);
  const checkoutHtml = await checkoutPage.text();
  check("checkout page does not expose an internal reference", !/bv_[a-z0-9]{6,}/i.test(checkoutHtml) && checkoutPage.status === 200);
  // Currency follows the country header the host sends (Vercel: x-vercel-ip-country).
  const orderIn = async (country) => {
    const res = await call(reader, "/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json", "x-vercel-ip-country": country },
      body: JSON.stringify({ bookId }),
    });
    return { status: res.status, body: await jsonBody(res) };
  };
  const ng = await orderIn("NG");
  check("Nigerian reader is charged in Naira", ng.body.currency === "NGN" && ng.body.chargeAmountKobo === 120000, JSON.stringify(ng.body));
  const us = await orderIn("US");
  check(
    "reader outside Africa is charged in USD, not Naira",
    us.status === 201 && us.body.currency === "USD" && us.body.chargeAmountKobo > 0 && us.body.chargeAmountKobo !== 120000,
    JSON.stringify(us.body),
  );
  const gh = await orderIn("GH");
  check("Ghanaian reader is charged in GHS", gh.body.currency === "GHS" && gh.body.chargeAmountKobo > 0, JSON.stringify(gh.body));
  const usCheckout = await call(reader, `/checkout/${us.body.orderId}`);
  const usCheckoutHtml = await usCheckout.text();
  check(
    "USD checkout shows the USD total and card only",
    usCheckoutHtml.includes("USD") && !usCheckoutHtml.includes(">OPay<"),
  );
  const ngCheckoutHtml = await (await call(reader, `/checkout/${ng.body.orderId}`)).text();
  check(
    "Naira checkout offers card, OPay, transfer and USSD",
    ["NGN", "OPay", "Bank transfer", "USSD"].every((word) => ngCheckoutHtml.includes(word)),
  );
  const manuscriptAccess = await call(reader, `/api/files/${await getManuscriptId(bookId, author)}`);
  check("unpaid reader cannot download the manuscript", [403, 404].includes(manuscriptAccess.status), `status ${manuscriptAccess.status}`);
  const callback = await call(reader, `/checkout/callback?reference=not_a_real_reference`);
  check("fake payment reference does not grant access", callback.status === 200 && !(await callback.text()).includes("Your book is ready"));

  // Library, reading list, progress and reviews for the seeded purchase.
  const seeded = new Jar();
  await call(seeded, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "reader@bookverse.app", password: "BookVerse2026!" }),
  });
  const library = await call(seeded, "/dashboard/library");
  check("seeded reader library shows a purchased book", (await library.text()).includes("The Salt Road"));
  const guestClub = await call(anonymous, "/clubs/the-reading-room");
  const guestClubHtml = await guestClub.text();
  const memberClub = await call(seeded, "/clubs/the-reading-room");
  const memberClubHtml = await memberClub.text();
  check(
    "club conversation stays member-only",
    guestClub.status === 200 && guestClubHtml.includes("Members only") && !guestClubHtml.includes("chapter nine will make you call your mother") && memberClubHtml.includes("chapter nine will make you call your mother"),
  );
  const review = await call(seeded, "/api/reviews", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ bookId: await getBookId("the-salt-road"), rating: 5, body: "A second reading confirms the review flow works end to end." }),
  });
  check("reader can review a book they own", review.status === 200);
  const progress = await call(seeded, "/api/progress", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ bookId: await getBookId("the-salt-road"), percent: 55, chapter: 1 }),
  });
  check("reading progress persists", progress.status === 200);
  const list = await call(seeded, "/api/library", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ bookId: await getBookId("dry-season-boys") }),
  });
  const listBody = await jsonBody(list);
  check("reading list toggles", list.status === 200 && typeof listBody.inList === "boolean");

  // Chat isolation: new conversations must not inherit old messages.
  const newChat = await call(reader, "/api/chat/conversations", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "New chat" }) });
  const firstConv = (await jsonBody(newChat)).conversation?.id;
  const newChat2 = await call(reader, "/api/chat/conversations", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  const secondConv = (await jsonBody(newChat2)).conversation?.id;
  check("new chats get separate ids", Boolean(firstConv) && Boolean(secondConv) && firstConv !== secondConv);
  const aiReply = await call(reader, `/api/chat/conversations/${firstConv}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ content: "Give me a book idea about a small bookshop." }),
  });
  const aiBody = await jsonBody(aiReply);
  check("missing Gemini key returns a clear error and no fake reply", aiReply.status === 503 && aiBody.code === "unconfigured" && !aiBody.assistant, aiBody.error || "");
  const convOne = await jsonBody(await call(reader, `/api/chat/conversations/${firstConv}`));
  const convTwo = await jsonBody(await call(reader, `/api/chat/conversations/${secondConv}`));
  check("message saved in its own conversation only", convOne.messages?.length === 1 && convTwo.messages?.length === 0);
  const rename = await call(reader, `/api/chat/conversations/${firstConv}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Bookshop idea" }) });
  check("chat can be renamed", rename.status === 200);
  const deleted = await call(reader, `/api/chat/conversations/${secondConv}`, { method: "DELETE" });
  check("chat can be deleted", deleted.status === 200);
  const otherUsersChat = await call(seeded, `/api/chat/conversations/${firstConv}`);
  check("another user cannot read someone else's chat", otherUsersChat.status === 403);

  // Studio designs.
  const design = await call(author, "/api/studio/designs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ templateId: "launch-noir" }) });
  const designId = (await jsonBody(design)).id;
  check("studio creates a design from a template", design.status === 201);
  const designData = {
    width: 1080,
    height: 1080,
    background: { type: "gradient", color: "#FAF4E8", from: "#3B2A1E", to: "#A9744F", angle: 120 },
    texture: "paper",
    elements: [{ id: "el_1", type: "text", x: 90, y: 120, w: 700, h: 200, rotation: 0, opacity: 1, text: "Saved by E2E", font: "display", size: 88, color: "#ffffff", align: "left", lineHeight: 1.1, letterSpacing: -1 }],
  };
  const saveDesign = await call(author, `/api/studio/designs/${designId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "E2E poster", data: designData }) });
  check("studio saves edited design data", saveDesign.status === 200);
  const otherDesignEdit = await call(reader, `/api/studio/designs/${designId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Hijacked" }) });
  check("another user cannot edit the design", otherDesignEdit.status === 403);
  const duplicate = await call(author, `/api/studio/designs/${designId}/duplicate`, { method: "POST" });
  const duplicateBody = await jsonBody(duplicate);
  check("studio duplicates a design", duplicate.status === 201 && duplicateBody.id !== designId);
  await call(author, `/api/studio/designs/${duplicateBody.id}`, { method: "DELETE" });

  // Planner.
  const campaign = {
    seed: 1,
    objective: "Test launch",
    goal: "Verify saving and editing",
    audience: { name: "Test reader", age: "25-40", location: "Online", interests: ["fiction"], pains: ["time"], places: ["Instagram"] },
    angles: [],
    durationDays: 7,
    startDate: "2026-02-01",
    calendar: [{ day: 1, date: "2026-02-01", channel: "Instagram", title: "Day one", hook: "Hook", caption: "Caption", hashtags: ["#Test"], cta: "Read", visual: "Cover" }],
    hashtags: ["#Test"],
    emails: [],
    countdown: [],
    engagement: [],
    assets: [],
    notes: "",
  };
  const plannerSave = await call(author, "/api/planner", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "E2E campaign", data: campaign }) });
  const campaignId = (await jsonBody(plannerSave)).id;
  check("planner saves a campaign", plannerSave.status === 201);
  campaign.objective = "Edited objective";
  const plannerEdit = await call(author, "/api/planner", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: campaignId, title: "E2E campaign edited", data: campaign }) });
  check("planner edits a saved campaign", plannerEdit.status === 200);
  const plannerDelete = await call(author, "/api/planner", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: campaignId }) });
  check("planner deletes a campaign", plannerDelete.status === 200);

  // Marketplace: listing -> proposal -> accept -> thread -> deliver -> complete.
  const listing = await call(author, "/api/services", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: `E2E editing ${unique}`, category: "Editing", description: "A complete test editing service with clear scope, two rounds and a report.", amount: "4000", delivery_days: 5 }),
  });
  const listingId = (await jsonBody(listing)).id;
  check("service listing can be created", listing.status === 201);
  const readerMarket = new Jar();
  await call(readerMarket, "/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: readerEmail, password }) });
  const proposal = await call(readerMarket, "/api/proposals", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ listingId, message: "I would like a structural edit for my 60k word literary novel. Deadline is three weeks.", amount: "4000" }),
  });
  const proposalId = (await jsonBody(proposal)).id;
  check("client sends a proposal", proposal.status === 201, (await jsonBody(proposal)).error || "");
  const accept = await call(author, `/api/proposals/${proposalId}/accept`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "accept" }) });
  const acceptBody = await jsonBody(accept);
  check("provider accepts the proposal and opens a thread", accept.status === 200 && Boolean(acceptBody.orderId) && Boolean(acceptBody.threadId), acceptBody.error || "");
  const acceptAgain = await call(author, `/api/proposals/${proposalId}/accept`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "accept" }) });
  check("a proposal cannot be accepted twice", acceptAgain.status >= 400 && acceptAgain.status < 500, `status ${acceptAgain.status}`);

  // Two simultaneous accepts must still produce exactly one winner.
  const raceProposal = await call(readerMarket, "/api/proposals", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ listingId, message: "A second brief for the race check. Same scope and same deadline.", amount: "4000" }),
  });
  const raceId = (await jsonBody(raceProposal)).id;
  const raceHeaders = { "content-type": "application/json" };
  const raceBody = JSON.stringify({ action: "accept" });
  const raceAccepts = await Promise.all([
    call(author, `/api/proposals/${raceId}/accept`, { method: "POST", headers: raceHeaders, body: raceBody }),
    call(author, `/api/proposals/${raceId}/accept`, { method: "POST", headers: raceHeaders, body: raceBody }),
  ]);
  const raceCodes = raceAccepts.map((res) => res.status);
  check(
    "simultaneous accepts create only one order",
    raceCodes.filter((code) => code === 200).length === 1 && raceCodes.filter((code) => code >= 400 && code < 500).length === 1,
    `statuses ${raceCodes.join(", ")}`,
  );
  const message = await call(readerMarket, "/api/messages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ threadId: acceptBody.threadId, body: "Thank you. The brief is in the shared doc." }) });
  check("client can message the provider", message.status === 201);
  const otherThread = await call(seeded, `/dashboard/messages/${acceptBody.threadId}`);
  check("unrelated user cannot read the message thread", otherThread.status === 404);
  const deliver = await call(author, `/api/service-orders/${acceptBody.orderId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "deliver" }) });
  check("provider marks the order delivered", deliver.status === 200);
  const complete = await call(readerMarket, `/api/service-orders/${acceptBody.orderId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "complete" }) });
  check("client completes the order", complete.status === 200);
  const earlyComplete = await call(readerMarket, `/api/service-orders/${acceptBody.orderId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "complete" }) });
  check("completed order cannot be completed twice", earlyComplete.status >= 400);

  // Logout.
  const logout = await call(reader, "/api/auth/logout", { method: "POST" });
  check("logout works", logout.status === 200);

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) {
    console.log("Failures:");
    for (const failure of failed) console.log(`- ${failure.name} ${failure.detail}`);
    process.exit(1);
  }
}

async function getBookId(slug) {
  const page = await fetch(`${BASE}/books/${slug}`);
  const html = await page.text();
  const match = html.match(/\/read\/([0-9a-f-]{36})/);
  if (!match) throw new Error(`Could not find book id for ${slug}`);
  return match[1];
}

async function getManuscriptId(bookId, authorJar) {
  const res = await call(authorJar, `/api/books/${bookId}`);
  const body = await res.json();
  if (!body.book?.manuscript_file_id) throw new Error("Owner API did not return the manuscript id");
  return body.book.manuscript_file_id;
}

main().catch((error) => {
  console.error("E2E crashed:", error);
  process.exit(1);
});
