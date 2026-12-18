import { getDb } from "@/server/db";
import { apiRoute } from "@/server/route";

// GET /api/structure → faculties › departments › programs, plus intake years (S03 step 2, FR-002).
// Public structure data only. Intake years are the distinct years that have a seeded batch.
export const GET = apiRoute(async () => {
  const db = getDb();
  const [faculties, years] = await Promise.all([
    db.faculty.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        departments: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, shortName: true, programs: { orderBy: { name: "asc" }, select: { id: true, name: true, code: true } } },
        },
      },
    }),
    db.batch.findMany({ distinct: ["intakeYear"], orderBy: { intakeYear: "desc" }, select: { intakeYear: true } }),
  ]);
  return Response.json({ faculties, intakeYears: years.map((y) => y.intakeYear) });
});
