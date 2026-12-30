/**
 * CloudWise System Parameters & ABES Cloud Rate Card
 * Single source of truth — all pricing, limits, and scaling rules live here.
 */

export const SYSTEM_PARAMS = {
  /** Target CPU/capacity utilisation per instance before scaling up (70%) */
  targetUtilisation: 0.7,
  /** Minimum running instances at every hour of the day */
  minInstances: 1,
  /** Scale-up delay in hours: a newly launched instance serves traffic from the next hour */
  scaleUpDelayHours: 1,
  /** Standard billing month length */
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720,
  /** Reserved IaaS discount fraction (40% off) */
  reservedDiscount: 0.4,
  /** On-premise server hardware amortisation period in months */
  onPremAmortisationMonths: 36,
  /** Effective currency symbol */
  currency: "₹",
} as const;

export type VmSizeId = "small" | "medium" | "large";

export interface VmSpec {
  id: VmSizeId;
  name: string;
  vcpu: number;
  ramGb: number;
  pricePerHour: number;
  capacityRps: number;
}

export const ABES_RATE_CARD = {
  iaasVms: {
    small: {
      id: "small" as const,
      name: "IaaS VM Small",
      vcpu: 2,
      ramGb: 4,
      pricePerHour: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium" as const,
      name: "IaaS VM Medium",
      vcpu: 4,
      ramGb: 8,
      pricePerHour: 8,
      capacityRps: 200,
    },
    large: {
      id: "large" as const,
      name: "IaaS VM Large",
      vcpu: 8,
      ramGb: 16,
      pricePerHour: 16,
      capacityRps: 400,
    },
  } satisfies Record<VmSizeId, VmSpec>,

  paas: {
    name: "PaaS App Instance",
    pricePerHour: 6,
    capacityRps: 150,
  },

  saas: {
    name: "SaaS Subscription",
    pricePerUserPerMonth: 150,
  },

  onPremise: {
    name: "On-Premise Server (= VM Large)",
    oneTimeCost: 240_000,
    amortisedMonths: SYSTEM_PARAMS.onPremAmortisationMonths,
    monthlyAmortised: 240_000 / SYSTEM_PARAMS.onPremAmortisationMonths,
    monthlyPowerAndUpkeep: 3_000,
    capacityRps: 400,
  },

  storagePerGbMonth: 2,
  dataTransferOutPerGb: 5,
} as const;
