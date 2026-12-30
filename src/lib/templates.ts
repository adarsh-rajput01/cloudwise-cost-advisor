import type { WorkloadInput } from "./types";

export interface WorkloadTemplate {
  id: string;
  name: string;
  badge: string;
  description: string;
  workload: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    badge: "Campus",
    description: "Sharp 9 AM – 5 PM student/faculty traffic with on-campus data policy.",
    workload: {
      name: "ABES College ERP",
      users: 1200,
      trafficCurve: [
        15, 10, 8, 8, 12, 25, 60, 140, 280, 360, 340, 310,
        290, 320, 350, 330, 270, 180, 110, 85, 65, 45, 30, 20,
      ],
      storageGb: 500,
      dataOutGb: 180,
      osControlNeeded: false,
      dataMustStayOnCampus: true,
    },
  },
  {
    id: "food-delivery",
    name: "Food Delivery App",
    badge: "Startup",
    description: "Twin lunch & dinner spikes ideal for elastic scaling and auto-bursting.",
    workload: {
      name: "CampusBites Food Delivery",
      users: 450,
      trafficCurve: [
        25, 15, 10, 10, 12, 20, 35, 65, 95, 110, 140, 260,
        380, 320, 160, 120, 140, 210, 340, 440, 410, 280, 140, 55,
      ],
      storageGb: 250,
      dataOutGb: 320,
      osControlNeeded: false,
      dataMustStayOnCampus: false,
    },
  },
  {
    id: "saas-mvp",
    name: "Incubation SaaS MVP",
    badge: "Lean",
    description: "Small team internal tool with gentle daytime load and low storage.",
    workload: {
      name: "ABES Incubation CRM",
      users: 35,
      trafficCurve: [
        5, 5, 4, 4, 5, 8, 15, 25, 45, 65, 70, 68,
        55, 62, 72, 65, 50, 35, 22, 16, 12, 10, 8, 6,
      ],
      storageGb: 80,
      dataOutGb: 40,
      osControlNeeded: false,
      dataMustStayOnCampus: false,
    },
  },
  {
    id: "ml-inference",
    name: "Custom AI/OS Backend",
    badge: "Heavy",
    description: "Steady high throughput requiring custom Linux drivers and OS-level control.",
    workload: {
      name: "VisionGuard Inference API",
      users: 180,
      trafficCurve: [
        180, 175, 170, 165, 170, 185, 210, 240, 280, 310, 320, 330,
        325, 315, 320, 330, 310, 280, 250, 230, 215, 200, 190, 185,
      ],
      storageGb: 1200,
      dataOutGb: 950,
      osControlNeeded: true,
      dataMustStayOnCampus: false,
    },
  },
  {
    id: "exam-portal",
    name: "University Exam Portal",
    badge: "Spiky",
    description: "Massive 10 AM – 1 PM exam surge that causes classic scale-up delay SLA breaches.",
    workload: {
      name: "Semester Online Exam Portal",
      users: 2500,
      trafficCurve: [
        10, 8, 8, 8, 10, 15, 30, 60, 120, 480, 560, 540,
        490, 160, 90, 110, 130, 95, 60, 40, 30, 22, 16, 12,
      ],
      storageGb: 350,
      dataOutGb: 420,
      osControlNeeded: false,
      dataMustStayOnCampus: true,
    },
  },
];

export const DEFAULT_WORKLOAD: WorkloadInput = WORKLOAD_TEMPLATES[1].workload;
