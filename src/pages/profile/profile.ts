import profileTemplate from "./profile.html?raw";
import { getBloodPressureRecords } from "../../services/api";

export function renderProfilePage(): string { return profileTemplate; }

export function initializeProfilePage(): void {
  const reminder = document.getElementById("reminderEnabled") as HTMLInputElement | null;
  const feedback = document.getElementById("settingsFeedback");
  if (reminder) {
    reminder.checked = localStorage.getItem("pressure-reminders") === "enabled";
    reminder.addEventListener("change", async () => {
      if (reminder.checked && "Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      localStorage.setItem("pressure-reminders", reminder.checked ? "enabled" : "disabled");
      if (feedback) feedback.textContent = reminder.checked
        ? "Preferencia guardada. La entrega de avisos depende de los permisos y del soporte de notificaciones del dispositivo."
        : "Recordatorios desactivados.";
    });
  }
  document.getElementById("exportMeasurements")?.addEventListener("click", () => { void exportMeasurements(); });
  document.getElementById("aboutApp")?.addEventListener("click", () => {
    if (feedback) feedback.textContent = "Presión Control · Registro personal de presión arterial.";
  });
}

async function exportMeasurements(): Promise<void> {
  const feedback = document.getElementById("settingsFeedback");
  try {
    const records = await getBloodPressureRecords();
    const rows = ["Fecha,Hora,Sistolica,Diastolica,Pulso,Brazo,Observaciones",
      ...records.map((r) => [r.fecha, r.hora, r.sistolica, r.diastolica, r.pulso, r.brazo ?? "", r.observaciones ?? ""]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))];
    const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "presion-control-mediciones.csv"; link.click();
    URL.revokeObjectURL(url);
    if (feedback) feedback.textContent = "Archivo CSV descargado.";
  } catch {
    if (feedback) feedback.textContent = "No fue posible exportar las mediciones.";
  }
}
