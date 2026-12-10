"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle, Loader2 } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import TextField from "@/app/components/auth/TextField";
import { EmailVerificationNotice, PacSetupNoticeBox } from "@/app/components/registration/RegistrationNotices";
import { useAuth } from "@/src/hooks/useAuth";
import { issuerFiscalErrors, regimesFor, type IssuerFiscalInput } from "@/src/lib/sat";
import { getToken } from "@/src/services/auth.services";
import { CompanyApiError } from "@/src/services/company.services";
import { completeRegistrationRequest } from "@/src/services/registration.services";
import { getSatCatalogs } from "@/src/services/sat.services";
import type { SatCatalogs } from "@/src/types/sat";

type Field = keyof IssuerFiscalInput;

const EMPTY: IssuerFiscalInput = { legal_name: "", rfc: "", fiscal_regime: "", postal_code: "" };

/**
 * Registro de clientes: datos fiscales por primera vez. Se guardan sin
 * Facturapi (mismas reglas del SAT que Datos fiscales); con el correo
 * verificado, Laravel crea la organización en segundo plano y aquí se ve su
 * estado. El domicilio se completa después en Configuración › Datos fiscales.
 */
export default function CompletarRegistroPage() {
  const router = useRouter();
  const { user, loading, setUser, refreshUser, logout } = useAuth();
  const [values, setValues] = useState<IssuerFiscalInput>(EMPTY);
  const [catalogs, setCatalogs] = useState<SatCatalogs | null>(null);
  const [touched, setTouched] = useState(false);
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isClient = user?.role === "client";

  useEffect(() => {
    if (loading) return;
    if (!getToken()) router.replace("/login");
    else if (user && !isClient) router.replace("/pages/dashboard");
  }, [loading, user, isClient, router]);

  useEffect(() => {
    if (!isClient) return;
    getSatCatalogs().then(setCatalogs).catch(() => setCatalogs(null));
  }, [isClient]);

  const clientErrors = useMemo(() => issuerFiscalErrors(values, catalogs), [values, catalogs]);
  const regimes = catalogs ? regimesFor(catalogs, values.rfc) : [];
  const errorFor = (field: Field) => serverErrors[field] ?? (touched ? clientErrors[field] : undefined);

  if (loading || !user || !isClient || !user.company) return null;

  const company = user.company;
  const complete = company.fiscal_data_complete !== false;

  const change = (field: Field) => (value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setServerErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    setSubmitError(null);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    try {
      const saved = await completeRegistrationRequest({
        legal_name: values.legal_name.trim(),
        rfc: values.rfc.trim().toUpperCase(),
        fiscal_regime: values.fiscal_regime,
        postal_code: values.postal_code.trim(),
        // El nombre comercial y el correo de la empresa vienen del registro.
        trade_name: "",
        email: "",
        street: "",
        external_number: "",
        internal_number: "",
        colony: "",
        city: "",
        municipality: "",
        state: "",
      });
      setUser({ ...user, company: saved });
    } catch (error: unknown) {
      if (error instanceof CompanyApiError && error.code === "COMPANY_FISCAL_DATA_ALREADY_SET") {
        await refreshUser().catch(() => null);
      } else if (error instanceof CompanyApiError && error.code === "COMPANY_RFC_TAKEN") {
        setServerErrors({ rfc: error.message });
      } else if (error instanceof CompanyApiError && error.issues.length > 0) {
        setServerErrors(Object.fromEntries(error.issues.map((issue) => [issue.field, issue.message])));
      } else {
        setSubmitError(error instanceof Error ? error.message : "No fue posible guardar los datos fiscales.");
      }
    } finally {
      setSaving(false);
    }
  };

  const ready = complete && (company.pac_setup == null || company.pac_setup.status === "ready");

  return (
    <AuthCard
      title={complete ? "Alta de facturación" : "Completa tus datos fiscales"}
      description={
        complete
          ? undefined
          : "Los usamos para emitir tus facturas. Escríbelos como aparecen en tu constancia de situación fiscal."
      }
      footer={
        <button type="button" onClick={() => void logout()} className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
          Cerrar sesión
        </button>
      }
    >
      <div className="mb-4 space-y-2 empty:hidden">
        <EmailVerificationNotice />
        {complete && <PacSetupNoticeBox />}
      </div>

      {complete ? (
        <div className="space-y-4">
          {ready && (
            <p className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle className="h-4 w-4" aria-hidden="true" /> Tu cuenta está lista para facturar en modo prueba.
            </p>
          )}
          <Link
            href="/pages/dashboard"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#2563EB] text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8]"
          >
            Ir al panel
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit} noValidate aria-label="Datos fiscales">
          {submitError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {submitError}
            </p>
          )}
          <TextField
            id="legal_name"
            label="Razón social"
            maxLength={100}
            value={values.legal_name}
            onChange={(event) => change("legal_name")(event.target.value)}
            error={errorFor("legal_name")}
            hint="Sin régimen societario (sin “S.A. de C.V.”)."
          />
          <TextField
            id="rfc"
            label="RFC"
            maxLength={13}
            autoCapitalize="characters"
            value={values.rfc}
            onChange={(event) => change("rfc")(event.target.value.toUpperCase())}
            error={errorFor("rfc")}
          />
          <div>
            <label htmlFor="fiscal_regime" className="mb-1.5 block text-sm font-medium text-[#0F172A]">
              Régimen fiscal
            </label>
            <select
              id="fiscal_regime"
              className="box-login box-login-plain"
              value={values.fiscal_regime}
              onChange={(event) => change("fiscal_regime")(event.target.value)}
              aria-invalid={errorFor("fiscal_regime") ? true : undefined}
              aria-describedby={errorFor("fiscal_regime") ? "fiscal_regime-error" : undefined}
              disabled={!catalogs}
            >
              <option value="">{catalogs ? "Selecciona un régimen" : "Cargando regímenes…"}</option>
              {regimes.map((regime) => (
                <option key={regime.code} value={regime.code}>
                  {regime.code} — {regime.description}
                </option>
              ))}
            </select>
            {errorFor("fiscal_regime") && (
              <p id="fiscal_regime-error" className="mt-1.5 text-xs text-red-600">
                {errorFor("fiscal_regime")}
              </p>
            )}
          </div>
          <TextField
            id="postal_code"
            label="Código postal del domicilio fiscal"
            inputMode="numeric"
            maxLength={5}
            value={values.postal_code}
            onChange={(event) => change("postal_code")(event.target.value)}
            error={errorFor("postal_code")}
          />
          <button
            type="submit"
            disabled={saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? "Guardando…" : "Guardar datos fiscales"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
