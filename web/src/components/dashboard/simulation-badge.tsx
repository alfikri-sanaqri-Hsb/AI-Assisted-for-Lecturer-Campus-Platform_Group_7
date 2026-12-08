import { Icon } from "@/components/ui/icon";
import { IS_MOCK_MODE } from "@/config/data-source";

export function SimulationBanner({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      role="note"
      aria-label="Informasi sumber data dan status integrasi"
      className={`flex items-start gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4 text-xs text-sky-900 backdrop-blur-xs ${className}`}
    >
      <span className="grid size-6 shrink-0 place-items-center rounded-xl bg-sky-500 text-white shadow-xs">
        <Icon name="alert" className="size-3.5" />
      </span>
      <div className="leading-relaxed">
        <div className="flex items-center gap-2 font-bold text-sky-950">
          <span>
            {IS_MOCK_MODE
              ? "Mode Simulasi Frontend"
              : "API Dipilih — Belum Terverifikasi"}
          </span>
          <span className="rounded-full bg-sky-200/80 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
            {IS_MOCK_MODE ? "Mock Repository Aktif" : "Belum terverifikasi"}
          </span>
        </div>
        <p className="mt-0.5 text-sky-800/90">
          {IS_MOCK_MODE
            ? "Data dan perubahan di halaman ini disimulasikan melalui Mock Repository dan disimpan di sesi browser. Data ini bukan data Backend."
            : "Sebagian domain memakai adapter API berdasarkan konfigurasi. Koneksi, versi backend, dan operasi per domain belum diverifikasi runtime; domain yang belum memiliki kontrak memakai data demo."}
        </p>
      </div>
    </div>
  );
}
