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
    slug: "etea-pst-complete-test-series",
    title: "ETEA PST Complete CBT Test Series",
    cadreBadge: "PST • Primary Teacher",
    description:
      "Complete KP textbook-aligned preparation with daily quizzes, weekly subject tests, and 15 full-length timed 100-MCQ computer-based mock exams.",
    feePkr: 2500,
    feeLabel: "PKR 2,500",
    durationLabel: "3 Months Batch",
    highlights: [
      "15 full-length server-timed CBTs with autosave",
      "English, Urdu & Arabic RTL question rendering",
      "Subject-wise weak-area feedback after every test",
    ],
  },
  {
    slug: "etea-ct-preparation-mock-series",
    title: "ETEA CT Preparation & Mock Series",
    cadreBadge: "CT • Certified Teacher",
    description:
      "Focused topic-by-topic practice covering Pedagogy, General Science, Mathematics, English, Urdu, and Islamiat with verified explanations.",
    feePkr: 3000,
    feeLabel: "PKR 3,000",
    durationLabel: "3 Months Batch",
    highlights: [
      "Randomized question & option order per attempt",
      "Detailed answer review & textbook references",
      "PDF revision notes, recorded lectures & live Q&A",
    ],
  },
  {
    slug: "etea-sst-general-cbt-series",
    title: "ETEA SST (General & Science) CBT Series",
    cadreBadge: "SST • Secondary Teacher",
    description:
      "High-yield MCQ bank, 20 full-length timed mock exams, score progress charts, and structured revision designed for Secondary School Teacher candidates.",
    feePkr: 3500,
    feeLabel: "PKR 3,500",
    durationLabel: "4 Months Batch",
    highlights: [
      "Mobile-first CBT screen for Android & desktop",
      "Interactive KP teaching merit aggregate calculator",
      "Verified enrollment with official academy receipt",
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
    title: "Registrations Open for PST, CT & SST Full-Length CBT Series",
    summary:
      "Sign up, transfer your course fee via Meezan Bank or EasyPaisa, upload your receipt, and unlock full portal access upon fast admin verification.",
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
  bankOrWalletName: "Meezan Bank / EasyPaisa",
  accountTitle: "Buraq Academy Peshawar",
  accountNumber: "0311-9428100 (EasyPaisa) • 0214-0105829411 (Meezan Bank)",
  feeLabel: "PKR 2,500 – PKR 3,500 (by selected series)",
  whatsappDisplay: "+92 311 9428100",
  whatsappHref: "https://wa.me/923119428100",
  supportEmail: "info@buraqacademy.pk",
  location: "University Road, Peshawar, Khyber Pakhtunkhwa",
};
