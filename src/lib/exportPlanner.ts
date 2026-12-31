import { jsPDF } from "jspdf";
import type { CampaignData, CampaignDay } from "./campaign";

type Phase = "tease" | "launch" | "sustain";

export function dayPhase(day: number, total: number): Phase {
  if (day <= Math.ceil(total * 0.3)) return "tease";
  if (day <= Math.ceil(total * 0.6)) return "launch";
  return "sustain";
}

const PHASE_STYLE: Record<Phase, { label: string; tint: [number, number, number]; ink: [number, number, number]; strong: [number, number, number] }> = {
  tease: { label: "Tease", tint: [250, 241, 226], ink: [90, 66, 38], strong: [184, 137, 75] },
  launch: { label: "Launch", tint: [247, 233, 236], ink: [94, 32, 44], strong: [120, 46, 57] },
  sustain: { label: "Sustain", tint: [231, 239, 234], ink: [30, 58, 50], strong: [38, 60, 54] },
};

/** Builds a landscape A4 PDF with the campaign calendar in a coloured table. */
export function buildPlannerPdf(campaign: CampaignData, title: string, bookTitle: string): jsPDF {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 10;

  const header = () => {
    doc.setFillColor(75, 48, 40);
    doc.rect(0, 0, pageW, 24, "F");
    doc.setFillColor(198, 154, 97);
    doc.rect(0, 24, pageW, 1.4, "F");
    doc.setTextColor(251, 246, 238);
    doc.setFont("times", "bold");
    doc.setFontSize(15);
    doc.text("Content calendar", margin, 11.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(232, 210, 180);
    doc.text(`${bookTitle} — ${title}`.slice(0, 120), margin, 18);
    doc.text(`${campaign.calendar.length} days · starts ${campaign.startDate}`, pageW - margin, 18, { align: "right" });
  };

  const footer = (page: number) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(122, 106, 96);
    doc.text(`BookVerse marketing planner · ${campaign.objective}`.slice(0, 130), margin, pageH - 5);
    doc.text(`Page ${page}`, pageW - margin, pageH - 5, { align: "right" });
  };

  header();
  let page = 1;
  let y = 33;

  doc.setTextColor(75, 48, 40);
  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.text("Day-by-day plan", margin, y);
  y += 4;

  // Legend
  let lx = margin;
  (Object.keys(PHASE_STYLE) as Phase[]).forEach((phase) => {
    const style = PHASE_STYLE[phase];
    doc.setFillColor(...style.tint);
    doc.roundedRect(lx, y, 22, 5.4, 1.4, 1.4, "F");
    doc.setTextColor(...style.ink);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text(style.label, lx + 11, y + 3.7, { align: "center" });
    lx += 26;
  });
  y += 10;

  const columns: { label: string; width: number }[] = [
    { label: "Day", width: 10 },
    { label: "Date", width: 20 },
    { label: "Channel", width: 24 },
    { label: "Post", width: 42 },
    { label: "Hook", width: 58 },
    { label: "Caption", width: 68 },
    { label: "Call to action", width: 28 },
    { label: "Visual idea", width: 31 },
  ];
  const totalWidth = columns.reduce((s, c) => s + c.width, 0);

  const tableHead = () => {
    doc.setFillColor(59, 42, 30);
    doc.rect(margin, y, totalWidth, 7, "F");
    doc.setTextColor(251, 246, 238);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    let x = margin;
    for (const col of columns) {
      doc.text(col.label, x + 1.6, y + 4.6);
      x += col.width;
    }
    y += 7;
  };
  tableHead();

  const drawRow = (index: number, day: CampaignDay) => {
    const style = PHASE_STYLE[dayPhase(day.day, campaign.calendar.length)];
    const cells = [
      String(day.day),
      day.date,
      day.channel,
      day.title,
      day.hook,
      day.caption,
      day.cta,
      day.visual,
    ];
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.9);
    const wrapped = cells.map((text, i) => doc.splitTextToSize(String(text || ""), columns[i].width - 3.2) as string[]);
    const lineH = 3.05;
    const maxLines = Math.max(...wrapped.map((w) => w.length), 1);
    const rowH = Math.max(9, maxLines * lineH + 3.4);

    if (y + rowH > pageH - 10) {
      footer(page);
      doc.addPage();
      page += 1;
      header();
      y = 33;
      tableHead();
    }
    if (index % 2 === 0) {
      doc.setFillColor(...style.tint);
      doc.rect(margin, y, totalWidth, rowH, "F");
    } else {
      doc.setFillColor(255, 253, 248);
      doc.rect(margin, y, totalWidth, rowH, "F");
    }
    doc.setFillColor(...style.strong);
    doc.rect(margin, y, 1.4, rowH, "F");

    let x = margin;
    wrapped.forEach((lines, i) => {
      const isDay = i === 0;
      doc.setFont("helvetica", isDay ? "bold" : "normal");
      doc.setTextColor(...style.ink);
      lines.forEach((line, li) => {
        doc.text(line, x + 2.2, y + 4.2 + li * lineH);
      });
      x += columns[i].width;
    });
    doc.setDrawColor(230, 217, 201);
    doc.setLineWidth(0.15);
    doc.line(margin, y + rowH, margin + totalWidth, y + rowH);
    y += rowH;
  };

  campaign.calendar.forEach((day, i) => drawRow(i, day));

  // Footer summary block on the last page
  if (y + 26 > pageH - 10) {
    footer(page);
    doc.addPage();
    page += 1;
    header();
    y = 33;
  }
  y += 6;
  doc.setDrawColor(198, 154, 97);
  doc.line(margin, y, margin + totalWidth, y);
  y += 7;
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.setTextColor(75, 48, 40);
  doc.text("Objective", margin, y);
  y += 5.4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(60, 46, 34);
  const objective = doc.splitTextToSize(campaign.objective || "", totalWidth) as string[];
  doc.text(objective, margin, y);
  y += objective.length * 4 + 4;
  doc.setFontSize(8);
  doc.setTextColor(122, 106, 96);
  const note = doc.splitTextToSize(campaign.notes || "", totalWidth) as string[];
  doc.text(note, margin, y);

  footer(page);
  return doc;
}

export function pdfFileName(title: string): string {
  const clean = (title || "bookverse-campaign").replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\s+/g, "-") || "bookverse-campaign";
  return `${clean}.pdf`;
}
