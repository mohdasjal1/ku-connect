// Structure data (Q-11 approved, D-019): the departments used by the demo accounts plus Applied Physics
// (shown in the admin list). Intake years cover current students and the incoming batch.
// Names are as students know them; they are data, not branding. Fictional demo content only.

export const INTAKE_YEARS = [2023, 2024, 2025, 2026, 2027] as const;

export const STRUCTURE = [
  {
    faculty: "Faculty of Science",
    departments: [
      { name: "Computer Science (UBIT)", shortName: "UBIT", programs: [{ name: "BS Computer Science", code: "BSCS" }] },
      { name: "Applied Physics", shortName: "Applied Physics", programs: [{ name: "BS Applied Physics", code: "BS" }] },
    ],
  },
  {
    faculty: "Faculty of Pharmacy and Pharmaceutical Sciences",
    departments: [{ name: "Pharmacy", shortName: "Pharmacy", programs: [{ name: "Doctor of Pharmacy", code: "PharmD" }] }],
  },
  {
    faculty: "Faculty of Arts and Social Sciences",
    departments: [{ name: "Mass Communication", shortName: "Mass Comm", programs: [{ name: "BS Mass Communication", code: "BS" }] }],
  },
  {
    faculty: "Faculty of Management and Administrative Sciences",
    departments: [
      { name: "Business Administration", shortName: "Business Admin", programs: [{ name: "Bachelor of Business Administration", code: "BBA" }] },
    ],
  },
] as const;

// Sample wall content (MOCK demo data, fictional). Fixed ids make re-seeding idempotent.
export const SAMPLE_POSTS = [
  {
    id: "5e5d0000-0000-4000-8000-000000000001",
    author: "hira",
    scope: "BATCH" as const,
    title: "Anyone else joining BSCS 2027 from Gulshan?",
    body: "Hi everyone! I'm Hira, starting BSCS in January. Would be great to find people taking the same point from Gulshan so we can go together in the first week.",
    tags: ["intro", "commute"],
    isQuestion: false,
  },
  {
    id: "5e5d0000-0000-4000-8000-000000000002",
    author: "hira",
    scope: "DEPARTMENT" as const,
    title: "Which lab do first-years use for programming fundamentals?",
    body: "Seniors, where are the PF labs and do we need our own laptops in the first semester?",
    tags: ["labs", "first-week"],
    isQuestion: true,
  },
  {
    id: "5e5d0000-0000-4000-8000-000000000003",
    author: "bilal",
    scope: "GENERAL" as const,
    title: "Tip: get your library card in week one",
    body: "The queue at the central library gets long after the first week. Take your admission slip and a photo.",
    tags: ["library", "tips"],
    isQuestion: false,
  },
] as const;

export const SAMPLE_REPLIES = [
  {
    id: "5e5d0000-0000-4000-8000-000000000101",
    postId: "5e5d0000-0000-4000-8000-000000000002",
    author: "hira",
    body: "Adding to this: is there a lab timetable posted somewhere online?",
  },
] as const;
