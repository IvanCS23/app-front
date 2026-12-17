"use client";

import { useId, useState } from "react";
import { BookCheck } from "lucide-react";
import FiscalActionModal from "@/app/components/invoices/FiscalActionModal";
import { notifyTrialChanged } from "@/src/hooks/useTrial";
import { trialMissingMessage } from "@/src/lib/registration";
import { activateTrialRequest, type TrialStatus } from "@/src/services/registration.services";

/**
 * Registro de clientes: botón "Activar prueba" con su confirmación. Laravel
 * decide (una vez por empresa y con sus requisitos); aquí sólo se explica.
 */
export default function TrialActivation({ trial }: { trial: TrialStatus }) {
  const reasonId = useId();
  const [confirming, setConfirming] = useState(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing = trialMissingMessage(trial.missing_requirements);

  const activate = async () => {
    setActivating(true);
    setError(null);
    try {
      await activateTrialRequest();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo activar la prueba.");
    } finally {
      setActivating(false);
      setConfirming(false);
      // También si falló: pudo activarse en otra pestaña o faltar un requisito.
      notifyTrialChanged();
    }
  };

  return (
    <div className="flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={missing !== null || activating}
        aria-describedby={missing ? reasonId : undefined}
        className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <BookCheck className="h-4 w-4" aria-hidden="true" />
        Activar prueba
      </button>
      {missing && (
        <p id={reasonId} className="text-xs">
          {missing}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <FiscalActionModal
        open={confirming}
        title="¿Activar tu prueba?"
        confirmLabel="Activar prueba"
        busyLabel="Activando..."
        busy={activating}
        onClose={() => setConfirming(false)}
        onConfirm={() => void activate()}
      >
        <p>
          Tendrás {trial.total} facturas de prueba, sin validez fiscal. La vigencia empieza a contar hoy y se puede activar
          sólo una vez.
        </p>
      </FiscalActionModal>
    </div>
  );
}
