
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Building2,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/src/hooks/useAuth";

const adminCapabilities = [
  {
    icon: Building2,
    title: "Gestión de clientes",
    description: "Consulta las cuentas y la información disponible para tu rol.",
  },
  {
    icon: ClipboardList,
    title: "Control administrativo",
    description: "Accede a las herramientas habilitadas para administradores.",
  },
  {
    icon: Activity,
    title: "Actividad y facturación",
    description: "Revisa la actividad y los indicadores de facturación.",
  },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading: isAuthLoading, loginAdmin } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthLoading && user?.role === "admin") {
      router.replace(
        user.must_change_password ? "/cambiar-contrasena" : "/admin/panel"
      );
    }
  }, [isAuthLoading, router, user]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const admin = await loginAdmin({ email, password });
      router.push(
        admin.must_change_password ? "/cambiar-contrasena" : "/admin/panel"
      );
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "No se pudo iniciar sesión. Inténtalo de nuevo."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#f8f9ff] px-4 py-3 text-[#0b1c30] sm:px-6 lg:px-8 lg:py-6">
      <div className="mx-auto w-full max-w-7xl">

        {/* ENCABEZADO */}
        <header className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>

            <div>
              <span className="block text-lg font-semibold tracking-tight text-[#0b1c30]">
                FacNova
              </span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Consola administrativa
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#eff4ff] px-4 py-2">
            <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-700">
              Acceso restringido a administradores
            </span>
          </div>
        </header>

        {/* CONTENIDO PRINCIPAL */}
        <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-7">

          {/* FORMULARIO DE ACCESO */}
          <section className="flex flex-col gap-4 lg:col-span-5">

            <div className="rounded-xl border border-[#e5eeff] bg-white p-5 shadow-sm sm:p-6">

              {/* INTRODUCCIÓN */}
              <div className="mb-5">
                

                <h1 className="text-xl font-semibold tracking-tight text-[#0b1c30]">
                  Acceso Administrador
                </h1>

                <p className="mt-2 text-sm leading-5 text-slate-600">
                  Ingresa con una cuenta autorizada para acceder a las
                  herramientas administrativas.
                </p>
              </div>

              {/* FORMULARIO */}
              <form className="flex flex-col gap-4" onSubmit={handleSubmit}>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                {/* CORREO */}
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="admin-email"
                    className="flex flex-wrap items-center justify-between gap-1 text-sm font-medium text-[#0b1c30]"
                  >
                    <span>Correo de administrador</span>
                    <span className="text-xs font-normal text-slate-500">
                      Rol administrador
                    </span>
                  </label>

                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />

                    <input
                      id="admin-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      required
                      disabled={isSubmitting}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="administrador@empresa.com"
                      className="box-login box-login-password"
                    />
                  </div>
                </div>

                {/* CONTRASEÑA */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="admin-password"
                      className="text-sm font-medium text-[#0b1c30]"
                    >
                      Contraseña
                    </label>
                  </div>

                  <div className="relative">
                    <LockKeyhole
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />

                    <input
                      id="admin-password"
                      name="password"
                      type={isPasswordVisible ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      disabled={isSubmitting}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Ingresa tu contraseña"
                      className="box-login box-login-password"
                    />

                    <button
                      type="button"
                      aria-label={
                        isPasswordVisible
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      onClick={() =>
                        setIsPasswordVisible((visible) => !visible)
                      }
                      disabled={isSubmitting}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 transition hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed"
                    >
                      {isPasswordVisible ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* BOTÓN DE ACCESO */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 active:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Verificando acceso...
                    </>
                  ) : (
                    <>
                      Acceder a Consola Administrativa
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </form>

              {/* INFORMACIÓN DE SEGURIDAD */}
              <div className="mt-5 flex flex-col items-center gap-2 border-t border-[#e5eeff] pt-5 text-center">
                <KeyRound
                  className="h-5 w-5 text-blue-700"
                  aria-hidden="true"
                />

                <p className="max-w-sm text-xs leading-5 text-slate-600">
                  El acceso se valida con el servicio de autenticación del
                  sistema y requiere una cuenta con rol administrador.
                </p>
              </div>
            </div>

            {/* FOOTER */}
            <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-2 text-center text-xs text-slate-500 sm:justify-between sm:text-left">
              <span>© 2026 FacNova</span>
              <span>Acceso para personal autorizado</span>
              <Link
                href="/login"
                className="inline-flex items-center font-semibold rounded-lg border-2 border-blue-500 bg-white px-3 py-1.5 text-xs font-medium text-blue-500 transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                Acceso para clientes
              </Link>
            </footer>
          </section>

          {/* PANEL INFORMATIVO */}
          <aside className="flex flex-col justify-center rounded-xl border border-[#e5eeff] bg-white p-5 shadow-sm sm:p-7 lg:col-span-7 lg:p-8">

            <div className="max-w-2xl">

              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#eff4ff] text-blue-700">
                <Shield className="h-6 w-6" aria-hidden="true" />
              </div>

              <h2 className="text-2xl font-bold leading-tight tracking-tight text-[#0b1c30] sm:text-3xl">
                Consola Central de Gestión y Control
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
                Un espacio de trabajo para administrar la información y las
                operaciones disponibles según los permisos de tu cuenta.
              </p>

              {/* CAPACIDADES */}
              <div className="mt-6 space-y-4 border-t border-[#e5eeff] pt-5">
                {adminCapabilities.map(({ icon: Icon, title, description }) => (
                  <div key={title} className="flex items-start gap-3">

                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eff4ff] text-blue-700">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <div>
                      <h3 className="text-sm font-semibold text-[#0b1c30]">
                        {title}
                      </h3>

                      <p className="mt-1 text-sm leading-5 text-slate-600">
                        {description}
                      </p>
                    </div>

                  </div>
                ))}
              </div>

              {/* MENSAJE DE PERMISOS */}
              <div className="mt-6 flex items-center gap-2 rounded-lg bg-[#eff4ff] px-4 py-3 text-xs leading-5 text-slate-600">
                <Users className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                ¿Necesitas acceso? Solicita permisos al administrador de tu
                organización.
              </div>

            </div>
          </aside>

        </div>
      </div>
    </main>
  );
}
