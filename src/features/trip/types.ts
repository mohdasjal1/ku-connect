// Trip planner types (API_CONTRACTS §5). Shared by the engine, the API routes and the S14 screen (T-12).

export type Direction = "to_ku" | "to_home";
export type LegMode = "walk" | "chingchi" | "bus" | "point";

/** One leg of an option. `lastChecked` is "YYYY-MM"; `stale` = lastChecked ≤ 2024-12 (BR-017). */
export type Leg = {
  mode: LegMode;
  routeNumber?: string;
  from: string;
  to: string;
  minutes: number;
  fare?: string;
  pickupWindow?: string;
  source: string;
  lastChecked: string;
  stale: boolean;
  /** Proposed (T-11): a caution for this leg, e.g. a bus ridden against its stored direction (Q-39). */
  note?: string;
  /** Proposed (T-12): the map line for this leg, [lat, lng] points from its start to its end (every stop a ride passes). */
  path?: [number, number][];
};

/** minRs/maxRs: rupee amounts that are known (bus fares). null when no leg has a price (Proposed, T-11); the note says what is not included. */
export type Fare = { minRs: number | null; maxRs: number | null; note: string };

export type TripOption = {
  rank: number;
  label: string;
  totalMinutes: number;
  fare: Fare;
  changes: number;
  legs: Leg[];
  path: [number, number][];
};

/**
 * POST /api/trip/plan response. `hasWalkingData` is Proposed (T-11): false means the department has no
 * gate walk yet, so options end at a KU gate and the UI shows "Walking directions coming soon" (FR-029).
 * `notice` is Proposed (T-11): the FR-029 message to show, "We don't cover this area yet" or
 * "Walking directions coming soon" or "Long walk to the first stop (about N min)."; several are joined into one string.
 */
export type PlanResult = {
  covered: boolean;
  hasWalkingData: boolean;
  options: TripOption[];
  gateWalk?: Leg;
  notice?: string;
};

// Graph input: the rows the engine needs, in the database's shape (see prisma/schema.prisma).
export type GraphStop = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: "POINT_STOP" | "BUS_STOP" | "CHINGCHI_POINT" | "KU_GATE" | "DEPARTMENT";
  departmentId: string | null;
};
export type GraphRoute = {
  id: string;
  number: string;
  mode: "POINT" | "BUS" | "CHINGCHI";
  source: string;
  lastChecked: Date;
  fare: string | null;
  pickupWindow: string | null;
  /** In travel order towards KU (RouteStop.order ascending). */
  stops: { stopId: string; minutesFromPrevious: number }[];
};
export type GraphWalk = { fromStopId: string; toStopId: string; minutes: number; source: string; lastChecked: Date };
export type GraphArea = { id: string; name: string; aliases: string[]; centreLat: number; centreLng: number; radiusM: number };

export type TripData = { stops: GraphStop[]; routes: GraphRoute[]; walks: GraphWalk[]; areas: GraphArea[] };

export type PlanInput = {
  from: { lat: number; lng: number };
  departmentId: string;
  direction: Direction;
};
