/**
 * BookVerse picture library.
 * The illustrations already in /public/img are the art style of the redesign:
 * warm lamplight, ink outlines, old libraries. They are used in picture scrolls
 * so a section shows many different pictures, not one.
 */
export type Picture = {
  src: string;
  alt: string;
  caption: string;
  label?: string;
  wide?: boolean;
};

export const PICTURES = {
  nook: {
    src: "/img/burgundy-nook.webp",
    alt: "A red-walled reading room with a brass lamp, ivy and shelves of old books",
    caption: "The red room, lamp on.",
    label: "Nook",
  },
  night: {
    src: "/img/night-sky-reader.webp",
    alt: "A reader in a red dress stands on a pile of books under a crescent moon and stars",
    caption: "Open late, under the moon.",
    label: "Night",
  },
  coffee: {
    src: "/img/coffee-stack.webp",
    alt: "A tall stack of clothbound books with a steaming cup of coffee on top",
    caption: "One more chapter, one more cup.",
    label: "Stack",
  },
  mind: {
    src: "/img/book-mind.webp",
    alt: "A head in profile with open books and letters rising from it like thoughts",
    caption: "Stories that fill the mind.",
    label: "Mind",
  },
  ladder: {
    src: "/img/book-ladder.webp",
    alt: "A reader climbing a ladder up a tower of books to a small armchair and lamp",
    caption: "Climb as high as you like.",
    label: "Climb",
  },
  muse: {
    src: "/img/bookverse-muse.webp",
    alt: "A drawing of a woman whose dress is made from a tall stack of books",
    caption: "Every reader is a library.",
    label: "Muse",
  },
  room: {
    src: "/img/library-wall.webp",
    alt: "A reader in a green armchair reads a book in front of a tall wooden bookshelf",
    caption: "A quiet corner in the reading room.",
    label: "Room",
  },
  desk: {
    src: "/img/author-desk.webp",
    alt: "A vintage typewriter, a sheet of paper, a magnifying glass and a wooden case on a dark red desk",
    caption: "The writer's desk, ready.",
    label: "Desk",
  },
} satisfies Record<string, Picture>;

export const ALL_PICTURES: Picture[] = Object.values(PICTURES);

export const READER_SCROLL: Picture[] = [
  PICTURES.nook,
  PICTURES.night,
  PICTURES.ladder,
  PICTURES.coffee,
  PICTURES.room,
  PICTURES.mind,
];

export const WRITER_SCROLL: Picture[] = [
  PICTURES.desk,
  PICTURES.mind,
  PICTURES.coffee,
  PICTURES.muse,
];

export const ROOM_SCROLL: Picture[] = [
  PICTURES.room,
  PICTURES.nook,
  PICTURES.ladder,
  PICTURES.night,
];
