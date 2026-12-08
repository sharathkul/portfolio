export type WebsiteProject = {
  slug: string;
  name: string;
  caption: string;
  url: string;
  image: string;
  alt: string;
};

export type MotionProject = {
  slug: string;
  name: string;
  format: string;
  runtime: string;
  description: string;
  cover: string;
  captions?: string;
  note?: string;
};

export const websites: WebsiteProject[] = [
  {
    slug: "ncare", name: "nCare", image: "ncare", url: "https://www.ncaremd.com/",
    caption: "A ribbon follows a referral from the front desk to billing.",
    alt: "A blue ribbon links the stages of a referral on the nCare homepage.",
  },
  {
    slug: "karewell", name: "Karewell Health IPA", image: "karewell", url: "https://www.karewellhealthipa.com/",
    caption: "One way in for patients. Another for physicians joining the network.",
    alt: "Karewell’s homepage pairs a consultation photo with links for patients and physicians.",
  },
  {
    slug: "tmpg", name: "The Medical Partners Group", image: "tmpg", url: "https://themedicalpartnersgroup.com/",
    caption: "Visit forms, medical records and billing for a primary care practice.",
    alt: "The Medical Partners Group homepage in plum and ivory, with its family emblem.",
  },
  {
    slug: "valdi", name: "VALDI Inc.", image: "valdi", url: "https://www.valdiinc.com/",
    caption: "A home for pulmonary research, education and referrals.",
    alt: "A heart and lung mark against a coastal background on the VALDI homepage.",
  },
];

export const videos: MotionProject[] = [
  {
    slug: "hemi", name: "Meet Hemi", format: "Product explainer", runtime: "0:50",
    cover: "hemi-closeup.webp", captions: "/studio-media/hemi-captions.vtt",
    description: "Follow a referral from intake to billing in Hemi, nCare’s platform for medical practices.",
  },
  {
    slug: "kidney-education", name: "What Your Kidneys Do", format: "Patient education · Review cut", runtime: "1:42",
    cover: "kidney-education-closeup.webp", captions: "/studio-media/kidney-education-captions.vtt",
    description: "An animation for The Nephrology Group follows blood through the kidneys.",
    note: "Awaiting clinical review.",
  },
  {
    slug: "relay", name: "Relay", format: "Motion study", runtime: "0:07", cover: "relay-poster.webp",
    description: "A red strand picks up the rhythm of a handoff.",
  },
  {
    slug: "pleat", name: "Pleat", format: "Material study", runtime: "0:07", cover: "pleat-poster.webp",
    description: "A fold moves through fabric and pulls the light with it.",
  },
];
