export interface DemoCourseCard {
  slug: string;
  title: string;
  cadreBadge: string;
  description: string;
  feePkr: number;
  feeLabel: string;
  durationLabel: string;
  highlights: string[];
}

export const DEMO_COURSES: DemoCourseCard[] = [
  {
    slug: "buraq-etea-all-in-one-course",
    title: "Buraq Academy Complete ETEA All-in-One Course",
    cadreBadge: "All-in-One • PST • CT • SST • All Cadres",
    description:
      "One complete course with everything included — KP textbook-aligned MCQ bank, daily quizzes, weekly subject tests, full-length timed 100-MCQ CBTs, PDF revision notes, recorded lectures, and live merit calculation.",
    feePkr: 2500,
    feeLabel: "PKR 2,500",
    durationLabel: "Full Exam Season Access",
    highlights: [
      "Covers all ETEA teaching cadres (PST, CT, SST, DM, PET, TT & AT) in one enrollment",
      "Full-length server-timed 100-MCQ CBTs with instant autosave & auto-submit",
      "Authentic Nastaliq Urdu & Arabic RTL question rendering for Android & desktop",
      "All PDF study notes, recorded video lectures & live class links included",
      "Subject-wise weak-area analytics & interactive KP merit aggregate calculator",
      "Verified enrollment with official receipt & instant WhatsApp notifications",
    ],
  },
];

export const DEMO_FREE_RESOURCES = [
  {
    title: "KP ETEA Teaching CBT Exam-Day Guide",
    type: "PDF Guide",
    description:
      "Practical strategies for pacing 100 MCQs in 90 minutes, using Mark-for-Review effectively, and avoiding common exam-day errors.",
  },
  {
    title: "Pedagogy & Classroom Assessment High-Yield Notes",
    type: "PDF Notes",
    description:
      "Concise summary of Bloom's Taxonomy, formative vs. summative evaluation, SOLO taxonomy, and lesson planning concepts.",
  },
  {
    title: "English, Urdu & Islamiat Interactive Sample CBT",
    type: "Free CBT",
    description:
      "Attempt 10 authentic ETEA-style MCQs—including right-to-left Urdu and Arabic questions—with instant scoring and explanations.",
  },
];

export const DEMO_FACULTY = [
  {
    name: "Prof. Tariq Mahmood",
    role: "Pedagogy & Educational Assessment",
    bio: "M.Phil in Education with 11+ years of experience preparing PST, CT, and SST candidates across Khyber Pakhtunkhwa.",
  },
  {
    name: "Dr. Sanaullah Afridi",
    role: "General Science & Quantitative Reasoning",
    bio: "PhD Physics and KP textbook curriculum specialist focused on conceptual Science and Mathematics MCQs.",
  },
  {
    name: "Ustadha Nadia Khattak",
    role: "Urdu Grammar, Islamiat & Arabic",
    bio: "M.A. Urdu & Islamiat; leads reviewed Urdu and Arabic question authoring with verified textbook references.",
  },
];

export const DEMO_SUCCESS_STORIES = [
  {
    studentName: "Muhammad Bilal (Swat)",
    cadre: "PST Candidate • Published with Consent",
    quote:
      "Practicing on Buraq Academy's timed CBT screen every evening built my speed and accuracy. The subject-wise weak-area report helped me fix my Pedagogy and Science gaps two weeks before the exam.",
  },
  {
    studentName: "Ayesha Bibi (Mardan)",
    cadre: "CT Candidate • Published with Consent",
    quote:
      "The Urdu and Islamiat questions rendered cleanly on my Android phone, and reviewing explanations after each weekly mock made revision effortless.",
  },
];

export const DEMO_ANNOUNCEMENTS = [
  {
    date: "Spring 2026 Batch",
    title: "Admissions Open — Complete ETEA All-in-One Course",
    summary:
      "One course with everything included! Sign up, transfer your fee via Easypaisa (0345 3027074 — Farooq Ahmad Khan), upload your receipt, and unlock full portal access.",
  },
  {
    date: "Free Sample Test",
    title: "Try Our 10-Question ETEA Sample CBT Without Logging In",
    summary:
      "Experience the real timed exam interface—including Urdu and Arabic RTL questions, question palette, and instant explanations—before enrolling.",
  },
];

export const DEMO_PAYMENT_INSTRUCTIONS = {
  isDemoPlaceholder: false,
  bankOrWalletName: "Easypaisa Account",
  accountTitle: "Farooq Ahmad Khan",
  accountNumber: "0345 3027074",
  feeLabel: "PKR 2,500 (All-in-One Complete Course)",
  whatsappDisplay: "+92 345 3027074",
  whatsappHref: "https://wa.me/923453027074",
  supportEmail: "info@buraqacademy.pk",
  location: "University Road, Peshawar, Khyber Pakhtunkhwa",
};
