import type { VmSizeId } from "./config";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  name?: string;
  users: number;
  /** 24 values representing average requests per second for hours 0..23 */
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataMustStayOnCampus: boolean;
  /** Optional explicit IaaS VM size override; otherwise auto-picked for lowest cost */
  preferredVmSize?: VmSizeId;
  /** Optional flag for shared inter-institution/college workloads (enables Community recommendation) */
  sharedAcrossInstitutions?: boolean;
}

export interface CostOptionBreakdown {
  id:
    | "iaas-on-demand"
    | "iaas-reserved"
    | "iaas-mixed"
    | "paas"
    | "saas"
    | "on-premise";
  label: string;
  category: ServiceModel | "On-Premise";
  subtitle: string;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  instancesPeak: number;
  vmSize?: VmSizeId;
  reservedCount?: number;
  isCheapest?: boolean;
  notes?: string;
}

export interface ElasticityHourPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  servingInstances: number;
  fixedPeakInstances: number;
  effectiveCapacityRps: number;
  servingCapacityRps: number;
  isSlaBreach: boolean;
  shortfallRps: number;
  shortfallInstances: number;
  hourlyCostElastic: number;
  hourlyCostFixed: number;
}

export interface ElasticitySimulation {
  unitLabel: string;
  unitCapacityRps: number;
  effectiveCapacityPerInstance: number;
  hourlyRate: number;
  peakRps: number;
  avgRps: number;
  peakInstances: number;
  totalElasticInstanceHoursPerDay: number;
  totalFixedInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  monthlyCostFixed: number;
  monthlyCostElastic: number;
  moneySavedMonthly: number;
  moneySavedDaily: number;
  slaBreachCount: number;
  slaBreachHours: ElasticityHourPoint[];
  hourly: ElasticityHourPoint[];
}

export interface MixedPlanResult {
  vmSize: VmSizeId;
  vmName: string;
  reservedCount: number;
  peakInstances: number;
  reservedMonthlyCost: number;
  onDemandBurstMonthlyCost: number;
  totalComputeCost: number;
  savingsVsAllOnDemand: number;
  savingsVsAllReserved: number;
  candidates: Array<{
    vmSize: VmSizeId;
    reservedCount: number;
    computeCost: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremise: number;
  iaasOnDemand: number;
  iaasReserved: number;
  iaasMixed: number;
  paas: number;
  saas: number;
}

export interface BreakEvenAnalysis {
  points: BreakEvenPoint[];
  breakEvenMonths: {
    vsIaasOnDemand: number | null;
    vsIaasReserved: number | null;
    vsIaasMixed: number | null;
    vsPaas: number | null;
    vsSaas: number | null;
  };
}

export interface RecommendationRuleHit {
  id: string;
  category: "Service Model" | "Deployment Model";
  condition: string;
  result: string;
  matched: boolean;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  confidence: "High" | "Medium";
  summary: string;
  serviceReasons: string[];
  deploymentReasons: string[];
  ruleHits: RecommendationRuleHit[];
}

export interface EstimationResult {
  workload: Required<Omit<WorkloadInput, "preferredVmSize" | "sharedAcrossInstitutions">> & {
    preferredVmSize?: VmSizeId;
    sharedAcrossInstitutions?: boolean;
  };
  selectedVmSize: VmSizeId;
  cheapestOptionId: CostOptionBreakdown["id"];
  costs: CostOptionBreakdown[];
  vmSizeComparison: Array<{
    vmSize: VmSizeId;
    name: string;
    onDemandCompute: number;
    reservedCompute: number;
    mixedCompute: number;
    mixedReservedCount: number;
    peakInstances: number;
  }>;
  recommendation: RecommendationResult;
  elasticity: ElasticitySimulation;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenAnalysis;
  generatedAt: string;
}

export interface SavedScenario {
  id: string;
  name: string;
  workload: WorkloadInput;
  estimation: EstimationResult;
  createdAt: string;
}
