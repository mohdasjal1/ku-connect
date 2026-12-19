import seeded from "../../../prisma/seed/trip/constants.json";

export type TripConstants = {
  vehicleChangePenaltyMin: number;
  walkingMetresPerMin: number;
  maxWalkEdgeM: number;
  maxAccessWalkM: number;
  maxOptions: number;
  staleIfLastCheckedOnOrBefore: string;
  busesBothWays: boolean;
};

// Trip engine constants (Q-09 defaults, kept with the seed data so both read one file; D-216).
export const TRIP = {
  vehicleChangePenaltyMin: seeded.vehicleChangePenaltyMin,
  walkingMetresPerMin: seeded.walkingMetresPerMin,
  /** Walks between two stops (transfers) only under this distance (BR-025). Gate-to-department walks are exempt (D-218). */
  maxWalkEdgeM: seeded.maxWalkEdgeM,
  /** Longest walk from the home pin to a first stop (Recommendation, Q-09). */
  maxAccessWalkM: seeded.maxAccessWalkM,
  maxOptions: seeded.maxOptions,
  /** "YYYY-MM": data checked in or before this month shows "may have changed" (BR-017, BR-026). */
  staleIfLastCheckedOnOrBefore: seeded.staleIfLastCheckedOnOrBefore,
  /**
   * Buses can be ridden in both directions (Recommendation, Q-37 pending). DAR Lab routes are stored one
   * way; point routes stay one way (to KU in the morning, reversed for the return from 1:30 PM).
   */
  busesBothWays: true,
} satisfies TripConstants;

