// Structure data (Q-11 approved, D-019; widened in T-18/T-19): the demo departments plus the main University of
// Karachi departments, so a new student finds theirs at signup (UBIT has three programs). Intake years cover current students and the incoming batch.
// Names are as students know them; they are data, not branding. Fictional demo content only.

export const INTAKE_YEARS = [2023, 2024, 2025, 2026, 2027] as const;

export const STRUCTURE = [
  {
    faculty: "Faculty of Science",
    departments: [
      {
        name: "Computer Science (UBIT)",
        shortName: "UBIT",
        programs: [
          { name: "BS Computer Science", code: "BSCS" },
          { name: "BS Software Engineering", code: "BSSE" },
          { name: "BS Information Technology", code: "BSIT" },
        ],
      },
      { name: "Applied Physics", shortName: "Applied Physics", programs: [{ name: "BS Applied Physics", code: "BS" }] },
      { name: "Physics", shortName: "Physics", programs: [{ name: "BS Physics", code: "BS" }] },
      { name: "Chemistry", shortName: "Chemistry", programs: [{ name: "BS Chemistry", code: "BS" }] },
      { name: "Mathematics", shortName: "Mathematics", programs: [{ name: "BS Mathematics", code: "BS" }] },
      { name: "Statistics", shortName: "Statistics", programs: [{ name: "BS Statistics", code: "BS" }] },
      { name: "Biochemistry", shortName: "Biochemistry", programs: [{ name: "BS Biochemistry", code: "BS" }] },
      { name: "Microbiology", shortName: "Microbiology", programs: [{ name: "BS Microbiology", code: "BS" }] },
      { name: "Botany", shortName: "Botany", programs: [{ name: "BS Botany", code: "BS" }] },
      { name: "Zoology", shortName: "Zoology", programs: [{ name: "BS Zoology", code: "BS" }] },
      { name: "Geology", shortName: "Geology", programs: [{ name: "BS Geology", code: "BS" }] },
      { name: "Environmental Studies", shortName: "Environmental Studies", programs: [{ name: "BS Environmental Studies", code: "BS" }] },
    ],
  },
  {
    faculty: "Faculty of Pharmacy and Pharmaceutical Sciences",
    departments: [{ name: "Pharmacy", shortName: "Pharmacy", programs: [{ name: "Doctor of Pharmacy", code: "PharmD" }] }],
  },
  {
    faculty: "Faculty of Arts and Social Sciences",
    departments: [
      { name: "Mass Communication", shortName: "Mass Comm", programs: [{ name: "BS Mass Communication", code: "BS" }] },
      { name: "English", shortName: "English", programs: [{ name: "BS English", code: "BS" }] },
      { name: "International Relations", shortName: "International Relations", programs: [{ name: "BS International Relations", code: "BS" }] },
      { name: "Economics", shortName: "Economics", programs: [{ name: "BS Economics", code: "BS" }] },
      { name: "Psychology", shortName: "Psychology", programs: [{ name: "BS Psychology", code: "BS" }] },
      { name: "Sociology", shortName: "Sociology", programs: [{ name: "BS Sociology", code: "BS" }] },
      { name: "Political Science", shortName: "Political Science", programs: [{ name: "BS Political Science", code: "BS" }] },
    ],
  },
  {
    faculty: "Faculty of Management and Administrative Sciences",
    departments: [
      { name: "Business Administration", shortName: "Business Admin", programs: [{ name: "Bachelor of Business Administration", code: "BBA" }] },
      { name: "Commerce", shortName: "Commerce", programs: [{ name: "Bachelor of Commerce", code: "BCom" }] },
      { name: "Public Administration", shortName: "Public Admin", programs: [{ name: "BS Public Administration", code: "BS" }] },
    ],
  },
  {
    faculty: "Faculty of Law",
    departments: [{ name: "Law", shortName: "Law", programs: [{ name: "Bachelor of Laws (LLB)", code: "LLB" }] }],
  },
  {
    faculty: "Faculty of Education",
    departments: [{ name: "Education", shortName: "Education", programs: [{ name: "BS Education", code: "BS" }] }],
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
