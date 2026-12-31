export type ElementType = "text" | "image" | "shape" | "sticker" | "frame";

export type DesignElement = {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  text?: string;
  font?: "display" | "body";
  size?: number;
  weight?: number;
  color?: string;
  align?: "left" | "center" | "right";
  letterSpacing?: number;
  lineHeight?: number;
  src?: string;
  fit?: "cover" | "contain";
  zoom?: number;
  radius?: number;
  shape?: "rect" | "ellipse" | "line";
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  emoji?: string;
  shadow?: boolean;
  locked?: boolean;
};

export type DesignData = {
  width: number;
  height: number;
  background: { type: "color" | "gradient"; color: string; from: string; to: string; angle: number };
  texture: "none" | "paper" | "grain" | "linen";
  elements: DesignElement[];
};

export type StudioTemplate = {
  id: string;
  name: string;
  category: string;
  data: DesignData;
};

export const SIZES = {
  square: { width: 1080, height: 1080 },
  portrait: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const;

let seq = 0;
export const elId = () => `el_${Date.now().toString(36)}_${(seq++).toString(36)}`;

const base = (
  width: number,
  height: number,
  from: string,
  to: string,
  angle: number,
  texture: DesignData["texture"] = "paper",
): DesignData => ({
  width,
  height,
  background: { type: "gradient", color: "#F4EBDD", from, to, angle },
  texture,
  elements: [],
});

const text = (partial: Partial<DesignElement> & { text: string; x: number; y: number; w: number; h: number }): DesignElement => ({
  id: elId(),
  type: "text",
  rotation: 0,
  opacity: 1,
  font: "display",
  size: 64,
  weight: 500,
  color: "#3B2A1D",
  align: "left",
  lineHeight: 1.1,
  letterSpacing: -1,
  ...partial,
});

const box = (partial: Partial<DesignElement> & { x: number; y: number; w: number; h: number }): DesignElement => ({
  id: elId(),
  type: "shape",
  shape: "rect",
  rotation: 0,
  opacity: 1,
  fill: "#3B2A1D",
  radius: 0,
  ...partial,
});

const img = (partial: Partial<DesignElement> & { x: number; y: number; w: number; h: number }): DesignElement => ({
  id: elId(),
  type: "image",
  rotation: 0,
  opacity: 1,
  fit: "cover",
  radius: 8,
  ...partial,
});

const sticker = (emoji: string, x: number, y: number, size = 96): DesignElement => ({
  id: elId(),
  type: "sticker",
  emoji,
  x,
  y,
  w: size,
  h: size,
  rotation: 0,
  opacity: 1,
});

const frame = (x: number, y: number, w: number, h: number, color = "#3B2A1D"): DesignElement => ({
  id: elId(),
  type: "frame",
  x,
  y,
  w,
  h,
  rotation: 0,
  opacity: 1,
  stroke: color,
  strokeWidth: 3,
  radius: 4,
});

const sq = SIZES.square;
const pt = SIZES.portrait;
const st = SIZES.story;

export const TEMPLATES: StudioTemplate[] = [
  {
    id: "launch-noir",
    name: "Launch — Midnight Edition",
    category: "Book launch",
    data: {
      ...base(sq.width, sq.height, "#2A211B", "#4A382B", 145, "grain"),
      elements: [
        img({ src: "/img/pen-books.jpg", x: 0, y: 0, w: 1080, h: 1080, opacity: 0.28, radius: 0 }),
        text({ text: "NEW FROM THE DESK OF", x: 90, y: 100, w: 600, h: 34, size: 26, weight: 600, color: "#E9D9BE", letterSpacing: 5, font: "body" }),
        box({ x: 90, y: 150, w: 90, h: 2, fill: "#C9A578" }),
        text({ text: "The book that\nwill keep you\nup till dawn.", x: 90, y: 200, w: 780, h: 400, size: 92, lineHeight: 0.98, color: "#FAF3E6" }),
        img({ x: 690, y: 600, w: 300, h: 400, radius: 10, shadow: true }),
        text({ text: "Your Name", x: 90, y: 880, w: 500, h: 44, size: 34, color: "#E9D9BE" }),
        text({ text: "Out now, everywhere books are loved.", x: 90, y: 935, w: 560, h: 32, size: 24, font: "body", color: "#CDBBA2" }),
        sticker("🌙", 930, 130, 92),
      ],
    },
  },
  {
    id: "preorder-cream",
    name: "Preorder — Cream Atelier",
    category: "Preorder",
    data: {
      ...base(sq.width, sq.height, "#F6EEE1", "#EADCC7", 120, "linen"),
      elements: [
        frame(50, 50, 980, 980, "#B79B77"),
        text({ text: "PREORDER OPEN", x: 120, y: 120, w: 500, h: 32, size: 26, font: "body", weight: 700, letterSpacing: 4, color: "#8A5E3B" }),
        text({ text: "A story steeped\nin harmattan\ndust and hope.", x: 120, y: 210, w: 620, h: 330, size: 88, lineHeight: 1, color: "#3B2A1D" }),
        img({ x: 120, y: 600, w: 260, h: 350, radius: 6, shadow: true }),
        text({ text: "Available 12 March\nSigned copies limited.", x: 430, y: 660, w: 400, h: 110, size: 34, font: "body", color: "#5A4433", lineHeight: 1.45 }),
        text({ text: "Reserve yours →", x: 430, y: 820, w: 360, h: 44, size: 30, font: "body", weight: 700, color: "#8A5E3B" }),
        sticker("📚", 830, 850, 120),
      ],
    },
  },
  {
    id: "quote-large",
    name: "Book Quote — Warm Paper",
    category: "Book quote",
    data: {
      ...base(pt.width, pt.height, "#FAF4E8", "#EFE1CC", 90, "paper"),
      elements: [
        text({ text: "“", x: 90, y: 120, w: 200, h: 160, size: 220, color: "#D8B98F", lineHeight: 0.7 }),
        text({ text: "We carry our\nmothers in the\nway we salt\nour soup.", x: 110, y: 340, w: 860, h: 560, size: 88, lineHeight: 1.06, color: "#3B2A1D" }),
        box({ x: 110, y: 960, w: 70, h: 3, fill: "#8A5E3B" }),
        text({ text: "The Salt Road · Chapter 3", x: 110, y: 1000, w: 700, h: 40, size: 30, font: "body", color: "#7A5C44" }),
        text({ text: "Your Name", x: 110, y: 1120, w: 500, h: 36, size: 26, font: "body", weight: 700, letterSpacing: 3, color: "#8A5E3B" }),
        sticker("🍂", 860, 1180, 110),
        frame(55, 55, 970, 1240, "#D9C4A5"),
      ],
    },
  },
  {
    id: "review-testimonial",
    name: "Reader Testimonial",
    category: "Reader testimonial",
    data: {
      ...base(sq.width, sq.height, "#3E2E24", "#6B4E3A", 160, "grain"),
      elements: [
        img({ src: "/img/reading-nook.jpg", x: 0, y: 0, w: 1080, h: 460, opacity: 0.5, radius: 0 }),
        text({ text: "★★★★★", x: 90, y: 470, w: 400, h: 50, size: 40, color: "#EBCB95", letterSpacing: 4 }),
        text({ text: "“I finished it in one\nsitting and called my\nsister immediately.”", x: 90, y: 560, w: 880, h: 240, size: 62, lineHeight: 1.15, color: "#FBF4E7" }),
        box({ x: 90, y: 860, w: 60, h: 3, fill: "#E0BE8C" }),
        text({ text: "Ada N. · Reader", x: 90, y: 890, w: 500, h: 36, size: 28, font: "body", color: "#DCC7AB" }),
        text({ text: "Your Name", x: 90, y: 960, w: 500, h: 30, size: 24, font: "body", letterSpacing: 3, color: "#C3A885" }),
        sticker("💬", 880, 900, 100),
      ],
    },
  },
  {
    id: "character-intro",
    name: "Character Introduction",
    category: "Character intro",
    data: {
      ...base(pt.width, pt.height, "#EFE3D0", "#DCC9AE", 135, "linen"),
      elements: [
        img({ x: 90, y: 90, w: 900, h: 640, radius: 12, shadow: true }),
        text({ text: "MEET", x: 90, y: 780, w: 200, h: 28, size: 24, font: "body", letterSpacing: 6, weight: 700, color: "#8A5E3B" }),
        text({ text: "Ifeoma\nAdeyemi", x: 90, y: 820, w: 700, h: 190, size: 100, lineHeight: 0.95 }),
        text({ text: "Botanist. Eldest daughter. Keeper of a secret\nthat could burn her family's name to ash.", x: 90, y: 1030, w: 850, h: 100, size: 30, font: "body", color: "#5A4433", lineHeight: 1.5 }),
        text({ text: "Your Name · The Salt Road", x: 90, y: 1210, w: 600, h: 34, size: 24, font: "body", letterSpacing: 2, color: "#8A5E3B" }),
        sticker("🌿", 900, 770, 110),
      ],
    },
  },
  {
    id: "author-intro",
    name: "Author Introduction",
    category: "Author intro",
    data: {
      ...base(sq.width, sq.height, "#F6EDDF", "#EAD9C2", 100, "paper"),
      elements: [
        img({ x: 570, y: 130, w: 380, h: 480, radius: 240, fit: "cover", shadow: true }),
        text({ text: "THE PEN BEHIND THE PAGES", x: 90, y: 170, w: 460, h: 60, size: 22, font: "body", weight: 700, letterSpacing: 3, color: "#8A5E3B" }),
        text({ text: "Hello, I'm\nYour Name.", x: 90, y: 240, w: 480, h: 200, size: 78, lineHeight: 1 }),
        text({ text: "I write stories about family, faith and the quiet\ncourage of ordinary people. Three books,\none kettle, and a window that faces the rain.", x: 90, y: 470, w: 460, h: 160, size: 26, font: "body", color: "#5A4433", lineHeight: 1.6 }),
        box({ x: 90, y: 680, w: 460, h: 1, fill: "#C4A786" }),
        text({ text: "Signed copies · Author events · Book club visits", x: 90, y: 720, w: 460, h: 60, size: 22, font: "body", color: "#7A5C44" }),
        text({ text: "@yourhandle", x: 90, y: 850, w: 400, h: 50, size: 34, font: "body", weight: 700, color: "#3B2A1D" }),
        sticker("🪶", 900, 840, 100),
      ],
    },
  },
  {
    id: "giveaway",
    name: "Giveaway — Golden Ticket",
    category: "Giveaway",
    data: {
      ...base(sq.width, sq.height, "#4B3426", "#241A14", 170, "grain"),
      elements: [
        frame(60, 60, 960, 960, "#D6B483"),
        text({ text: "GIVEAWAY", x: 120, y: 130, w: 500, h: 50, size: 34, font: "body", weight: 700, letterSpacing: 8, color: "#EBCB95" }),
        text({ text: "Win a signed\ncopy + a book\nlover's hamper", x: 120, y: 220, w: 800, h: 320, size: 88, lineHeight: 1.02, color: "#FBF4E7" }),
        text({ text: "To enter:", x: 120, y: 620, w: 300, h: 36, size: 28, font: "body", weight: 700, color: "#EBCB95" }),
        text({ text: "1. Follow this page\n2. Tag a reading friend\n3. Share this post", x: 120, y: 670, w: 500, h: 180, size: 30, font: "body", color: "#E7D7C1", lineHeight: 1.7 }),
        text({ text: "Closes 30 April · Open worldwide", x: 120, y: 900, w: 700, h: 34, size: 22, font: "body", color: "#C7AC8B" }),
        sticker("🎁", 800, 620, 160),
      ],
    },
  },
  {
    id: "reading-challenge",
    name: "Reading Challenge",
    category: "Reading challenge",
    data: {
      ...base(sq.width, sq.height, "#E9E0CF", "#D8C9B2", 120, "linen"),
      elements: [
        text({ text: "THE BOOKVERSE", x: 90, y: 100, w: 600, h: 30, size: 24, font: "body", weight: 700, letterSpacing: 6, color: "#6F5238" }),
        text({ text: "12 books\nin 12 months", x: 90, y: 160, w: 800, h: 200, size: 104, lineHeight: 0.95 }),
        box({ x: 90, y: 400, w: 900, h: 2, fill: "#9C7C5B" }),
        text({ text: "JAN  A book set in another country\nFEB  A debut novel\nMAR  Poetry you can read in one go\nAPR  A book a friend loves\nMAY  A story older than you\nJUN  A translation", x: 90, y: 450, w: 900, h: 280, size: 32, font: "body", color: "#4A382B", lineHeight: 1.9 }),
        text({ text: "Track your shelf at bookverse.app · #BVReadingChallenge", x: 90, y: 870, w: 900, h: 50, size: 24, font: "body", weight: 700, color: "#6F5238" }),
        sticker("📖", 830, 870, 120),
      ],
    },
  },
  {
    id: "recommendation",
    name: "Book Recommendation",
    category: "Book recommendation",
    data: {
      ...base(sq.width, sq.height, "#FBF5EA", "#F0E2CF", 90, "paper"),
      elements: [
        text({ text: "IF YOU LOVED ONE BOOK, READ THIS NEXT", x: 90, y: 90, w: 800, h: 50, size: 22, font: "body", weight: 700, letterSpacing: 3, color: "#8A5E3B" }),
        img({ x: 90, y: 190, w: 330, h: 440, radius: 8, shadow: true }),
        text({ text: "Your Book\nTitle", x: 470, y: 210, w: 520, h: 180, size: 76, lineHeight: 1 }),
        text({ text: "A warm, winding story about the people we leave\nand the places that keep us. For readers of\nquiet literary fiction and big family secrets.", x: 470, y: 420, w: 500, h: 150, size: 28, font: "body", color: "#5A4433", lineHeight: 1.6 }),
        text({ text: "★★★★☆  ·  Your Name", x: 470, y: 610, w: 500, h: 40, size: 26, font: "body", color: "#8A5E3B" }),
        box({ x: 90, y: 720, w: 900, h: 1, fill: "#C4A786" }),
        text({ text: "Find it in the BookVerse reader's shelf →", x: 90, y: 770, w: 800, h: 40, size: 28, font: "body", weight: 700 }),
        sticker("🌾", 900, 900, 110),
      ],
    },
  },
  {
    id: "countdown",
    name: "Launch Countdown",
    category: "Countdown",
    data: {
      ...base(st.width, st.height, "#2E231C", "#5A4231", 160, "grain"),
      elements: [
        img({ src: "/img/desk-typewriter.jpg", x: 0, y: 0, w: 1080, h: 1920, opacity: 0.18, radius: 0 }),
        text({ text: "THE COUNTDOWN BEGINS", x: 90, y: 260, w: 900, h: 40, size: 28, font: "body", weight: 700, letterSpacing: 6, color: "#E0BE8C", align: "center" }),
        text({ text: "3", x: 90, y: 440, w: 900, h: 700, size: 620, lineHeight: 0.9, color: "#FBF4E7", align: "center" }),
        text({ text: "DAYS TO LAUNCH", x: 90, y: 1160, w: 900, h: 50, size: 36, font: "body", weight: 700, letterSpacing: 8, color: "#E0BE8C", align: "center" }),
        img({ x: 340, y: 1280, w: 400, h: 420, radius: 10, shadow: true, fit: "cover" }),
        text({ text: "Your Book Title · Your Name", x: 90, y: 1760, w: 900, h: 44, size: 30, font: "body", color: "#DCC7AB", align: "center" }),
        sticker("⏳", 140, 1480, 120),
      ],
    },
  },
  {
    id: "signing",
    name: "Book Signing Event",
    category: "Book signing event",
    data: {
      ...base(pt.width, pt.height, "#F2E7D4", "#DFCDB2", 135, "linen"),
      elements: [
        img({ src: "/img/pen-books.jpg", x: 0, y: 0, w: 1080, h: 560, opacity: 0.85, radius: 0 }),
        box({ x: 0, y: 500, w: 1080, h: 60, fill: "#F2E7D4" }),
        text({ text: "YOU ARE INVITED", x: 90, y: 610, w: 700, h: 36, size: 26, font: "body", weight: 700, letterSpacing: 5, color: "#8A5E3B" }),
        text({ text: "An evening of\nstories & ink", x: 90, y: 670, w: 820, h: 180, size: 86, lineHeight: 1 }),
        text({ text: "Join Your Name for a reading, a conversation and a\nsigned copy of the new book.", x: 90, y: 870, w: 850, h: 90, size: 28, font: "body", color: "#5A4433", lineHeight: 1.6 }),
        box({ x: 90, y: 1000, w: 900, h: 1, fill: "#B79B77" }),
        text({ text: "SAT 24 MAY · 5PM\nThe Reading Room, Main Street", x: 90, y: 1040, w: 700, h: 90, size: 28, font: "body", weight: 700, color: "#3B2A1D", lineHeight: 1.6 }),
        text({ text: "RSVP: hello@yourdomain.com", x: 90, y: 1170, w: 700, h: 40, size: 26, font: "body", color: "#8A5E3B" }),
        sticker("🖋️", 880, 630, 120),
      ],
    },
  },
  {
    id: "promo-sale",
    name: "Promotion — Book Sale",
    category: "Promotion",
    data: {
      ...base(sq.width, sq.height, "#8C3B2E", "#5C2419", 155, "grain"),
      elements: [
        text({ text: "ONE WEEK ONLY", x: 90, y: 120, w: 700, h: 40, size: 28, font: "body", weight: 700, letterSpacing: 6, color: "#F3D8BA" }),
        text({ text: "25% off\nthe paperback", x: 90, y: 200, w: 850, h: 260, size: 110, lineHeight: 0.98, color: "#FFF6E9" }),
        text({ text: "Use code READMORE at checkout.\nStacks of signed copies available.", x: 90, y: 500, w: 700, h: 90, size: 30, font: "body", color: "#F3D8BA", lineHeight: 1.6 }),
        img({ x: 640, y: 620, w: 340, h: 360, radius: 10, shadow: true }),
        text({ text: "Your Book · Your Name", x: 90, y: 900, w: 700, h: 44, size: 30, font: "body", color: "#FFF6E9" }),
        sticker("🏷️", 120, 680, 130),
      ],
    },
  },
  {
    id: "ad-social",
    name: "Social Ad — Scroll Stopper",
    category: "Social media ad",
    data: {
      ...base(sq.width, sq.height, "#F7EFE1", "#E9D6BE", 110, "paper"),
      elements: [
        box({ x: 0, y: 0, w: 1080, h: 18, fill: "#8A5E3B" }),
        text({ text: "FOR READERS WHO FEEL EVERYTHING", x: 80, y: 100, w: 900, h: 40, size: 24, font: "body", weight: 700, letterSpacing: 4, color: "#8A5E3B" }),
        text({ text: "The novel every\nbook club is\ntalking about.", x: 80, y: 180, w: 700, h: 300, size: 92, lineHeight: 0.98 }),
        img({ x: 720, y: 200, w: 280, h: 370, radius: 8, shadow: true }),
        text({ text: "A sweeping story of love, loss and the roads\nwe take back home.", x: 80, y: 540, w: 620, h: 90, size: 30, font: "body", color: "#5A4433", lineHeight: 1.55 }),
        box({ x: 80, y: 700, w: 380, h: 84, fill: "#3B2A1D", radius: 42 }),
        text({ text: "Read the sample", x: 80, y: 726, w: 380, h: 40, size: 28, font: "body", weight: 700, color: "#FBF4E7", align: "center" }),
        text({ text: "★★★★★  2,400+ readers on BookVerse", x: 80, y: 840, w: 800, h: 40, size: 24, font: "body", color: "#7A5C44" }),
        sticker("✨", 880, 860, 100),
      ],
    },
  },
  {
    id: "quote-tiles",
    name: "Quote Carousel Cover",
    category: "Book quote",
    data: {
      ...base(pt.width, pt.height, "#1F2C26", "#31453A", 140, "grain"),
      elements: [
        frame(60, 60, 960, 1230, "#A8BBA6"),
        text({ text: "A LINE TO KEEP", x: 110, y: 130, w: 600, h: 36, size: 26, font: "body", weight: 700, letterSpacing: 6, color: "#C6D6C2" }),
        text({ text: "“The rain\nknows my\nname before\nI do.”", x: 110, y: 300, w: 850, h: 500, size: 104, lineHeight: 1.04, color: "#F4EFE3" }),
        box({ x: 110, y: 960, w: 80, h: 3, fill: "#C6D6C2" }),
        text({ text: "Your Book Title · Chapter 9", x: 110, y: 1000, w: 700, h: 40, size: 28, font: "body", color: "#C6D6C2" }),
        text({ text: "Swipe for more →", x: 110, y: 1150, w: 400, h: 34, size: 24, font: "body", color: "#93A78E" }),
        sticker("🌧️", 860, 1130, 100),
      ],
    },
  },
  {
    id: "blank-canvas",
    name: "Blank Canvas",
    category: "Start fresh",
    data: { ...base(sq.width, sq.height, "#FAF4E8", "#EFE0CB", 90, "paper"), elements: [] },
  },
];

export const STUDIO_ASSETS = [
  { src: "/img/reading-nook.jpg", label: "Reading nook" },
  { src: "/img/desk-typewriter.jpg", label: "Typewriter desk" },
  { src: "/img/pen-books.jpg", label: "Fountain pen" },
];

export const STICKERS = ["📚", "🪶", "🌿", "🌙", "✨", "☕", "🖋️", "🌾", "💌", "🕯️", "📖", "🎁", "🏷️", "⏳", "🌧️", "🔖"];

export function emptyDesign(width = 1080, height = 1080): DesignData {
  return {
    width,
    height,
    background: { type: "gradient", color: "#FAF4E8", from: "#FAF4E8", to: "#EDDCC4", angle: 100 },
    texture: "paper",
    elements: [],
  };
}
