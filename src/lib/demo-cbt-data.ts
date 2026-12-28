import type { TextDirectionValue } from "./rtl";

export interface DemoCbtQuestion {
  id: string;
  subjectCode: string;
  subjectName: string;
  stemText: string;
  textDirection: TextDirectionValue;
  options: { id: string; label: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

export const DEMO_CBT_META = {
  title: "Buraq Academy — Free ETEA Teaching Sample CBT",
  subtitle:
    "10 authentic ETEA-style MCQs across Pedagogy, English, Science, Math, Pakistan Studies, Urdu (RTL) & Islamiat (RTL)",
  durationSeconds: 10 * 60, // 10 minutes
  marksPerQuestion: 1,
  negativeMarksPerWrong: 0,
};

export const DEMO_CBT_QUESTIONS: DemoCbtQuestion[] = [
  {
    id: "demo-q-1",
    subjectCode: "PED",
    subjectName: "Pedagogy",
    stemText:
      "Which type of assessment is conducted continuously during instruction to provide feedback and improve student learning?",
    textDirection: "LTR",
    options: [
      { id: "demo-q1-a", label: "A", text: "Summative assessment" },
      { id: "demo-q1-b", label: "B", text: "Formative assessment" },
      { id: "demo-q1-c", label: "C", text: "Placement assessment" },
      { id: "demo-q1-d", label: "D", text: "Norm-referenced ranking only" },
    ],
    correctOptionId: "demo-q1-b",
    explanation:
      "Formative assessment happens during teaching so teachers can diagnose gaps and guide learners before final grading.",
  },
  {
    id: "demo-q-2",
    subjectCode: "PED",
    subjectName: "Pedagogy",
    stemText:
      "In Revised Bloom's Taxonomy (2001), which cognitive level sits at the highest tier?",
    textDirection: "LTR",
    options: [
      { id: "demo-q2-a", label: "A", text: "Analyzing" },
      { id: "demo-q2-b", label: "B", text: "Evaluating" },
      { id: "demo-q2-c", label: "C", text: "Creating" },
      { id: "demo-q2-d", label: "D", text: "Applying" },
    ],
    correctOptionId: "demo-q2-c",
    explanation:
      "Anderson and Krathwohl's revised taxonomy places Creating above Evaluating as the highest cognitive level.",
  },
  {
    id: "demo-q-3",
    subjectCode: "ENG",
    subjectName: "English",
    stemText:
      "Choose the correct passive voice of: 'The teacher praised the diligent student.'",
    textDirection: "LTR",
    options: [
      {
        id: "demo-q3-a",
        label: "A",
        text: "The diligent student is praised by the teacher.",
      },
      {
        id: "demo-q3-b",
        label: "B",
        text: "The diligent student was praised by the teacher.",
      },
      {
        id: "demo-q3-c",
        label: "C",
        text: "The diligent student has been praised by the teacher.",
      },
      {
        id: "demo-q3-d",
        label: "D",
        text: "The teacher was praised by the diligent student.",
      },
    ],
    correctOptionId: "demo-q3-b",
    explanation:
      "Simple past active ('praised') converts to 'was/were + past participle' ('was praised') in passive voice.",
  },
  {
    id: "demo-q-4",
    subjectCode: "SCI",
    subjectName: "General Science",
    stemText:
      "Which gas is primarily absorbed by green plants from the atmosphere during photosynthesis?",
    textDirection: "LTR",
    options: [
      { id: "demo-q4-a", label: "A", text: "Oxygen" },
      { id: "demo-q4-b", label: "B", text: "Nitrogen" },
      { id: "demo-q4-c", label: "C", text: "Carbon dioxide" },
      { id: "demo-q4-d", label: "D", text: "Argon" },
    ],
    correctOptionId: "demo-q4-c",
    explanation:
      "Plants absorb carbon dioxide and water in the presence of sunlight and chlorophyll to synthesize glucose and release oxygen.",
  },
  {
    id: "demo-q-5",
    subjectCode: "SCI",
    subjectName: "General Science",
    stemText: "Which organelle is known as the 'powerhouse of the cell'?",
    textDirection: "LTR",
    options: [
      { id: "demo-q5-a", label: "A", text: "Ribosome" },
      { id: "demo-q5-b", label: "B", text: "Mitochondrion" },
      { id: "demo-q5-c", label: "C", text: "Golgi apparatus" },
      { id: "demo-q5-d", label: "D", text: "Lysosome" },
    ],
    correctOptionId: "demo-q5-b",
    explanation:
      "Mitochondria generate most of the cell's supply of ATP through cellular respiration.",
  },
  {
    id: "demo-q-6",
    subjectCode: "MATH",
    subjectName: "Mathematics",
    stemText:
      "If a candidate answers 76 out of 80 equal-mark questions correctly with no negative marking, what is their percentage score?",
    textDirection: "LTR",
    options: [
      { id: "demo-q6-a", label: "A", text: "90%" },
      { id: "demo-q6-b", label: "B", text: "92%" },
      { id: "demo-q6-c", label: "C", text: "95%" },
      { id: "demo-q6-d", label: "D", text: "96%" },
    ],
    correctOptionId: "demo-q6-c",
    explanation: "(76 / 80) × 100 = 0.95 × 100 = 95%.",
  },
  {
    id: "demo-q-7",
    subjectCode: "PKST",
    subjectName: "Pakistan Studies",
    stemText: "In which year was the Lahore Resolution (Pakistan Resolution) passed?",
    textDirection: "LTR",
    options: [
      { id: "demo-q7-a", label: "A", text: "1930" },
      { id: "demo-q7-b", label: "B", text: "1940" },
      { id: "demo-q7-c", label: "C", text: "1946" },
      { id: "demo-q7-d", label: "D", text: "1947" },
    ],
    correctOptionId: "demo-q7-b",
    explanation:
      "The Lahore Resolution was passed on 23 March 1940 at Minto Park (now Iqbal Park), Lahore.",
  },
  {
    id: "demo-q-8",
    subjectCode: "URDU",
    subjectName: "Urdu (RTL)",
    stemText:
      "اردو قواعد کے مطابق وہ اسم جو کسی خاص شخص، جگہ یا چیز کا نام ہو کیا کہلاتا ہے؟",
    textDirection: "RTL",
    options: [
      { id: "demo-q8-a", label: "A", text: "اسم نکرہ" },
      { id: "demo-q8-b", label: "B", text: "اسم معرفہ" },
      { id: "demo-q8-c", label: "C", text: "اسم صفت" },
      { id: "demo-q8-d", label: "D", text: "اسم ضمیر" },
    ],
    correctOptionId: "demo-q8-b",
    explanation: "اسم معرفہ کسی خاص شخص، جگہ یا چیز کے نام کو کہتے ہیں۔",
  },
  {
    id: "demo-q-9",
    subjectCode: "URDU",
    subjectName: "Urdu (RTL)",
    stemText: "شاعری میں کسی لفظ کے آخر میں بار بار آنے والے ہم آواز الفاظ کو کیا کہتے ہیں؟",
    textDirection: "RTL",
    options: [
      { id: "demo-q9-a", label: "A", text: "قافیہ" },
      { id: "demo-q9-b", label: "B", text: "ردیف" },
      { id: "demo-q9-c", label: "C", text: "مطلع" },
      { id: "demo-q9-d", label: "D", text: "مقطع" },
    ],
    correctOptionId: "demo-q9-a",
    explanation:
      "ہم آواز الفاظ جو ردیف سے پہلے آتے ہیں قافیہ کہلاتے ہیں، جبکہ بعینہٖ دہرائے جانے والے الفاظ ردیف کہلاتے ہیں۔",
  },
  {
    id: "demo-q-10",
    subjectCode: "ISL",
    subjectName: "Islamiat / Arabic (RTL)",
    stemText: "ما هو الركن الثاني من أركان الإسلام؟",
    textDirection: "RTL",
    options: [
      { id: "demo-q10-a", label: "A", text: "الزكاة" },
      { id: "demo-q10-b", label: "B", text: "إقام الصلاة" },
      { id: "demo-q10-c", label: "C", text: "صوم رمضان" },
      { id: "demo-q10-d", label: "D", text: "حج البيت" },
    ],
    correctOptionId: "demo-q10-b",
    explanation: "إقام الصلاة هو الركن الثاني من أركان الإسلام الخمسة بعد الشهادتين.",
  },
];
