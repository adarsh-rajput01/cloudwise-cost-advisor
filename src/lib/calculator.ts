import { ABES_RATE_CARD, SYSTEM_PARAMS, type VmSizeId } from "./config";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostOptionBreakdown,
  ElasticityHourPoint,
  ElasticitySimulation,
  EstimationResult,
  MixedPlanResult,
  RecommendationResult,
  RecommendationRuleHit,
  ServiceModel,
  DeploymentModel,
  WorkloadInput,
} from "./types";

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Core formula from Problem Statement:
 * Instances needed in an hour = ceiling(rps / (instance capacity * target utilisation)),
 * never below minimum instances.
 */
export function calculateInstancesNeeded(
  rps: number,
  capacityRps: number,
  targetUtilisation: number = SYSTEM_PARAMS.targetUtilisation,
  minInstances: number = SYSTEM_PARAMS.minInstances
): number {
  const safeRps = Math.max(0, rps);
  const effectiveCap = capacityRps * targetUtilisation;
  const raw = Math.ceil(safeRps / effectiveCap);
  return Math.max(minInstances, raw);
}

/**
 * Simulates 24-hour elastic scaling with 1-hour scale-up delay against fixed peak provisioning.
 */
export function simulateElasticity(
  trafficCurve: number[],
  unitLabel: string,
  unitCapacityRps: number,
  hourlyRate: number
): ElasticitySimulation {
  const { targetUtilisation, minInstances, daysPerMonth, hoursPerDay } = SYSTEM_PARAMS;
  const effectiveCapPerInstance = unitCapacityRps * targetUtilisation;

  const normalized = trafficCurve.slice(0, hoursPerDay).map((v) => Math.max(0, Number(v) || 0));
  while (normalized.length < hoursPerDay) normalized.push(0);

  const needed = normalized.map((rps) =>
    calculateInstancesNeeded(rps, unitCapacityRps, targetUtilisation, minInstances)
  );
  const peakInstances = Math.max(...needed, minInstances);
  const peakRps = Math.max(...normalized, 0);
  const avgRps = round2(normalized.reduce((a, b) => a + b, 0) / hoursPerDay);

  // Model 1-hour scale-up delay:
  // A new instance requested at hour h-1 serves traffic starting from hour h.
  // Scale-down takes effect immediately when demand drops.
  const serving: number[] = [];
  for (let h = 0; h < hoursPerDay; h++) {
    if (h === 0) {
      serving.push(needed[0]);
    } else {
      const readyFromPrevHour = Math.max(needed[h - 1], serving[h - 1]);
      if (needed[h] > readyFromPrevHour) {
        // Scale-up delay prevents new capacity from serving until next hour
        serving.push(readyFromPrevHour);
      } else {
        serving.push(needed[h]);
      }
    }
  }

  const hourly: ElasticityHourPoint[] = normalized.map((rps, hour) => {
    const reqInst = needed[hour];
    const srvInst = serving[hour];
    const srvCap = round2(srvInst * effectiveCapPerInstance);
    const isSlaBreach = srvInst < reqInst;
    const shortfallInstances = Math.max(0, reqInst - srvInst);
    const shortfallRps = isSlaBreach ? round2(Math.max(0, rps - srvCap)) : 0;

    return {
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      rps: round2(rps),
      neededInstances: reqInst,
      servingInstances: srvInst,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps: round2(effectiveCapPerInstance),
      servingCapacityRps: srvCap,
      isSlaBreach,
      shortfallRps,
      shortfallInstances,
      hourlyCostElastic: round2(reqInst * hourlyRate),
      hourlyCostFixed: round2(peakInstances * hourlyRate),
    };
  });

  const totalElasticInstanceHoursPerDay = needed.reduce((a, b) => a + b, 0);
  const totalFixedInstanceHoursPerDay = peakInstances * hoursPerDay;

  const overProvisioningWastePct =
    totalFixedInstanceHoursPerDay > 0
      ? round2(
          ((totalFixedInstanceHoursPerDay - totalElasticInstanceHoursPerDay) /
            totalFixedInstanceHoursPerDay) *
            100
        )
      : 0;

  const monthlyCostFixed = round2(totalFixedInstanceHoursPerDay * hourlyRate * daysPerMonth);
  const monthlyCostElastic = round2(totalElasticInstanceHoursPerDay * hourlyRate * daysPerMonth);
  const moneySavedMonthly = round2(monthlyCostFixed - monthlyCostElastic);
  const moneySavedDaily = round2(moneySavedMonthly / daysPerMonth);

  const slaBreachHours = hourly.filter((h) => h.isSlaBreach);

  return {
    unitLabel,
    unitCapacityRps,
    effectiveCapacityPerInstance: round2(effectiveCapPerInstance),
    hourlyRate,
    peakRps: round2(peakRps),
    avgRps,
    peakInstances,
    totalElasticInstanceHoursPerDay,
    totalFixedInstanceHoursPerDay,
    overProvisioningWastePct,
    monthlyCostFixed,
    monthlyCostElastic,
    moneySavedMonthly,
    moneySavedDaily,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
    hourly,
  };
}

/**
 * Bonus: Finds the cheapest mix of Reserved base instances (40% off, 720h)
 * + On-demand burst instances across all 3 IaaS VM sizes.
 */
export function optimizeMixedPlan(
  trafficCurve: number[],
  forcedVmSize?: VmSizeId
): MixedPlanResult {
  const { hoursPerMonth, daysPerMonth, reservedDiscount } = SYSTEM_PARAMS;
  const sizes: VmSizeId[] = forcedVmSize ? [forcedVmSize] : ["small", "medium", "large"];

  let best: {
    vmSize: VmSizeId;
    vmName: string;
    reservedCount: number;
    peakInstances: number;
    reservedMonthlyCost: number;
    onDemandBurstMonthlyCost: number;
    totalComputeCost: number;
    allOnDemandCost: number;
    allReservedCost: number;
  } | null = null;

  const candidates: MixedPlanResult["candidates"] = [];

  for (const vmSize of sizes) {
    const spec = ABES_RATE_CARD.iaasVms[vmSize];
    const needed = trafficCurve.map((rps) => calculateInstancesNeeded(rps, spec.capacityRps));
    const peakInstances = Math.max(...needed, SYSTEM_PARAMS.minInstances);
    const reservedRate = spec.pricePerHour * (1 - reservedDiscount);

    const allOnDemandCost = round2(
      needed.reduce((sum, n) => sum + n, 0) * spec.pricePerHour * daysPerMonth
    );
    const allReservedCost = round2(peakInstances * reservedRate * hoursPerMonth);

    for (let r = 0; r <= peakInstances; r++) {
      const reservedMonthlyCost = round2(r * reservedRate * hoursPerMonth);
      const burstInstanceHoursPerDay = needed.reduce((sum, n) => sum + Math.max(0, n - r), 0);
      const onDemandBurstMonthlyCost = round2(
        burstInstanceHoursPerDay * spec.pricePerHour * daysPerMonth
      );
      const totalComputeCost = round2(reservedMonthlyCost + onDemandBurstMonthlyCost);

      candidates.push({
        vmSize,
        reservedCount: r,
        computeCost: totalComputeCost,
      });

      if (!best || totalComputeCost < best.totalComputeCost) {
        best = {
          vmSize,
          vmName: spec.name,
          reservedCount: r,
          peakInstances,
          reservedMonthlyCost,
          onDemandBurstMonthlyCost,
          totalComputeCost,
          allOnDemandCost,
          allReservedCost,
        };
      }
    }
  }

  const chosen = best!;
  return {
    vmSize: chosen.vmSize,
    vmName: chosen.vmName,
    reservedCount: chosen.reservedCount,
    peakInstances: chosen.peakInstances,
    reservedMonthlyCost: chosen.reservedMonthlyCost,
    onDemandBurstMonthlyCost: chosen.onDemandBurstMonthlyCost,
    totalComputeCost: chosen.totalComputeCost,
    savingsVsAllOnDemand: round2(chosen.allOnDemandCost - chosen.totalComputeCost),
    savingsVsAllReserved: round2(chosen.allReservedCost - chosen.totalComputeCost),
    candidates,
  };
}

/**
 * Bonus: 48-month cumulative cost comparison showing the month where
 * On-Premise becomes cheaper than each cloud option.
 */
export function calculateBreakEven(
  costs: CostOptionBreakdown[],
  onPremiseServers: number,
  storageCost: number,
  transferCost: number
): BreakEvenAnalysis {
  const oneTime = onPremiseServers * ABES_RATE_CARD.onPremise.oneTimeCost;
  const onPremMonthlyRunning =
    onPremiseServers * ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep +
    storageCost +
    transferCost;

  const getMonthly = (id: CostOptionBreakdown["id"]) =>
    costs.find((c) => c.id === id)?.total ?? 0;

  const iaasOd = getMonthly("iaas-on-demand");
  const iaasRes = getMonthly("iaas-reserved");
  const iaasMix = getMonthly("iaas-mixed");
  const paas = getMonthly("paas");
  const saas = getMonthly("saas");

  const points: BreakEvenPoint[] = [];
  const breakEvenMonths: BreakEvenAnalysis["breakEvenMonths"] = {
    vsIaasOnDemand: null,
    vsIaasReserved: null,
    vsIaasMixed: null,
    vsPaas: null,
    vsSaas: null,
  };

  for (let month = 1; month <= 48; month++) {
    const onPremTotal = round2(oneTime + onPremMonthlyRunning * month);
    const point: BreakEvenPoint = {
      month,
      onPremise: onPremTotal,
      iaasOnDemand: round2(iaasOd * month),
      iaasReserved: round2(iaasRes * month),
      iaasMixed: round2(iaasMix * month),
      paas: round2(paas * month),
      saas: round2(saas * month),
    };
    points.push(point);

    if (breakEvenMonths.vsIaasOnDemand === null && onPremTotal <= point.iaasOnDemand) {
      breakEvenMonths.vsIaasOnDemand = month;
    }
    if (breakEvenMonths.vsIaasReserved === null && onPremTotal <= point.iaasReserved) {
      breakEvenMonths.vsIaasReserved = month;
    }
    if (breakEvenMonths.vsIaasMixed === null && onPremTotal <= point.iaasMixed) {
      breakEvenMonths.vsIaasMixed = month;
    }
    if (breakEvenMonths.vsPaas === null && onPremTotal <= point.paas) {
      breakEvenMonths.vsPaas = month;
    }
    if (breakEvenMonths.vsSaas === null && onPremTotal <= point.saas) {
      breakEvenMonths.vsSaas = month;
    }
  }

  return { points, breakEvenMonths };
}

/**
 * Transparent rule-based recommendation engine.
 * Every rule here is mirrored on the /how-we-decide documentation page.
 */
export function recommendModels(
  workload: WorkloadInput,
  costs: CostOptionBreakdown[],
  elasticity: ElasticitySimulation
): RecommendationResult {
  const peakRps = elasticity.peakRps;
  const avgRps = elasticity.avgRps;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;

  const iaasCost = Math.min(
    costs.find((c) => c.id === "iaas-on-demand")?.total ?? Infinity,
    costs.find((c) => c.id === "iaas-mixed")?.total ?? Infinity
  );
  const paasCost = costs.find((c) => c.id === "paas")?.total ?? Infinity;
  const saasCost = costs.find((c) => c.id === "saas")?.total ?? Infinity;

  let serviceModel: ServiceModel;
  const serviceReasons: string[] = [];

  // Service Model Rules
  const s1OsControl = workload.osControlNeeded;
  const s2LowUsersSaas =
    !workload.osControlNeeded &&
    workload.users > 0 &&
    workload.users <= 50 &&
    saasCost <= paasCost * 1.15 &&
    saasCost <= iaasCost * 1.15;
  const s3HighPeakElastic = !workload.osControlNeeded && peakToAvgRatio >= 2.0;
  const s4CostDrivenPaas = !workload.osControlNeeded && paasCost <= iaasCost;

  if (s1OsControl) {
    serviceModel = "IaaS";
    serviceReasons.push(
      "You require OS-level control (custom kernel, packages, or low-level networking), which only IaaS exposes."
    );
    if (peakToAvgRatio >= 2.0) {
      serviceReasons.push(
        `Your traffic is spiky (peak-to-average ratio ${round2(peakToAvgRatio)}x), so a Reserved + On-Demand IaaS mix is strongly recommended.`
      );
    }
  } else if (s2LowUsersSaas) {
    serviceModel = "SaaS";
    serviceReasons.push(
      `With ${workload.users} users and no OS-level control required, SaaS offers the lowest operational overhead and competitive cost (₹${saasCost.toLocaleString("en-IN")}/month).`
    );
  } else if (s3HighPeakElastic) {
    serviceModel = "PaaS";
    serviceReasons.push(
      `Your workload has spiky demand (peak ${peakRps} req/s vs average ${avgRps} req/s, ratio ${round2(peakToAvgRatio)}x) and no OS control requirement — PaaS handles auto-scaling and runtime management automatically.`
    );
  } else if (s4CostDrivenPaas) {
    serviceModel = "PaaS";
    serviceReasons.push(
      `PaaS is more cost-effective (₹${paasCost.toLocaleString("en-IN")}/mo) than on-demand/mixed IaaS (₹${iaasCost.toLocaleString("en-IN")}/mo) while removing VM maintenance.`
    );
  } else {
    serviceModel = "IaaS";
    serviceReasons.push(
      `IaaS provides lower monthly infrastructure cost (₹${iaasCost.toLocaleString("en-IN")}/mo vs PaaS ₹${paasCost.toLocaleString("en-IN")}/mo) for your steady high-throughput workload.`
    );
  }

  // Deployment Model Rules
  let deploymentModel: DeploymentModel;
  const deploymentReasons: string[] = [];

  const d1Community = Boolean(workload.sharedAcrossInstitutions);
  const d2Hybrid = workload.dataMustStayOnCampus && (peakToAvgRatio >= 1.8 || peakRps > 200);
  const d3Private = workload.dataMustStayOnCampus && !d2Hybrid;
  const d4Public = !workload.dataMustStayOnCampus && !d1Community;

  if (d1Community) {
    deploymentModel = "Community";
    deploymentReasons.push(
      "This workload is shared across multiple institutions with similar compliance needs, making a Community cloud ideal."
    );
  } else if (d2Hybrid) {
    deploymentModel = "Hybrid";
    deploymentReasons.push(
      `Data must remain on campus, yet traffic spikes to ${peakRps} req/s (ratio ${round2(peakToAvgRatio)}x). Keep sensitive data on-premise and burst stateless compute to the public cloud.`
    );
  } else if (d3Private) {
    deploymentModel = "Private";
    deploymentReasons.push(
      "Sensitive data must stay on campus and traffic is predictable enough to run wholly on dedicated private/on-premise infrastructure."
    );
  } else {
    deploymentModel = "Public";
    deploymentReasons.push(
      "No data-residency constraint requires on-campus hosting. Public cloud gives instant elasticity, pay-as-you-go pricing, and zero upfront capex."
    );
  }

  const ruleHits: RecommendationRuleHit[] = [
    {
      id: "S1",
      category: "Service Model",
      condition: "OS-level control needed = true",
      result: "IaaS",
      matched: s1OsControl,
    },
    {
      id: "S2",
      category: "Service Model",
      condition: "No OS control, Users ≤ 50, SaaS cost within 15% of lowest cloud option",
      result: "SaaS",
      matched: s2LowUsersSaas,
    },
    {
      id: "S3",
      category: "Service Model",
      condition: "No OS control & Peak-to-Average traffic ratio ≥ 2.0×",
      result: "PaaS",
      matched: s3HighPeakElastic,
    },
    {
      id: "S4",
      category: "Service Model",
      condition: "No OS control & PaaS total ≤ cheapest IaaS total",
      result: "PaaS",
      matched: !s1OsControl && !s2LowUsersSaas && !s3HighPeakElastic && s4CostDrivenPaas,
    },
    {
      id: "S5",
      category: "Service Model",
      condition: "Otherwise (high/steady traffic where IaaS is cheapest)",
      result: "IaaS",
      matched: !s1OsControl && !s2LowUsersSaas && !s3HighPeakElastic && !s4CostDrivenPaas,
    },
    {
      id: "D1",
      category: "Deployment Model",
      condition: "Shared across multiple institutions = true",
      result: "Community",
      matched: d1Community,
    },
    {
      id: "D2",
      category: "Deployment Model",
      condition: "Data must stay on campus = true AND (Peak/Avg ≥ 1.8× OR Peak > 200 req/s)",
      result: "Hybrid",
      matched: !d1Community && d2Hybrid,
    },
    {
      id: "D3",
      category: "Deployment Model",
      condition: "Data must stay on campus = true with steady/moderate load",
      result: "Private",
      matched: !d1Community && d3Private,
    },
    {
      id: "D4",
      category: "Deployment Model",
      condition: "No on-campus data requirement & single organisation",
      result: "Public",
      matched: d4Public,
    },
  ];

  const summary = `Run this workload on ${deploymentModel} ${serviceModel}. ${serviceReasons[0]} ${deploymentReasons[0]}`;

  return {
    serviceModel,
    deploymentModel,
    confidence: s1OsControl || d2Hybrid || d3Private ? "High" : "Medium",
    summary,
    serviceReasons,
    deploymentReasons,
    ruleHits,
  };
}

/**
 * Main estimation entry point used by both the UI and POST /api/estimate.
 */
export function estimateWorkload(input: WorkloadInput): EstimationResult {
  const { daysPerMonth, hoursPerMonth, reservedDiscount } = SYSTEM_PARAMS;

  const trafficCurve = Array.from({ length: 24 }, (_, i) =>
    Math.max(0, Number(input.trafficCurve[i] ?? 0))
  );
  const users = Math.max(0, Math.round(Number(input.users) || 0));
  const storageGb = Math.max(0, Number(input.storageGb) || 0);
  const dataOutGb = Math.max(0, Number(input.dataOutGb) || 0);

  const storageCost = round2(storageGb * ABES_RATE_CARD.storagePerGbMonth);
  const transferCost = round2(dataOutGb * ABES_RATE_CARD.dataTransferOutPerGb);

  // Evaluate all 3 IaaS VM sizes
  const vmSizes: VmSizeId[] = ["small", "medium", "large"];
  const vmSizeComparison = vmSizes.map((vmSize) => {
    const spec = ABES_RATE_CARD.iaasVms[vmSize];
    const needed = trafficCurve.map((rps) => calculateInstancesNeeded(rps, spec.capacityRps));
    const peakInstances = Math.max(...needed, SYSTEM_PARAMS.minInstances);
    const onDemandCompute = round2(
      needed.reduce((sum, n) => sum + n, 0) * spec.pricePerHour * daysPerMonth
    );
    const reservedCompute = round2(
      peakInstances * spec.pricePerHour * (1 - reservedDiscount) * hoursPerMonth
    );
    const mix = optimizeMixedPlan(trafficCurve, vmSize);

    return {
      vmSize,
      name: spec.name,
      onDemandCompute,
      reservedCompute,
      mixedCompute: mix.totalComputeCost,
      mixedReservedCount: mix.reservedCount,
      peakInstances,
    };
  });

  // Select preferred VM size or lowest on-demand cost VM size
  const selectedVmSize: VmSizeId =
    input.preferredVmSize && vmSizes.includes(input.preferredVmSize)
      ? input.preferredVmSize
      : vmSizeComparison.reduce((best, cur) =>
          cur.onDemandCompute < best.onDemandCompute ? cur : best
        ).vmSize;

  const selectedVmRow = vmSizeComparison.find((v) => v.vmSize === selectedVmSize)!;
  const selectedVmSpec = ABES_RATE_CARD.iaasVms[selectedVmSize];

  // Elasticity simulator on the selected IaaS VM size
  const elasticity = simulateElasticity(
    trafficCurve,
    selectedVmSpec.name,
    selectedVmSpec.capacityRps,
    selectedVmSpec.pricePerHour
  );

  // Optimal mixed plan (across all VM sizes, or restricted to preferredVmSize if selected)
  const mixedPlan = optimizeMixedPlan(trafficCurve, input.preferredVmSize);

  // PaaS cost
  const paasNeeded = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, ABES_RATE_CARD.paas.capacityRps)
  );
  const paasPeak = Math.max(...paasNeeded, SYSTEM_PARAMS.minInstances);
  const paasCompute = round2(
    paasNeeded.reduce((sum, n) => sum + n, 0) * ABES_RATE_CARD.paas.pricePerHour * daysPerMonth
  );

  // SaaS cost
  const saasCompute = round2(users * ABES_RATE_CARD.saas.pricePerUserPerMonth);

  // On-premise cost (= VM Large servers sufficient for peak)
  const peakRps = Math.max(...trafficCurve, 0);
  const onPremServers = calculateInstancesNeeded(peakRps, ABES_RATE_CARD.onPremise.capacityRps);
  const onPremCompute = round2(
    onPremServers *
      (ABES_RATE_CARD.onPremise.monthlyAmortised + ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep)
  );

  const costs: CostOptionBreakdown[] = [
    {
      id: "iaas-on-demand",
      label: "On-Demand IaaS",
      category: "IaaS",
      subtitle: `${selectedVmSpec.name} · Elastic`,
      compute: selectedVmRow.onDemandCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(selectedVmRow.onDemandCompute + storageCost + transferCost),
      instancesPeak: selectedVmRow.peakInstances,
      vmSize: selectedVmSize,
      notes: "Pay only for needed instance-hours across the 24h traffic curve.",
    },
    {
      id: "iaas-reserved",
      label: "Reserved IaaS",
      category: "IaaS",
      subtitle: `${selectedVmSpec.name} · 40% off (720h)`,
      compute: selectedVmRow.reservedCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(selectedVmRow.reservedCompute + storageCost + transferCost),
      instancesPeak: selectedVmRow.peakInstances,
      vmSize: selectedVmSize,
      reservedCount: selectedVmRow.peakInstances,
      notes: "Fixed peak capacity reserved for all 720 hours of the month.",
    },
    {
      id: "iaas-mixed",
      label: "Mixed IaaS Plan",
      category: "IaaS",
      subtitle: `${mixedPlan.vmName} · ${mixedPlan.reservedCount} res + burst`,
      compute: mixedPlan.totalComputeCost,
      storage: storageCost,
      transfer: transferCost,
      total: round2(mixedPlan.totalComputeCost + storageCost + transferCost),
      instancesPeak: mixedPlan.peakInstances,
      vmSize: mixedPlan.vmSize,
      reservedCount: mixedPlan.reservedCount,
      notes: `Auto-optimised base (${mixedPlan.reservedCount} reserved) + on-demand peaks.`,
    },
    {
      id: "paas",
      label: "PaaS App Instances",
      category: "PaaS",
      subtitle: `150 req/s · ₹6/hr elastic`,
      compute: paasCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(paasCompute + storageCost + transferCost),
      instancesPeak: paasPeak,
      notes: "Managed runtime scaling one instance at a time.",
    },
    {
      id: "saas",
      label: "SaaS Subscription",
      category: "SaaS",
      subtitle: `₹150 × ${users} users/mo`,
      compute: saasCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(saasCompute + storageCost + transferCost),
      instancesPeak: 0,
      notes: "Unlimited request capacity; per-user licensing.",
    },
    {
      id: "on-premise",
      label: "On-Premise Server",
      category: "On-Premise",
      subtitle: `${onPremServers} × server (= VM Large)`,
      compute: onPremCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(onPremCompute + storageCost + transferCost),
      instancesPeak: onPremServers,
      notes: "₹2,40,000 amortised over 36 mo + ₹3,000/mo power & upkeep per server.",
    },
  ];

  // Mark cheapest option
  let cheapest = costs[0];
  for (const c of costs) {
    if (c.total < cheapest.total) cheapest = c;
  }
  cheapest.isCheapest = true;

  const recommendation = recommendModels(
    { ...input, users, trafficCurve, storageGb, dataOutGb },
    costs,
    elasticity
  );

  const breakEven = calculateBreakEven(costs, onPremServers, storageCost, transferCost);

  return {
    workload: {
      name: input.name?.trim() || "Untitled Workload",
      users,
      trafficCurve,
      storageGb,
      dataOutGb,
      osControlNeeded: Boolean(input.osControlNeeded),
      dataMustStayOnCampus: Boolean(input.dataMustStayOnCampus),
      preferredVmSize: input.preferredVmSize,
      sharedAcrossInstitutions: input.sharedAcrossInstitutions,
    },
    selectedVmSize,
    cheapestOptionId: cheapest.id,
    costs,
    vmSizeComparison,
    recommendation,
    elasticity,
    mixedPlan,
    breakEven,
    generatedAt: new Date().toISOString(),
  };
}
