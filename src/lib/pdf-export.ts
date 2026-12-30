import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { EstimationResult } from "./types";
import { SYSTEM_PARAMS } from "./config";

function pdfINR(val: number): string {
  return `Rs. ${Math.round(val).toLocaleString("en-IN")}`;
}

export function exportScenarioPdf(result: EstimationResult, shareUrl?: string) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, pageWidth, 84, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("CloudWise — Cost & Architecture Report", 40, 38);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Scenario: ${result.workload.name}   |   Generated: ${new Date(result.generatedAt).toLocaleString("en-IN")}`,
    40,
    58
  );
  if (shareUrl) {
    doc.text(`Share URL: ${shareUrl}`, 40, 72);
  }

  // Recommendation Summary Box
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(40, 102, pageWidth - 80, 68, 6, 6, "F");
  doc.setTextColor(49, 46, 129);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(
    `Recommended: ${result.recommendation.deploymentModel} ${result.recommendation.serviceModel}`,
    54,
    124
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(result.recommendation.summary, pageWidth - 110);
  doc.text(summaryLines, 54, 142);

  // Workload Inputs Table
  autoTable(doc, {
    startY: 186,
    head: [["Workload Parameter", "Value", "System Parameter", "Value"]],
    body: [
      ["Users", `${result.workload.users.toLocaleString("en-IN")}`, "Target Utilisation", `${SYSTEM_PARAMS.targetUtilisation * 100}%`],
      ["Peak / Avg Traffic", `${result.elasticity.peakRps} / ${result.elasticity.avgRps} req/s`, "Minimum Instances", `${SYSTEM_PARAMS.minInstances}`],
      ["Storage", `${result.workload.storageGb} GB`, "Scale-Up Delay", `${SYSTEM_PARAMS.scaleUpDelayHours} hour`],
      ["Data Transfer Out", `${result.workload.dataOutGb} GB`, "Billing Month", `${SYSTEM_PARAMS.daysPerMonth} days (${SYSTEM_PARAMS.hoursPerMonth}h)`],
      ["OS-Level Control", result.workload.osControlNeeded ? "Required" : "Not Required", "Data On Campus", result.workload.dataMustStayOnCampus ? "Yes (Residency)" : "No"],
    ],
    theme: "grid",
    headStyles: { fillColor: [51, 65, 85], fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  // Cost Comparison Table
  const costStartY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Monthly Cost Comparison (ABES Cloud Rate Card)", 40, costStartY);

  autoTable(doc, {
    startY: costStartY + 8,
    head: [["Option", "Compute", "Storage", "Data Out", "Total / Month"]],
    body: result.costs.map((c) => [
      `${c.label}${c.isCheapest ? " (Cheapest)" : ""}`,
      pdfINR(c.compute),
      pdfINR(c.storage),
      pdfINR(c.transfer),
      pdfINR(c.total),
    ]),
    theme: "striped",
    headStyles: { fillColor: [79, 70, 229], fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  // Elasticity & Mixed Plan Summary
  const elStartY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Elasticity Simulation & Optimised Mixed Plan", 40, elStartY);

  autoTable(doc, {
    startY: elStartY + 8,
    head: [["Metric", "Value"]],
    body: [
      ["Evaluated Compute Unit", `${result.elasticity.unitLabel} (Effective cap: ${result.elasticity.effectiveCapacityPerInstance} req/s @ 70%)`],
      ["Fixed Peak Provisioning Instances", `${result.elasticity.peakInstances} instances (${result.elasticity.totalFixedInstanceHoursPerDay} inst-hrs/day)`],
      ["Elastic Provisioning Usage", `${result.elasticity.totalElasticInstanceHoursPerDay} inst-hrs/day`],
      ["Over-Provisioning Waste", `${result.elasticity.overProvisioningWastePct}%`],
      ["Money Saved by Scaling", `${pdfINR(result.elasticity.moneySavedMonthly)} / month (${pdfINR(result.elasticity.moneySavedDaily)} / day)`],
      ["SLA Breach Hours (1h Scale-Up Delay)", `${result.elasticity.slaBreachCount} hour(s)${result.elasticity.slaBreachCount > 0 ? ": " + result.elasticity.slaBreachHours.map((h) => h.label).join(", ") : ""}`],
      ["Best Mixed Plan (Bonus)", `${result.mixedPlan.vmName}: ${result.mixedPlan.reservedCount} Reserved + On-Demand peaks (${pdfINR(result.mixedPlan.totalComputeCost)}/mo compute)`],
      ["Break-Even vs On-Demand IaaS", result.breakEven.breakEvenMonths.vsIaasOnDemand ? `Month ${result.breakEven.breakEvenMonths.vsIaasOnDemand}` : "Not within 48 months"],
    ],
    theme: "grid",
    headStyles: { fillColor: [16, 185, 129], fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "ABES Cloud Rate Card — All prices are simulated for educational evaluation only.",
    40,
    doc.internal.pageSize.getHeight() - 24
  );

  const safeName = (result.workload.name || "cloudwise-report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`${safeName || "cloudwise"}-report.pdf`);
}
