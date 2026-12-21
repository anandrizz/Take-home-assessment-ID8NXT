import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  timestamp,
  date,
} from "drizzle-orm/pg-core";

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  region: text("region").notNull(),
  tier: text("tier").notNull(),
  sloP95Ms: integer("slo_p95_ms").notNull(),
  sloErrorRatePct: doublePrecision("slo_error_rate_pct").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const serviceDailyMetrics = pgTable("service_daily_metrics", {
  id: serial("id").primaryKey(),
  serviceSlug: text("service_slug").notNull(),
  metricDate: date("metric_date").notNull(),
  region: text("region").notNull(),
  requests: integer("requests").notNull(),
  errors: integer("errors").notNull(),
  p95LatencyMs: doublePrecision("p95_latency_ms"),
  costUsd: doublePrecision("cost_usd").notNull(),
  ingestedAt: timestamp("ingested_at").defaultNow().notNull(),
});

export type ServiceRow = typeof services.$inferSelect;
export type ServiceDailyMetricRow = typeof serviceDailyMetrics.$inferSelect;
