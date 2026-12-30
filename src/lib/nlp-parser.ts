import type { WorkloadInput } from "./types";
import { WORKLOAD_TEMPLATES } from "./templates";

/**
 * Deterministic natural-language workload parser.
 * Turns plain English descriptions into structured WorkloadInput.
 * Works offline / zero-cost with no external API key required.
 */
export function parseWorkloadFromText(text: string): {
  workload: WorkloadInput;
  notes: string[];
  source: "local-nlp" | "huggingface";
} {
  const lower = text.toLowerCase();
  const notes: string[] = [];

  // 1. Pick base curve from domain keywords
  let base = WORKLOAD_TEMPLATES[1].workload;
  if (/(erp|college|university|student|campus|attendance|school)/.test(lower)) {
    base = WORKLOAD_TEMPLATES[0].workload;
    notes.push("Applied College ERP daytime traffic curve");
  } else if (/(exam|quiz|test|result|portal)/.test(lower)) {
    base = WORKLOAD_TEMPLATES[4].workload;
    notes.push("Applied Exam Portal peak-burst curve");
  } else if (/(food|delivery|restaurant|lunch|dinner|swiggy|zomato)/.test(lower)) {
    base = WORKLOAD_TEMPLATES[1].workload;
    notes.push("Applied Food Delivery lunch/dinner spike curve");
  } else if (/(ml|ai|gpu|model|inference|video|analytics|linux|docker|kubernetes)/.test(lower)) {
    base = WORKLOAD_TEMPLATES[3].workload;
    notes.push("Applied steady high-throughput compute curve");
  } else if (/(startup|mvp|crm|internal|small|prototype|blog)/.test(lower)) {
    base = WORKLOAD_TEMPLATES[2].workload;
    notes.push("Applied Lean SaaS MVP daytime curve");
  }

  // 2. Extract users
  let users = base.users;
  const userMatch = lower.match(/(\d[\d,]*)\s*(users?|students?|employees?|customers?|people|seats?)/);
  if (userMatch) {
    users = Math.max(1, parseInt(userMatch[1].replace(/,/g, ""), 10));
    notes.push(`Parsed users: ${users}`);
  }

  // 3. Extract storage GB (supports TB)
  let storageGb = base.storageGb;
  const storageTbMatch = lower.match(/(\d+(?:\.\d+)?)\s*tb\s*(?:of\s*)?(?:storage|disk|data|db|database)?/);
  const storageGbMatch = lower.match(/(\d[\d,]*)\s*gb\s*(?:of\s*)?(?:storage|disk|db|database|files?)/);
  if (storageTbMatch) {
    storageGb = Math.round(parseFloat(storageTbMatch[1]) * 1000);
    notes.push(`Parsed storage: ${storageGb} GB`);
  } else if (storageGbMatch) {
    storageGb = Math.max(0, parseInt(storageGbMatch[1].replace(/,/g, ""), 10));
    notes.push(`Parsed storage: ${storageGb} GB`);
  }

  // 4. Extract data transfer out GB
  let dataOutGb = base.dataOutGb;
  const transferMatch = lower.match(
    /(\d[\d,]*)\s*gb\s*(?:of\s*)?(?:data[- ]?out|transfer|egress|bandwidth|outbound)/
  );
  if (transferMatch) {
    dataOutGb = Math.max(0, parseInt(transferMatch[1].replace(/,/g, ""), 10));
    notes.push(`Parsed data transfer out: ${dataOutGb} GB`);
  }

  // 5. Extract peak req/s and scale the base curve proportionally
  let trafficCurve = [...base.trafficCurve];
  const rpsMatch = lower.match(/(?:peak\s*)?(\d[\d,]*)\s*(?:req\/s|rps|requests?\s*(?:per|\/)\s*s(?:ec(?:ond)?)?)/);
  if (rpsMatch) {
    const desiredPeak = Math.max(1, parseInt(rpsMatch[1].replace(/,/g, ""), 10));
    const currentPeak = Math.max(...trafficCurve, 1);
    const ratio = desiredPeak / currentPeak;
    trafficCurve = trafficCurve.map((v) => Math.max(1, Math.round(v * ratio)));
    notes.push(`Scaled 24h curve to peak ${desiredPeak} req/s`);
  }

  // 6. OS-level control
  let osControlNeeded = base.osControlNeeded;
  if (/(no os[- ]?level|no os control|managed only|serverless|no custom os)/.test(lower)) {
    osControlNeeded = false;
    notes.push("OS-level control: No");
  } else if (/(os[- ]?level|root access|custom kernel|custom os|ssh access|gpu driver|full vm control)/.test(lower)) {
    osControlNeeded = true;
    notes.push("OS-level control: Yes");
  }

  // 7. Data residency / on-campus
  let dataMustStayOnCampus = base.dataMustStayOnCampus;
  if (/(public cloud only|no on[- ]?campus|no residency|anywhere|global cloud)/.test(lower)) {
    dataMustStayOnCampus = false;
    notes.push("On-campus data residency: No");
  } else if (/(on[- ]?campus|stay local|local data|private only|compliance|strict residency|on[- ]?prem)/.test(lower)) {
    dataMustStayOnCampus = true;
    notes.push("On-campus data residency: Yes");
  }

  // 8. Name heuristic
  const cleanedName = text
    .trim()
    .replace(/[.!?].*$/, "")
    .slice(0, 48);

  return {
    workload: {
      name: cleanedName.length > 3 ? cleanedName : base.name,
      users,
      trafficCurve,
      storageGb,
      dataOutGb,
      osControlNeeded,
      dataMustStayOnCampus,
    },
    notes: notes.length > 0 ? notes : ["Applied balanced default startup profile"],
    source: "local-nlp",
  };
}
