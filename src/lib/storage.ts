import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { Pool } from "pg";
import type { SavedScenario, WorkloadInput } from "./types";
import { estimateWorkload } from "./calculator";
import { WORKLOAD_TEMPLATES } from "./templates";

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "scenarios.json");

let pgPool: Pool | null = null;
let pgInitialized = false;

function getPgPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url || !url.trim()) return null;
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: url,
      ssl: url.includes("localhost") ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return pgPool;
}

async function ensurePgTable(pool: Pool) {
  if (pgInitialized) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cloudwise_scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      workload JSONB NOT NULL,
      estimation JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  pgInitialized = true;
}

function createSeedScenarios(): SavedScenario[] {
  return WORKLOAD_TEMPLATES.slice(0, 3).map((tpl, idx) => {
    const estimation = estimateWorkload(tpl.workload);
    return {
      id: `demo-${tpl.id}`,
      name: tpl.workload.name || tpl.name,
      workload: tpl.workload,
      estimation,
      createdAt: new Date(Date.now() - (3 - idx) * 3600_000).toISOString(),
    };
  });
}

async function readLocalScenarios(): Promise<SavedScenario[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Seed initial demo scenarios on first run
    const seeds = createSeedScenarios();
    await writeLocalScenarios(seeds);
    return seeds;
  }
  return [];
}

async function writeLocalScenarios(items: SavedScenario[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

export async function listScenarios(): Promise<{
  scenarios: SavedScenario[];
  storageBackend: "postgres" | "local-file";
}> {
  const pool = getPgPool();
  if (pool) {
    await ensurePgTable(pool);
    const res = await pool.query(
      `SELECT id, name, workload, estimation, created_at FROM cloudwise_scenarios ORDER BY created_at DESC LIMIT 100`
    );
    return {
      storageBackend: "postgres",
      scenarios: res.rows.map((r) => ({
        id: r.id,
        name: r.name,
        workload: r.workload,
        estimation: r.estimation,
        createdAt: new Date(r.created_at).toISOString(),
      })),
    };
  }

  const scenarios = await readLocalScenarios();
  return {
    storageBackend: "local-file",
    scenarios: scenarios.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  };
}

export async function getScenarioById(id: string): Promise<SavedScenario | null> {
  const pool = getPgPool();
  if (pool) {
    await ensurePgTable(pool);
    const res = await pool.query(
      `SELECT id, name, workload, estimation, created_at FROM cloudwise_scenarios WHERE id = $1`,
      [id]
    );
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      name: r.name,
      workload: r.workload,
      estimation: r.estimation,
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  const scenarios = await readLocalScenarios();
  return scenarios.find((s) => s.id === id) ?? null;
}

export async function saveScenario(workload: WorkloadInput): Promise<SavedScenario> {
  const id = crypto.randomBytes(4).toString("hex");
  const estimation = estimateWorkload(workload);
  const name = (workload.name || "Untitled Scenario").trim();
  const createdAt = new Date().toISOString();
  const scenario: SavedScenario = {
    id,
    name,
    workload: estimation.workload,
    estimation,
    createdAt,
  };

  const pool = getPgPool();
  if (pool) {
    await ensurePgTable(pool);
    await pool.query(
      `INSERT INTO cloudwise_scenarios (id, name, workload, estimation, created_at) VALUES ($1, $2, $3, $4, $5)`,
      [id, name, JSON.stringify(scenario.workload), JSON.stringify(estimation), createdAt]
    );
    return scenario;
  }

  const existing = await readLocalScenarios();
  existing.unshift(scenario);
  await writeLocalScenarios(existing);
  return scenario;
}

export async function deleteScenario(id: string): Promise<boolean> {
  const pool = getPgPool();
  if (pool) {
    await ensurePgTable(pool);
    const res = await pool.query(`DELETE FROM cloudwise_scenarios WHERE id = $1`, [id]);
    return (res.rowCount ?? 0) > 0;
  }

  const existing = await readLocalScenarios();
  const next = existing.filter((s) => s.id !== id);
  if (next.length === existing.length) return false;
  await writeLocalScenarios(next);
  return true;
}
