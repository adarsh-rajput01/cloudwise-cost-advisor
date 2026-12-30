import { z } from "zod";

export const workloadSchema = z.object({
  name: z.string().max(100).optional(),
  users: z.number().finite().min(0).max(1_000_000),
  trafficCurve: z
    .array(z.number().finite().min(0).max(100_000))
    .length(24, "Traffic curve must contain exactly 24 hourly req/s values"),
  storageGb: z.number().finite().min(0).max(1_000_000),
  dataOutGb: z.number().finite().min(0).max(1_000_000),
  osControlNeeded: z.boolean(),
  dataMustStayOnCampus: z.boolean(),
  preferredVmSize: z.enum(["small", "medium", "large"]).optional(),
  sharedAcrossInstitutions: z.boolean().optional(),
});

export function formatINR(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits,
  }).format(value);
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
