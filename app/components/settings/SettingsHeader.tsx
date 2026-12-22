"use client";

import { useRouter } from "next/navigation";
import BackLink from "@/app/components/ui/BackLink";

export default function SettingsHeader() {
  const router = useRouter();

  return (
    <div className="mb-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">
              Configuración
            </h1>
            <p className="text-[14px] text-slate-500">
              Gestiona toda la configuración de tu empresa.
            </p>
          </div>
        </div>
        <BackLink label="Volver" onClick={() => router.back()} />
      </div>
    </div>
  );
}
