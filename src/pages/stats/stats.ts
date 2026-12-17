import { getBloodPressureRecords } from "../../services/api";
import type { BloodPressureRecord } from "../../types/blood-pressure";
import template from "./stats.html?raw";

type Period = "week" | "month" | "year";
let period: Period = "month";
let records: BloodPressureRecord[] = [];

export function renderStatsPage(): string { return template; }

export function initializeStatsPage(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-stats-period]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.dataset.statsPeriod as Period | undefined;
      if (!next) return;
      period = next;
      document.querySelectorAll("[data-stats-period]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      renderStats();
    });
  });
  void getBloodPressureRecords().then((items) => {
    records = [...items].sort((a, b) => getDate(b).getTime() - getDate(a).getTime());
    renderStats();
  }).catch(() => {
    const chart = document.getElementById("statsChart");
    if (chart) chart.textContent = "No se pudieron cargar las mediciones.";
  });
}

function renderStats(): void {
  const days = period === "week" ? 7 : period === "month" ? 30 : 365;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const selected = records.filter((record) => getDate(record) >= cutoff);
  const average = (key: "sistolica" | "diastolica" | "pulso") =>
    selected.length ? Math.round(selected.reduce((sum, item) => sum + Number(item[key]), 0) / selected.length) : "--";
  setText("averageSystolic", String(average("sistolica")));
  setText("averageDiastolic", String(average("diastolica")));
  setText("averagePulse", String(average("pulso")));
  const insight = document.getElementById("statsInsight");
  if (insight) insight.textContent = selected.length
    ? "Consulta estos promedios junto con tu profesional de salud; una lectura aislada no determina tu estado."
    : "Aún no hay mediciones en este período.";
  const chart = document.getElementById("statsChart");
  if (!chart) return;
  if (!selected.length) { chart.textContent = "Sin mediciones en este período"; return; }
  const points = selected.slice(0, 12).reverse();
  const max = Math.max(160, ...points.map((r) => Number(r.sistolica)));
  const min = Math.min(50, ...points.map((r) => Number(r.diastolica)));
  const y = (value: number) => 150 - ((value - min) / Math.max(1, max - min)) * 120;
  const x = (index: number) => 12 + index * (276 / Math.max(1, points.length - 1));
  const line = (key: "sistolica" | "diastolica") => points.map((r, i) => `${i ? "L" : "M"} ${x(i)} ${y(Number(r[key]))}`).join(" ");
  chart.innerHTML = `<svg viewBox="0 0 300 180" role="img" aria-label="Tendencia de presión sistólica y diastólica"><path d="${line("sistolica")}" fill="none" stroke="#1678c8" stroke-width="3" stroke-linecap="round"/><path d="${line("diastolica")}" fill="none" stroke="#18a66a" stroke-width="3" stroke-linecap="round"/>${points.map((r,i)=>`<circle cx="${x(i)}" cy="${y(Number(r.sistolica))}" r="3.5" fill="#1678c8"/><circle cx="${x(i)}" cy="${y(Number(r.diastolica))}" r="3.5" fill="#18a66a"/>`).join("")}</svg><div class="stats-legend"><span><i></i>Sistólica</span><span><i></i>Diastólica</span></div>`;
}
function getDate(record: BloodPressureRecord): Date { return new Date(`${record.fecha}T${record.hora || "00:00"}:00`); }
function setText(id: string, value: string): void { const node = document.getElementById(id); if (node) node.textContent = value; }
