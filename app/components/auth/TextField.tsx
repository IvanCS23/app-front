import type { InputHTMLAttributes, ReactNode } from "react";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
};

/** Registro de clientes: campo de texto de las pantallas de cuenta (AuthCard), con su error debajo. */
export default function TextField({ id, label, error, hint, ...input }: TextFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[#0F172A]">
        {label}
      </label>
      <input
        id={id}
        className="box-login box-login-plain read-only:bg-[#F1F5F9] read-only:text-[#475569]"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...input}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-[#64748B]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/** Aceptación de términos (accepted_terms), con su error debajo. */
export function TermsCheckbox({ checked, onChange, error }: { checked: boolean; onChange: (checked: boolean) => void; error?: string }) {
  return (
    <div>
      <div className="flex items-start gap-2">
        <input
          id="accepted_terms"
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "accepted_terms-error" : undefined}
          className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1]"
          style={{ accentColor: "#2563EB" }}
        />
        <label htmlFor="accepted_terms" className="text-[13px] leading-snug text-[#64748B]">
          Acepto los <span className="font-semibold text-[#0F172A]">Términos de servicio</span> y la{" "}
          <span className="font-semibold text-[#0F172A]">Política de privacidad</span> de FacNova.
        </label>
      </div>
      {error && (
        <p id="accepted_terms-error" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
