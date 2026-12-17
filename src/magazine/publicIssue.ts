import type { Issue, Page } from "@/content/issues";

const openPages: Page[] = [
  {
    type: "cover",
    title: "Jewels of 2026",
    image: "/magazine/borla.jpg",
    credit: "Borla photograph: Meira Jewellery",
    coverLines: [
      { kicker: "The inaugural issue", text: "Objects of memory, identity, and art" },
      { kicker: "Across five regions", text: "The stories held in gold, pearl, and stone" },
    ],
  },
  {
    type: "toc",
    title: "Inside the inaugural issue",
    image: "/magazine/chandbali.jpg",
    caption: "The crescent-shaped ChandBali of Punjab.",
    entries: [
      { page: 4, section: "Rajasthan", title: "A forehead full of stories", dek: "The spherical Borla and the details that make it unmistakable." },
      { page: 6, section: "Punjab", title: "The crescent, reimagined", dek: "ChandBali earrings frame the face with light and movement." },
      { page: 8, section: "Tamil Nadu", title: "Jewellery for the braid", dek: "Following the serpentine rhythm of the Jadanagam." },
      { page: 10, section: "Kerala", title: "A garland before it blooms", dek: "Jasmine buds become a necklace in the Mullamottu mala." },
      { page: 12, section: "Karnataka", title: "Two heads, one emblem", dek: "Strength and protection in the Gandaberunda pendant." },
      { page: 14, section: "The detail portfolio", title: "Six reasons to look closer", dek: "Pearls, beads, chains, lacework, and meaningful forms." },
      { page: 15, section: "Closing essay", title: "An inheritance you can wear", dek: "Why the record begins with attention." },
    ],
  },
  {
    type: "column",
    section: "From the editor",
    title: "Why these jewels still speak",
    byline: "A note from The Jewels of India",
    paragraphs: [
      "A piece of jewellery can be small enough to hold between two fingers and still carry an entire landscape. Its shape remembers a flower, a bird, a crescent moon, or a seed. Its weight tells us where it rests on the body. Its stones and links reveal how hands once chose to make beautiful things last.",
      "This yearbook grows from the same conviction as The Jewels of India map: every region has a visual language worth meeting on its own terms. We are not collecting ornaments as isolated luxury objects. We are looking at the relationships they hold with dress, ceremony, family, belief, and place.",
      "The first issue moves through five forms. Rajasthan's Borla gathers kundan, pearls, and Meenakari into a sphere. Punjab's ChandBali turns a crescent into a play of drops and light. Tamil Nadu's Jadanagam follows the braid. Kerala's Mullamottu mala preserves the moment before a jasmine bud opens. Karnataka's Gandaberunda gives a mythical guardian a wearable form.",
      "Read slowly. Turn the pages as you would a favourite annual. Then return to the map, where these pieces sit among many others, each with its own region and story. This is a living record, and it begins with attention.",
    ],
    dropCap: true,
    end: true,
  },
];

const lockedPages: Page[] = Array.from({ length: 12 }, () => ({
  type: "body",
  section: "Private edition",
  title: "Reader access required",
  paragraphs: ["Enter the shared password to open the rest of this issue."],
}));

const backCover: Page = {
  type: "cover",
  section: "Back cover",
  title: "",
};

export const publicIssue: Issue = {
  id: "1",
  masthead: "JEWELS",
  issueNumber: "The Jewels of India, Issue 01",
  date: "December 2026",
  pages: [...openPages, ...lockedPages, backCover],
};

export const previewIssue: Issue = {
  ...publicIssue,
  pages: openPages,
};
