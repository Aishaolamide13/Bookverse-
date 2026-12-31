"use client";

import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { campaignToText, generateCampaign, type CampaignData } from "@/lib/campaign";
import { relativeTime } from "@/lib/money";
import { buildPlannerPdf, dayPhase, pdfFileName } from "@/lib/exportPlanner";

type Book = { id: string; title: string; genre: string; price: string };
type Saved = { id: string; title: string; data: CampaignData; updated_at: string; book_id: string | null };

const OBJECTIVES = [
  "Sell 150 copies in the first 30 days",
  "Get 500 free-sample reads this month",
  "Fill a 30-person launch event in my city",
  "Grow my reader email list by 200",
  "Get 25 honest reader reviews on BookVerse",
];

export function PlannerClient({ authorName, books, saved }: { authorName: string; books: Book[]; saved: Saved[] }) {
  const [library, setLibrary] = useState(saved);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [campaign, setCampaign] = useState<CampaignData | null>(null);
  const [title, setTitle] = useState("");
  const [bookId, setBookId] = useState(books[0]?.id ?? "");
  const [customTitle, setCustomTitle] = useState("");
  const [objective, setObjective] = useState(OBJECTIVES[0]);
  const [duration, setDuration] = useState(14);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [tab, setTab] = useState<"strategy" | "calendar" | "emails" | "extras">("strategy");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [dirty, setDirty] = useState(false);
  const [calView, setCalView] = useState<"carousel" | "table">("carousel");
  const [calIndex, setCalIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const book = useMemo(() => books.find((b) => b.id === bookId), [books, bookId]);
  const bookTitle = customTitle.trim() || book?.title || "Your book";

  function generate(regenerate = false) {
    const data = generateCampaign({
      bookTitle,
      author: authorName,
      genre: book?.genre ?? "Literary Fiction",
      price: book?.price,
      objective,
      durationDays: duration,
      startDate,
      seed: regenerate ? Date.now() : undefined,
    });
    setCampaign(data);
    if (!regenerate || !title) setTitle(`${bookTitle} — ${objective.split(" ").slice(0, 5).join(" ")}`);
    setCampaignId(regenerate ? campaignId : null);
    setDirty(true);
    setNote(regenerate ? "Regenerated with a fresh angle." : "Campaign generated. Edit anything below.");
    setTab("strategy");
  }

  function update(patch: Partial<CampaignData>) {
    if (!campaign) return;
    setCampaign({ ...campaign, ...patch });
    setDirty(true);
    setNote("");
  }

  function updateDay(index: number, patch: Partial<CampaignData["calendar"][number]>) {
    if (!campaign) return;
    const calendar = campaign.calendar.map((day, i) => (i === index ? { ...day, ...patch } : day));
    update({ calendar });
  }

  function updateEmail(index: number, patch: Partial<CampaignData["emails"][number]>) {
    if (!campaign) return;
    update({ emails: campaign.emails.map((email, i) => (i === index ? { ...email, ...patch } : email)) });
  }

  async function save() {
    if (!campaign || busy) return;
    setBusy("save");
    setError("");
    try {
      const res = await fetch("/api/planner", {
        method: campaignId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: campaignId, title: title || `${bookTitle} campaign`, data: campaign, bookId: bookId || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the campaign.");
      const id = campaignId ?? data.id;
      setCampaignId(id);
      setLibrary((current) => {
        const entry: Saved = { id, title: title || `${bookTitle} campaign`, data: campaign, updated_at: new Date().toISOString(), book_id: bookId || null };
        return [entry, ...current.filter((c) => c.id !== id)];
      });
      setDirty(false);
      setNote("Saved to your campaigns.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the campaign.");
    } finally {
      setBusy("");
    }
  }

  async function remove(id: string) {
    setBusy(id);
    try {
      const res = await fetch("/api/planner", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setLibrary((current) => current.filter((c) => c.id !== id));
        if (campaignId === id) {
          setCampaignId(null);
          setCampaign(null);
          setTitle("");
        }
      }
    } finally {
      setBusy("");
    }
  }

  function open(savedCampaign: Saved) {
    setCampaign(savedCampaign.data);
    setCampaignId(savedCampaign.id);
    setTitle(savedCampaign.title);
    setBookId(savedCampaign.book_id ?? "");
    setCustomTitle("");
    setDirty(false);
    setNote("Opened a saved campaign.");
    setTab("strategy");
  }

  async function copyAll() {
    if (!campaign) return;
    try {
      await navigator.clipboard.writeText(campaignToText(campaign, bookTitle));
      setNote("Full campaign copied to the clipboard.");
    } catch {
      setError("Your browser blocked clipboard access. Use Export instead.");
    }
  }

  function goDay(index: number) {
    if (!campaign) return;
    const next = Math.max(0, Math.min(campaign.calendar.length - 1, index));
    setCalIndex(next);
    const node = carouselRef.current?.children[next] as HTMLElement | undefined;
    node?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }

  function selectDay(index: number) {
    setCalIndex(index);
  }

  function calendarPdf() {
    if (!campaign) return null;
    return buildPlannerPdf(campaign, title || `${bookTitle} campaign`, bookTitle);
  }

  function viewPdf() {
    const doc = calendarPdf();
    if (!doc) return;
    const url = doc.output("bloburl") as unknown as string;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function downloadPdf() {
    const doc = calendarPdf();
    if (!doc) return;
    doc.save(pdfFileName(title || bookTitle));
    setNote("Calendar PDF downloaded.");
  }

  function exportText() {
    if (!campaign) return;
    const blob = new Blob([campaignToText(campaign, bookTitle)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(title || "bookverse-campaign").replace(/[^a-z0-9-_ ]/gi, "").trim()}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  return (
    <>
      <div className="main-head" style={{ marginBottom: 18 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>BookVerse Creative</div>
          <h1>Marketing planner</h1>
          <p className="muted" style={{ marginTop: 6 }}>A full, editable campaign — reader profile, angles, calendar, emails and launch beats.</p>
        </div>
        <span className="tag"><Icon name="sparkles" size={12} /> Works without any setup</span>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 280px", gap: 18, alignItems: "start" }}>
        <div className="stack" style={{ gap: 16 }}>
          <div className="card card-pad stack" style={{ gap: 12 }}>
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="field">
                <label className="label" htmlFor="planner-book">Book</label>
                <select
                  id="planner-book"
                  className="select"
                  value={bookId}
                  onChange={(e) => { setBookId(e.target.value); setCustomTitle(""); }}
                >
                  <option value="">A book not on BookVerse yet</option>
                  {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="planner-custom">Or type a title</label>
                <input id="planner-custom" className="input" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="Working title" maxLength={140} />
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="planner-objective">Objective</label>
              <input id="planner-objective" className="input" value={objective} onChange={(e) => setObjective(e.target.value)} maxLength={200} list="objectives" />
              <datalist id="objectives">{OBJECTIVES.map((o) => <option key={o} value={o} />)}</datalist>
            </div>
            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="label" htmlFor="planner-days">Days</label>
                <input id="planner-days" className="input" type="number" min={7} max={30} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
              </div>
              <div className="field">
                <label className="label" htmlFor="planner-start">Starts</label>
                <input id="planner-start" className="input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
            </div>
            <button className="btn" style={{ alignSelf: "flex-start", marginTop: 2 }} onClick={() => generate(false)}><Icon name="sparkles" size={15} /> Generate campaign</button>
            {books.length === 0 && (
              <p className="hint">No book on your shelf yet. Type a title and plan the launch before you publish.</p>
            )}
          </div>

          {!campaign ? (
            <div className="card card-lg" style={{ textAlign: "center", padding: 44 }}>
              <div className="row" style={{ justifyContent: "center" }}><Mascot size={72} mood="think" /></div>
              <h2 style={{ fontSize: 28, marginTop: 10 }}>Plan the whole launch in one sitting.</h2>
              <p className="muted small" style={{ maxWidth: 460, margin: "8px auto 0" }}>
                The planner writes a complete campaign you own: audience, angles, day-by-day content, hooks, captions, hashtags, CTAs,
                visual ideas, three emails, countdown posts and engagement prompts. Edit every word.
              </p>
            </div>
          ) : (
            <div className="card card-pad">
              <div className="spread wrap" style={{ gap: 10, marginBottom: 14 }}>
                <input
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
                  className="serif"
                  style={{ border: 0, background: "transparent", fontSize: 25, flex: 1, minWidth: 220, padding: 0 }}
                  aria-label="Campaign title"
                  maxLength={140}
                />
                <div className="row wrap" style={{ gap: 6 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => generate(true)}><Icon name="refresh" size={13} /> Regenerate</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => void copyAll()}><Icon name="copy" size={13} /> Copy all</button>
                  <button className="btn btn-ghost btn-sm" onClick={exportText}><Icon name="download" size={13} /> Export .txt</button>
                  <button className="btn btn-sm" onClick={() => void save()} disabled={busy === "save"}>
                    {busy === "save" ? "Saving…" : campaignId ? "Save changes" : "Save campaign"}
                  </button>
                </div>
              </div>
              {(note || dirty) && <div className="hint" style={{ marginBottom: 10 }}>{note || "Unsaved changes."}</div>}
              {error && <div className="notice notice-bad" style={{ marginBottom: 10 }}>{error}</div>}

              <div className="pill-tabs" style={{ marginBottom: 16 }}>
                {(["strategy", "calendar", "emails", "extras"] as const).map((t) => (
                  <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)} style={{ textTransform: "capitalize" }}>{t}</button>
                ))}
              </div>

              {tab === "strategy" && (
                <div className="stack" style={{ gap: 16 }}>
                  <div className="grid grid-2" style={{ gap: 12 }}>
                    <div className="field">
                      <label className="label">Objective</label>
                      <input className="input" value={campaign.objective} onChange={(e) => update({ objective: e.target.value })} maxLength={200} />
                    </div>
                    <div className="field">
                      <label className="label">North-star goal</label>
                      <textarea className="textarea" rows={2} value={campaign.goal} onChange={(e) => update({ goal: e.target.value })} maxLength={600} />
                    </div>
                  </div>

                  <div className="soft" style={{ padding: 14 }}>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>Target reader</div>
                    <div className="grid grid-3" style={{ gap: 10 }}>
                      {(["name", "age", "location"] as const).map((field) => (
                        <div className="field" key={field}>
                          <span className="label" style={{ textTransform: "capitalize" }}>{field}</span>
                          <input className="input" value={campaign.audience[field]} onChange={(e) => update({ audience: { ...campaign.audience, [field]: e.target.value } })} maxLength={120} />
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-3" style={{ gap: 10, marginTop: 10 }}>
                      {(["interests", "pains", "places"] as const).map((field) => (
                        <div className="field" key={field}>
                          <span className="label" style={{ textTransform: "capitalize" }}>{field} <span className="muted">(one per line)</span></span>
                          <textarea className="textarea" rows={4} value={campaign.audience[field].join("\n")} onChange={(e) => update({ audience: { ...campaign.audience, [field]: e.target.value.split("\n").filter(Boolean) } })} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>Angles</div>
                    <div className="stack" style={{ gap: 10 }}>
                      {campaign.angles.map((angle, i) => (
                        <div key={i} className="soft" style={{ padding: 12 }}>
                          <input className="input" value={angle.title} onChange={(e) => update({ angles: campaign.angles.map((a, j) => (j === i ? { ...a, title: e.target.value } : a)) })} style={{ fontWeight: 600, marginBottom: 6 }} maxLength={120} />
                          <input className="input" value={angle.hook} onChange={(e) => update({ angles: campaign.angles.map((a, j) => (j === i ? { ...a, hook: e.target.value } : a)) })} style={{ marginBottom: 6 }} maxLength={240} />
                          <textarea className="textarea" rows={2} value={angle.why} onChange={(e) => update({ angles: campaign.angles.map((a, j) => (j === i ? { ...a, why: e.target.value } : a)) })} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-2" style={{ gap: 12 }}>
                    <div className="field">
                      <label className="label">Hashtags <span className="muted">(comma separated)</span></label>
                      <textarea className="textarea" rows={3} value={campaign.hashtags.join(", ")} onChange={(e) => update({ hashtags: e.target.value.split(",").map((h) => h.trim()).filter(Boolean) })} />
                    </div>
                    <div className="field">
                      <label className="label">Working notes</label>
                      <textarea className="textarea" rows={3} value={campaign.notes} onChange={(e) => update({ notes: e.target.value })} maxLength={1200} />
                    </div>
                  </div>
                </div>
              )}

              {tab === "calendar" && (
                <div className="stack" style={{ gap: 12 }}>
                  <div className="spread wrap" style={{ gap: 10 }}>
                    <p className="hint" style={{ margin: 0 }}>{campaign.calendar.length} days · starts {campaign.startDate}. Tap a card to edit that day. Keep every claim true.</p>
                    <div className="row wrap" style={{ gap: 6 }}>
                      <div className="pill-tabs">
                        <button className={calView === "carousel" ? "active" : ""} onClick={() => setCalView("carousel")}>Cards</button>
                        <button className={calView === "table" ? "active" : ""} onClick={() => setCalView("table")}>Table</button>
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={viewPdf}><Icon name="eye" size={13} /> View PDF</button>
                      <button className="btn btn-sm" onClick={downloadPdf}><Icon name="download" size={13} /> Download PDF</button>
                    </div>
                  </div>

                  {calView === "carousel" ? (
                    <>
                      <div className="cal-carousel-wrap">
                        <button type="button" className="cal-arrow" onClick={() => goDay(calIndex - 1)} disabled={calIndex <= 0} aria-label="Previous day">
                          <Icon name="chevron" size={18} style={{ transform: "rotate(180deg)" }} />
                        </button>
                        <div className="cal-carousel" ref={carouselRef}>
                          {campaign.calendar.map((day, i) => {
                            const phase = dayPhase(day.day, campaign.calendar.length);
                            const active = i === Math.min(calIndex, campaign.calendar.length - 1);
                            return (
                              <button
                                type="button"
                                key={day.day}
                                className={`cal-card cal-${phase} ${active ? "active" : ""}`}
                                onClick={() => selectDay(i)}
                                aria-pressed={active}
                              >
                                <span className="cal-card-top"><b>Day {day.day}</b><span>{day.date}</span></span>
                                <span className="cal-chip">{day.channel}</span>
                                <span className="cal-card-title">{day.title}</span>
                                <span className="cal-card-hook">{day.hook}</span>
                                <span className="cal-card-foot"><span>{phase === "tease" ? "Tease" : phase === "launch" ? "Launch" : "Sustain"}</span><Icon name="arrow" size={14} /></span>
                              </button>
                            );
                          })}
                        </div>
                        <button type="button" className="cal-arrow" onClick={() => goDay(calIndex + 1)} disabled={calIndex >= campaign.calendar.length - 1} aria-label="Next day">
                          <Icon name="chevron" size={18} />
                        </button>
                      </div>
                      <div className="cal-dots" aria-hidden="true">
                        {campaign.calendar.map((d, i) => (
                          <span key={d.day} className={`cal-dot ${i === Math.min(calIndex, campaign.calendar.length - 1) ? "active" : ""}`} />
                        ))}
                      </div>
                      {campaign.calendar[Math.min(calIndex, campaign.calendar.length - 1)] && (() => {
                        const i = Math.min(calIndex, campaign.calendar.length - 1);
                        const day = campaign.calendar[i];
                        const phase = dayPhase(day.day, campaign.calendar.length);
                        return (
                          <div className="soft stack" style={{ padding: 14, gap: 8 }}>
                            <div className="spread wrap" style={{ gap: 8 }}>
                              <b className="small">Edit day {day.day} · {day.date}</b>
                              <span className={`tag cal-tag-${phase}`}>{phase === "tease" ? "Tease" : phase === "launch" ? "Launch" : "Sustain"}</span>
                            </div>
                            <div className="grid grid-2" style={{ gap: 8 }}>
                              <div className="field"><span className="tiny muted">CHANNEL</span><input className="input" value={day.channel} onChange={(e) => updateDay(i, { channel: e.target.value })} /></div>
                              <div className="field"><span className="tiny muted">TITLE</span><input className="input" value={day.title} onChange={(e) => updateDay(i, { title: e.target.value })} /></div>
                            </div>
                            <div className="field"><span className="tiny muted">HOOK</span><input className="input" value={day.hook} onChange={(e) => updateDay(i, { hook: e.target.value })} /></div>
                            <div className="field"><span className="tiny muted">CAPTION</span><textarea className="textarea" rows={3} value={day.caption} onChange={(e) => updateDay(i, { caption: e.target.value })} /></div>
                            <div className="grid grid-2" style={{ gap: 8 }}>
                              <div className="field"><span className="tiny muted">CALL TO ACTION</span><input className="input" value={day.cta} onChange={(e) => updateDay(i, { cta: e.target.value })} /></div>
                              <div className="field"><span className="tiny muted">VISUAL CONCEPT</span><input className="input" value={day.visual} onChange={(e) => updateDay(i, { visual: e.target.value })} /></div>
                            </div>
                            <div className="field"><span className="tiny muted">HASHTAGS (COMMA SEPARATED)</span><input className="input" value={day.hashtags.join(", ")} onChange={(e) => updateDay(i, { hashtags: e.target.value.split(",").map((h) => h.trim()).filter(Boolean) })} /></div>
                            <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => goDay(i - 1)} disabled={i <= 0}>Previous day</button>
                              <span className="tiny muted">Day {day.day} of {campaign.calendar.length}</span>
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => goDay(i + 1)} disabled={i >= campaign.calendar.length - 1}>Next day</button>
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    <div className="cal-table-wrap">
                      <table className="cal-table">
                        <thead>
                          <tr>
                            <th>Day</th>
                            <th>Date</th>
                            <th>Channel</th>
                            <th>Post</th>
                            <th>Hook</th>
                            <th>Call to action</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {campaign.calendar.map((day, i) => {
                            const phase = dayPhase(day.day, campaign.calendar.length);
                            return (
                              <tr key={day.day} className={`cal-row-${phase}`}>
                                <td><b>{day.day}</b></td>
                                <td>{day.date}</td>
                                <td>{day.channel}</td>
                                <td>{day.title}</td>
                                <td>{day.hook}</td>
                                <td>{day.cta}</td>
                                <td>
                                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { selectDay(i); setCalView("carousel"); }}>Edit</button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {tab === "emails" && (
                <div className="stack" style={{ gap: 14 }}>
                  {campaign.emails.map((email, i) => (
                    <div key={i} className="soft" style={{ padding: 14 }}>
                      <div className="eyebrow" style={{ marginBottom: 8 }}>Email {i + 1}</div>
                      <div className="field" style={{ marginBottom: 8 }}>
                        <span className="tiny muted">SUBJECT</span>
                        <input className="input" value={email.subject} onChange={(e) => updateEmail(i, { subject: e.target.value })} maxLength={160} />
                      </div>
                      <div className="field" style={{ marginBottom: 8 }}>
                        <span className="tiny muted">PREHEADER</span>
                        <input className="input" value={email.preheader} onChange={(e) => updateEmail(i, { preheader: e.target.value })} maxLength={200} />
                      </div>
                      <div className="field">
                        <span className="tiny muted">BODY</span>
                        <textarea className="textarea" rows={8} value={email.body} onChange={(e) => updateEmail(i, { body: e.target.value })} />
                      </div>
                    </div>
                  ))}
                  <p className="hint">Replace {"{SAMPLE_LINK}"} and {"{ORDER_LINK}"} with your real BookVerse links before sending.</p>
                </div>
              )}

              {tab === "extras" && (
                <div className="stack" style={{ gap: 12 }}>
                  {([
                    ["countdown", "Launch countdown"],
                    ["engagement", "Engagement ideas"],
                    ["assets", "Promotional graphics to make"],
                  ] as const).map(([key, label]) => (
                    <div className="field" key={key}>
                      <label className="label">{label} <span className="muted">(one per line)</span></label>
                      <textarea
                        className="textarea"
                        rows={6}
                        value={campaign[key].join("\n")}
                        onChange={(e) => update({ [key]: e.target.value.split("\n").filter(Boolean) } as Partial<CampaignData>)}
                      />
                    </div>
                  ))}
                  <p className="hint">Make the graphics in the Creative Studio: launch poster, quote tiles, countdown set, testimonial and email header.</p>
                  <a href="/dashboard/studio" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }}><Icon name="studio" size={14} /> Open the Studio</a>
                </div>
              )}
            </div>
          )}
        </div>

        <aside className="stack" style={{ gap: 14 }}>
          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 8 }}>
              <h2 style={{ fontSize: 20 }}>Saved campaigns</h2>
              <span className="tiny muted">{library.length}</span>
            </div>
            {library.length === 0 ? (
              <p className="small muted">No saved campaigns yet. Generate one and press Save.</p>
            ) : (
              <div className="stack" style={{ gap: 9 }}>
                {library.map((item) => (
                  <div key={item.id} style={{ borderBottom: "1px solid #f0e5d6", paddingBottom: 8 }}>
                    <button onClick={() => open(item)} style={{ border: 0, background: "transparent", textAlign: "left", padding: 0, width: "100%" }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{item.title}</div>
                      <div className="tiny muted">{item.data.durationDays} days · {relativeTime(item.updated_at)}</div>
                    </button>
                    <div className="row" style={{ gap: 4, marginTop: 4 }}>
                      <button className="btn btn-ghost btn-sm" style={{ padding: "3px 8px", fontSize: 10.5 }} onClick={() => open(item)}>Open</button>
                      <button className="icon-btn" style={{ width: 26, height: 26 }} onClick={() => void remove(item.id)} disabled={busy === item.id} aria-label="Delete campaign">
                        <Icon name="trash" size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="soft" style={{ padding: 14 }}>
            <div className="row" style={{ gap: 8, marginBottom: 6 }}><Mascot size={34} mood="happy" /><b className="small">Make it real</b></div>
            <p className="tiny muted">
              Post at 7–9pm WAT. Batch visuals in the Studio. Track sample opens and orders on your book page. Only claim numbers you can verify.
            </p>
          </div>
          <div className="card card-pad">
            <div className="eyebrow" style={{ marginBottom: 6 }}>Need sharper copy?</div>
            <p className="tiny muted" style={{ marginBottom: 10 }}>Ask Mimo to rewrite hooks, captions or emails in your voice. The assistant is included in your account.</p>
            <a href="/dashboard/chat" className="btn btn-ghost btn-sm btn-block">Open Mimo</a>
          </div>
        </aside>
      </div>
    </>
  );
}
