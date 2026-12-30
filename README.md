# CloudWise — Service-Model & Cost Advisor

> A web application that recommends a cloud service model (IaaS/PaaS/SaaS) and deployment model, compares monthly costs on the ABES Cloud rate card, and simulates 24-hour elastic scaling with scale-up delay SLA tracking.

---

## 1. Project Overview
- **Project Name:** CloudWise
- **Name:** Adarsh
- **Roll Number:** `2500320100058`
- **Problem Chosen:** Problem 2 — CloudWise (Service-Model and Cost Advisor)
- **Summary:** Cloud workload advisor comparing costs, elasticity, break-even, and optimal reserved/on-demand plans.

### Important Links
- **Live Demo:** https://cloudwise-cost-advisor-mu.vercel.app/
- **Health Check:** https://cloudwise-cost-advisor-mu.vercel.app/health
- **GitHub Repository:** https://github.com/adarsh-rajput01/cloudwise-cost-advisor
- **Architecture Diagram:** https://cloudwise-cost-advisor-mu.vercel.app/architecture-diagram.svg

---

## 2. System Parameters

All parameters live in a single source-of-truth config file: [`src/lib/config.ts`](./src/lib/config.ts).

| Parameter | Value |
| :--- | :--- |
| **Target utilisation** | `70%` per instance (`0.7`) |
| **Minimum instances** | `1`, at every hour |
| **Scale-up delay** | `1 hour` (a new instance serves traffic from the next hour) |
| **Billing month** | `30 days` (`720 hours`) |
| **Reserved IaaS discount** | `40% off`, charged for all `720 hours` |
| **On-premise amortisation** | `₹2,40,000` over `36 months` + `₹3,000/month` power & upkeep |

**Core Formula:**
```text
instances_needed(hour) = max(min_instances, ceiling(requests_per_second ÷ (instance_capacity × target_utilisation)))
```

---

## 3. Technical Architecture

```mermaid
flowchart LR
    U[Browser / User] --> UI[Next.js App Router UI<br/>React 19 + Tailwind CSS + Recharts]
    UI --> API[Next.js Route Handlers<br/>Serverless REST API]
    API --> CALC[Pure TypeScript Engine<br/>src/lib/calculator.ts]
    CALC --> CFG[Config & Rate Card<br/>src/lib/config.ts]
    API --> DB[(PostgreSQL / Neon / Supabase<br/>Local JSON Fallback in Dev)]
    UI --> PDF[Client PDF Generator<br/>jsPDF + AutoTable]
```

| Layer | Technology | Service Model | Why |
| :--- | :--- | :--- | :--- |
| **Frontend (UI)** | Next.js 15, Tailwind CSS, Recharts | PaaS / Serverless (Vercel Hobby) | Zero server ops, CDN-cached static assets, instant previews |
| **Backend (API)** | Next.js Route Handlers + Zod | Serverless Functions (PaaS/FaaS) | Stateless execution, automatic scale-to-zero, zero idle cost |
| **Database** | PostgreSQL (Neon / Supabase) with automatic local `.data/scenarios.json` fallback | DBaaS (PaaS) | Managed backups, connection pooling, persists across redeploys |
| **PDF Reports** | jsPDF + jsPDF-AutoTable | Client-side | Instant downloads with zero server load |
| **Source Code** | GitHub | SaaS | Version control & CI/CD integration |

---

## 4. Features Implemented

### Must-Have Features
1. **Workload Form**: Users, 24-hour editable traffic curve with visual bar previews, 5 built-in templates (College ERP, Food Delivery App, Incubation SaaS MVP, Custom AI/OS Backend, University Exam Portal), storage GB, data-out GB, OS-level control toggle, on-campus residency toggle, and VM size selector.
2. **Recommendation Engine & `/how-we-decide`**: Transparent rule-based recommendation for both Service Model (`IaaS`, `PaaS`, `SaaS`) and Deployment Model (`Public`, `Private`, `Hybrid`, `Community`) with human-readable explanations.
3. **Monthly Cost Comparison**: Stacked bar chart & full breakdown table comparing On-Demand IaaS, Reserved IaaS, Mixed IaaS, PaaS, SaaS, and On-Premise with **Compute**, **Storage**, and **Data Transfer Out** separated.
4. **24-Hour Elasticity Simulator**: Interactive chart plotting instances needed vs. serving instances (with 1-hour scale-up delay) vs. fixed peak provisioning, displaying over-provisioning waste %, monthly/daily money saved, and every SLA breach hour.
5. **Saved Scenarios**: Persisted scenarios with unique shareable URLs (`/scenario/{id}`).
6. **Side-by-Side Comparison (`/compare`)**: Compare any two saved scenarios across costs, recommendations, elasticity waste, and SLA breaches.
7. **REST API & Playground (`/api-docs`)**: Interactive API docs with a live JSON tester for `POST /api/estimate`.

### Bonus Features
- **Break-Even Chart**: 48-month cumulative cost chart identifying the exact month when On-Premise becomes cheaper than each cloud option.
- **Mixed Plan Optimiser**: Automatically evaluates every `(VM size, reserved count)` combination to find the cheapest blend of reserved base load + on-demand peaks.
- **PDF Report Export**: One-click clean PDF scenario report download.
- **Plain-English Workload Parser**: Describe a workload in natural English (e.g., *"College ERP for 1200 students, peak 350 req/s, 500 GB storage, data must stay on campus"*) to auto-fill the form.

---

## 5. Scaling to 800 Concurrent Users

If 800 users open CloudWise simultaneously:
- **Cost & elasticity math** runs safely in each user's browser or stateless serverless invocation — zero shared in-memory state.
- **First bottleneck:** The free-tier PostgreSQL connection limit during concurrent scenario saves (`POST /api/scenarios`).
- **How elasticity handles it:** Serverless functions auto-scale horizontally per request, and using Neon/Supabase pooled connection strings keeps database connections bounded and reliable.

---

## 6. Setup & API

### Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### Environment Variables (`.env.example`)
| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | Optional PostgreSQL URL (Neon/Supabase). Leave empty to use automatic local `.data/scenarios.json` persistence. |
| `ROLL_NO` | Roll number returned by `GET /health`. |
| `GIT_COMMIT` | Optional commit short SHA returned by `GET /health`. |
| `HUGGINGFACE_API_KEY` | Optional key for extended AI parsing (works offline without any key). |

### API Endpoints
- `GET /health` — Health check returning `{ roll_no, problem: 2, commit, status, timestamp }`
- `POST /api/estimate` — Validates workload JSON and returns full cost breakdown, recommendation, elasticity simulation, mixed plan, and break-even data
- `GET /api/scenarios` — Lists all saved scenarios
- `POST /api/scenarios` — Saves a workload scenario and returns `{ id, url, scenario }`
- `GET /api/scenarios/:id` — Returns a single saved scenario
- `DELETE /api/scenarios/:id` — Deletes a saved scenario
- `POST /api/parse-workload` — Parses plain-English workload descriptions into structured JSON

#### Example `POST /api/estimate`
```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Food Delivery Test",
    "users": 450,
    "trafficCurve": [20,15,10,10,15,25,45,80,120,160,210,260,320,290,180,140,170,230,310,380,340,220,110,45],
    "storageGb": 250,
    "dataOutGb": 180,
    "osControlNeeded": false,
    "dataMustStayOnCampus": false
  }'
```
