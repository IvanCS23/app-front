"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/hooks/useAuth";
import SocialLoginButtons from "@/app/components/auth/SocialLoginButtons";
import { PASSWORD_HINT, PASSWORD_PLACEHOLDER } from "@/src/lib/passwordRules";
import { emailRegistrationErrors, type EmailRegistrationErrors } from "@/src/lib/registration";
import { AccountFormError } from "@/src/services/auth.services";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  FileText,
  Users,
  Package,
  BarChart3,
  Shield,
  Zap,
  Cloud,
  CheckCircle,
  ArrowRight,
  BadgeCheck,
  User,
  Phone,
} from "lucide-react";

/* ─── Ilustración del dashboard (lado derecho) ─── */
function DashboardIllustration() {
  const features = [
    { icon: FileText, label: "Facturación", cls: "text-blue-500 bg-blue-50" },
    { icon: Users, label: "Clientes", cls: "text-emerald-500 bg-emerald-50" },
    { icon: Package, label: "Productos", cls: "text-amber-500 bg-amber-50" },
    { icon: BarChart3, label: "Reportes", cls: "text-violet-500 bg-violet-50" },
  ] as const;

  const pillars = [
    { icon: Shield, title: "Seguro y confiable", desc: "Sus datos siempre protegidos" },
    { icon: Zap, title: "Rápido y eficiente", desc: "Optimizado para ahorrar tiempo" },
    { icon: Cloud, title: "En la nube", desc: "Acceda desde cualquier lugar" },
  ] as const;

  return (
    <div className="relative z-10 w-full max-w-lg">
      <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#0F172A]">
        Administre su empresa{" "}
        <span className="text-[#2563EB]">desde un solo lugar</span>
      </h1>

      <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
        Facturación, clientes, productos, reportes y mucho más.
        <br />
        Todo lo que necesita para hacer crecer su negocio.
      </p>

      <div className="relative mt-4">
        <div className="absolute -right-3 -top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#2563EB] shadow-lg">
          <CheckCircle className="h-5 w-5 text-white" />
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-md">
          <div className="mb-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#F8FAFC] p-2.5">
              <p className="text-[11px] text-[#64748B]">Ingresos Totales</p>
              <p className="mt-1 text-base font-bold text-[#0F172A]">$142,500</p>
              <span className="text-[11px] font-semibold text-emerald-500">+12.4%</span>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2.5">
              <p className="text-[11px] text-[#64748B]">Facturas Pend.</p>
              <p className="mt-1 text-base font-bold text-[#0F172A]">18</p>
              <span className="text-[11px] font-semibold text-amber-500">Ver todas</span>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2.5">
              <p className="text-[11px] text-[#64748B]">Clientes Activos</p>
              <p className="mt-1 text-base font-bold text-[#0F172A]">248</p>
              <span className="text-[11px] font-semibold text-emerald-500">+8.2%</span>
            </div>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#F8FAFC] p-2.5">
              <p className="mb-2 text-[11px] font-semibold text-[#0F172A]">Tendencia de Ingresos</p>
              <svg viewBox="0 0 120 44" className="w-full" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 34 L15 26 L30 32 L45 17 L60 23 L75 12 L90 19 L105 9 L120 14"
                  stroke="#2563EB"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0 34 L15 26 L30 32 L45 17 L60 23 L75 12 L90 19 L105 9 L120 14 L120 44 L0 44Z"
                  fill="url(#lg)"
                />
              </svg>
              <p className="mt-1 text-[10px] text-[#94A3B8]">Este mes</p>
            </div>

            <div className="flex flex-col rounded-xl bg-[#F8FAFC] p-2.5">
              <p className="text-[11px] font-semibold text-[#0F172A]">Gastos Operativos</p>
              <p className="mt-0.5 text-base font-bold text-[#0F172A]">$12,450</p>
              <span className="text-[11px] font-semibold text-emerald-500">+5.1%</span>
              <div className="mt-2 flex justify-center">
                <svg viewBox="0 0 44 44" className="h-12 w-12" aria-hidden="true">
                  <circle cx="22" cy="22" r="15" fill="none" stroke="#E2E8F0" strokeWidth="7" />
                  <circle cx="22" cy="22" r="15" fill="none" stroke="#2563EB" strokeWidth="7"
                    strokeDasharray="57 37" strokeDashoffset="15" strokeLinecap="round" />
                  <circle cx="22" cy="22" r="15" fill="none" stroke="#60A5FA" strokeWidth="7"
                    strokeDasharray="23 71" strokeDashoffset="-42" strokeLinecap="round" />
                  <circle cx="22" cy="22" r="15" fill="none" stroke="#F59E0B" strokeWidth="7"
                    strokeDasharray="14 80" strokeDashoffset="-65" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {features.map(({ icon: Icon, label, cls }) => (
              <div key={label} className="flex flex-col items-center gap-1 rounded-xl bg-[#F8FAFC] p-2">
                <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${cls}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium text-[#64748B]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {pillars.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 transition hover:shadow-sm">
            <Icon className="mb-1.5 h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <p className="text-[11px] font-semibold text-[#0F172A]">{title}</p>
            <p className="mt-0.5 text-[10px] text-[#64748B]">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const registerInputClass = (error?: string, rightPadding = "pr-3") =>
  `h-9 w-full rounded-lg border-2 ${error ? "border-red-300" : "border-[#E2E8F0]"} bg-white pl-9 ${rightPadding} text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-blue-500 hover:bg-slate-50`;

function RegisterFieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs text-red-600">
      {message}
    </p>
  );
}

/* ─── Página principal ─── */
export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();

  const [activeTab, setActiveTab] = useState<"login" | "register">("login");

  // Login
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Registro de clientes: POST /api/register (Laravel vuelve a validar todo).
  const [registerForm, setRegisterForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [registerErrors, setRegisterErrors] = useState<EmailRegistrationErrors>({});
  const [registerLoading, setRegisterLoading] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showRegisterConfirm, setShowRegisterConfirm] = useState(false);

  const togglePasswordVisibility = () => setShowPassword((v) => !v);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const loggedIn = await login({ email, password });
      router.push(loggedIn.must_change_password ? "/cambiar-contrasena" : "/pages/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  const updateRegister = (patch: Partial<typeof registerForm>, field: keyof EmailRegistrationErrors) => {
    setRegisterForm((current) => ({ ...current, ...patch }));
    setRegisterErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setRegisterError(null);

    const payload = {
      first_name: registerForm.firstName.trim(),
      last_name: registerForm.lastName.trim(),
      email: registerForm.email.trim().toLowerCase(),
      phone: registerForm.phone.trim(),
      password: registerForm.password,
      password_confirmation: registerForm.confirmPassword,
      accepted_terms: registerForm.terms,
    };

    const errors = emailRegistrationErrors(payload);
    setRegisterErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setRegisterLoading(true);
    try {
      await register(payload);
      // Cuenta creada con sesión: falta capturar los datos fiscales.
      router.push("/registro/completar");
    } catch (err: unknown) {
      const fieldErrors: EmailRegistrationErrors =
        err instanceof AccountFormError
          ? Object.fromEntries(Object.entries(err.errors).map(([field, messages]) => [field, messages[0]]))
          : {};
      setRegisterErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setRegisterError(err instanceof Error ? err.message : "No se pudo crear la cuenta.");
      }
    } finally {
      setRegisterLoading(false);
    }
  };

  const passwordsMatch =
    registerForm.password.length > 0 &&
    registerForm.password === registerForm.confirmPassword;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* ── LADO IZQUIERDO: formulario ── */}
        <div className="flex flex-col justify-between px-6 py-6 sm:px-10 lg:px-16">
          {/* Logo + versión */}
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] shadow-sm">
                <FileText className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <span className="text-xl font-bold tracking-tight text-[#0F172A]">
                Fac<span className="text-[#2563EB]">Nova</span>
              </span>
            </div>
          </div>

          {/* Card */}
          <div className="mx-auto w-full max-w-sm animate-[fadeIn_0.4s_ease]">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-6 shadow-sm">
              {/* Tabs */}
              <div className="mb-5 flex rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("login")}
                  className={`flex-1 rounded-lg py-2 text-center text-sm transition-all ${
                    activeTab === "login"
                      ? "bg-white font-semibold text-[#2563EB] shadow-sm"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("register")}
                  className={`flex-1 rounded-lg py-2 text-center text-sm transition-all ${
                    activeTab === "register"
                      ? "bg-white font-semibold text-[#2563EB] shadow-sm"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Crear cuenta
                </button>
              </div>

              {activeTab === "login" ? (
                <>
                  {/* Header login */}
                  <div className="mb-5">
                    <h2 className="flex items-center gap-2 text-2xl font-bold text-[#0F172A]">
                      Bienvenido <span className="text-2xl">👋</span>
                    </h2>
                    <p className="mt-1.5 text-sm text-[#64748B]">
                      Ingrese sus credenciales para acceder al sistema.
                    </p>
                  </div>

                  {/* Social (FAC-9): entrar; si el correo no tiene cuenta, sigue al registro */}
                  <SocialLoginButtons />

                  {/* Divider */}
                  <div className="relative mb-4 flex items-center justify-center">
                    <div className="w-full border-t border-[#E2E8F0]" />
                    <span className="absolute bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                      o continúa con tu correo
                    </span>
                  </div>

                  <form className="space-y-3.5" onSubmit={handleSubmit} noValidate>
                    {error && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                      >
                        {error}
                      </div>
                    )}

                    {/* Email */}
                    <div>
                      <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                        Correo electrónico
                      </label>
                      <div className="relative">
                        <Mail
                          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                          aria-hidden="true"
                        />
                        <input
                          id="email"
                          type="email"
                          autoComplete="email"
                          placeholder="nombre@empresa.com"
                          className="box-login"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <div className="mb-1.5 mt-4 flex items-center justify-between">
                        <label htmlFor="password" className="block text-sm font-medium text-[#0F172A]">
                          Contraseña
                        </label>
                        <Link
                          href="/recuperar-contrasena"
                          className="text-xs font-medium text-[#2563EB] transition-colors hover:text-[#1D4ED8]"
                        >
                          ¿Olvidó su contraseña?
                        </Link>
                      </div>
                      <div className="relative">
                        <Lock
                          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                          aria-hidden="true"
                        />
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="••••••••"
                          className="box-login box-login-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          disabled={loading}
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                          onClick={togglePasswordVisibility}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] transition-colors hover:text-[#64748B]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Remember me */}
                    <div className="flex items-center gap-2.5 pt-4">
                      <input
                        id="remember"
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#CBD5E1] focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-0"
                        style={{ accentColor: "#2563EB" }}
                      />
                      <label htmlFor="remember" className="text-sm text-[#64748B]">
                        Mantener sesión iniciada
                      </label>
                    </div>

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex mt-4 h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <svg
                            className="h-4 w-4 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Iniciando sesión...
                        </>
                      ) : (
                        <>
                          Iniciar sesión
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Banner CTA registro */}
                  <div className="mt-5 border-t border-[#E2E8F0] pt-4">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                      <div>
                        <p className="text-[13px] font-semibold text-[#0F172A]">
                          ¿No tienes una cuenta aún?
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          Regístrate gratis en menos de 2 minutos.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("register")}
                        className="shrink-0 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#2563EB] shadow-sm transition hover:bg-[#F8FAFC]"
                      >
                        Regístrate aquí
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Header registro */}
                  <div className="mb-4">
                    <h2 className="flex items-center gap-2 text-2xl font-bold text-[#0F172A]">
                      Registra tu empresa <span className="text-2xl">🚀</span>
                    </h2>
                    <p className="mt-1.5 text-sm text-[#64748B]">
                      Comienza a gestionar tu facturación de forma inteligente y rápida.
                    </p>
                  </div>

                  {/* Social: mismo flujo PKCE; si el correo no tiene cuenta sigue en /registro/social */}
                  <SocialLoginButtons mode="register" />

                  <div className="relative mb-4 flex items-center justify-center">
                    <div className="w-full border-t border-[#E2E8F0]" />
                    <span className="absolute bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                      o regístrate con tu correo
                    </span>
                  </div>

                  <form className="space-y-3" onSubmit={handleRegister} noValidate aria-label="Crear cuenta">
                    {registerError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                      >
                        {registerError}
                      </div>
                    )}

                    {/* Nombre + Apellidos */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-first-name" className="mb-1.5 block text-xs font-medium text-[#0F172A]">
                          Nombre(s) *
                        </label>
                        <div className="relative">
                          <BadgeCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                          <input
                            id="reg-first-name"
                            type="text"
                            autoComplete="given-name"
                            maxLength={100}
                            value={registerForm.firstName}
                            onChange={(e) => updateRegister({ firstName: e.target.value }, "first_name")}
                            placeholder="Carlos Alberto"
                            aria-invalid={Boolean(registerErrors.first_name)}
                            aria-describedby={registerErrors.first_name ? "reg-first-name-error" : undefined}
                            className={registerInputClass(registerErrors.first_name)}
                          />
                        </div>
                        <RegisterFieldError id="reg-first-name-error" message={registerErrors.first_name} />
                      </div>
                      <div>
                        <label htmlFor="reg-last-name" className="mb-1.5 block text-xs font-medium text-[#0F172A]">
                          Apellidos *
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                          <input
                            id="reg-last-name"
                            type="text"
                            autoComplete="family-name"
                            maxLength={100}
                            value={registerForm.lastName}
                            onChange={(e) => updateRegister({ lastName: e.target.value }, "last_name")}
                            placeholder="Mendoza Garcia"
                            aria-invalid={Boolean(registerErrors.last_name)}
                            aria-describedby={registerErrors.last_name ? "reg-last-name-error" : undefined}
                            className={registerInputClass(registerErrors.last_name)}
                          />
                        </div>
                        <RegisterFieldError id="reg-last-name-error" message={registerErrors.last_name} />
                      </div>
                    </div>

                    {/* Email */}
                    <div>
                      <label htmlFor="reg-email" className="mb-1.5 mt-1 block text-xs font-medium text-[#0F172A]">
                        Correo electrónico empresarial *
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                        <input
                          id="reg-email"
                          type="email"
                          autoComplete="email"
                          maxLength={255}
                          value={registerForm.email}
                          onChange={(e) => updateRegister({ email: e.target.value }, "email")}
                          placeholder="nombre@empresa.com"
                          aria-invalid={Boolean(registerErrors.email)}
                          aria-describedby={registerErrors.email ? "reg-email-error" : undefined}
                          className={registerInputClass(registerErrors.email)}
                        />
                      </div>
                      <RegisterFieldError id="reg-email-error" message={registerErrors.email} />
                    </div>

                    {/* Teléfono */}
                    <div>
                      <label htmlFor="reg-phone" className="mb-1.5 mt-1 block text-xs font-medium text-[#0F172A]">
                        Teléfono móvil / WhatsApp *
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                        <input
                          id="reg-phone"
                          type="tel"
                          autoComplete="tel"
                          maxLength={20}
                          value={registerForm.phone}
                          onChange={(e) => updateRegister({ phone: e.target.value }, "phone")}
                          placeholder="55 1234 5678"
                          aria-invalid={Boolean(registerErrors.phone)}
                          aria-describedby={registerErrors.phone ? "reg-phone-error" : undefined}
                          className={registerInputClass(registerErrors.phone)}
                        />
                      </div>
                      <RegisterFieldError id="reg-phone-error" message={registerErrors.phone} />
                    </div>

                    {/* Contraseñas */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-password" className="mb-1.5 mt-1 block text-xs font-medium text-[#0F172A]">
                          Contraseña *
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                          <input
                            id="reg-password"
                            type={showRegisterPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={registerForm.password}
                            onChange={(e) => updateRegister({ password: e.target.value }, "password")}
                            placeholder={PASSWORD_PLACEHOLDER}
                            aria-invalid={Boolean(registerErrors.password)}
                            aria-describedby={registerErrors.password ? "reg-password-error" : "reg-password-hint"}
                            className={registerInputClass(registerErrors.password, "pr-9")}
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegisterPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#64748B]"
                            aria-label={showRegisterPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                          >
                            {showRegisterPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        <RegisterFieldError id="reg-password-error" message={registerErrors.password} />
                      </div>
                      <div>
                        <label htmlFor="reg-password-confirmation" className="mt-1 mb-1.5 block text-xs font-medium text-[#0F172A]">
                          Confirmar contraseña *
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                          <input
                            id="reg-password-confirmation"
                            type={showRegisterConfirm ? "text" : "password"}
                            autoComplete="new-password"
                            value={registerForm.confirmPassword}
                            onChange={(e) => updateRegister({ confirmPassword: e.target.value }, "password_confirmation")}
                            placeholder="••••••••"
                            aria-invalid={Boolean(registerErrors.password_confirmation)}
                            aria-describedby={registerErrors.password_confirmation ? "reg-password-confirmation-error" : undefined}
                            className={registerInputClass(registerErrors.password_confirmation, passwordsMatch ? "pr-14" : "pr-9")}
                          />
                          {passwordsMatch && (
                            <CheckCircle className="absolute right-9 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" aria-hidden="true" />
                          )}
                          <button
                            type="button"
                            onClick={() => setShowRegisterConfirm((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#64748B]"
                            aria-label={showRegisterConfirm ? "Ocultar contraseña" : "Mostrar contraseña"}
                          >
                            {showRegisterConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        <RegisterFieldError id="reg-password-confirmation-error" message={registerErrors.password_confirmation} />
                      </div>
                    </div>
                    {!registerErrors.password && (
                      <p id="reg-password-hint" className="text-[11px] leading-snug text-[#64748B]">
                        {PASSWORD_HINT}
                      </p>
                    )}

                    {/* Términos */}
                    <div className="mb-2 mt-2 pt-1">
                      <div className="flex items-start gap-2">
                        <input
                          id="reg-terms"
                          type="checkbox"
                          checked={registerForm.terms}
                          onChange={(e) => updateRegister({ terms: e.target.checked }, "accepted_terms")}
                          aria-invalid={Boolean(registerErrors.accepted_terms)}
                          aria-describedby={registerErrors.accepted_terms ? "reg-terms-error" : undefined}
                          className="mt-1 h-4 w-4 rounded border-[#CBD5E1]"
                          style={{ accentColor: "#2563EB" }}
                        />
                        <label htmlFor="reg-terms" className="text-[12px] leading-tight text-[#64748B]">
                          Acepto los{" "}
                          <a href="#" className="font-semibold text-[#2563EB] hover:underline">
                            Términos de servicio
                          </a>{" "}
                          y la{" "}
                          <a href="#" className="font-semibold text-[#2563EB] hover:underline">
                            Política de privacidad
                          </a>{" "}
                          de FacNova.
                        </label>
                      </div>
                      <RegisterFieldError id="reg-terms-error" message={registerErrors.accepted_terms} />
                    </div>

                    <button
                      type="submit"
                      disabled={registerLoading}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {registerLoading ? "Creando cuenta..." : "Crear mi cuenta gratis"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>

                  <div className="mt-4 border-t border-[#E2E8F0] pt-3 text-center">
                    <p className="text-sm text-[#64748B]">
                      ¿Ya tienes una cuenta?{" "}
                      <button
                        type="button"
                        onClick={() => setActiveTab("login")}
                        className="font-semibold text-[#2563EB] hover:underline"
                      >
                        Iniciar sesión
                      </button>
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Footer */}
          <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-6 text-center text-xs text-[#94A3B8] sm:justify-between">
            <span>© 2026 FacNova &nbsp;·&nbsp; Versión 1.0.0</span>
            {activeTab === "login" && (
              <Link
                href="/admin/login"
                className="inline-flex items-center font-semibold rounded-lg border-2 border-blue-500 bg-white px-3 py-1.5 text-xs font-medium text-blue-500 transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                Acceso para administradores
              </Link>
            )}
          </footer>
        </div>

        {/* ── LADO DERECHO: ilustración ── */}
        <div className="fixed inset-y-0 right-0 hidden w-1/2 overflow-hidden bg-[#EFF6FF] lg:flex lg:items-center lg:justify-center lg:px-10 lg:py-6">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blue-200/25" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-blue-100/40" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/20 blur-3xl" />
          <DashboardIllustration />
        </div>
      </div>
    </div>
  );
}