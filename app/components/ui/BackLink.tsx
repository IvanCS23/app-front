import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type BackLinkProps = {
  href: string;
  label?: string;
};

export default function BackLink({ href, label = "Regresar" }: BackLinkProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="app-button-secondary relative z-10 shrink-0"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
