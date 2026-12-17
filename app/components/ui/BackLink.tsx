import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type BackLinkProps = {
  href?: string;
  label?: string;
  onClick?: () => void;
};

export default function BackLink({ href, label = "Regresar", onClick }: BackLinkProps) {
  const content = (
    <>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">{label}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="app-button-secondary relative z-10 shrink-0"
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={href ?? "/"}
      aria-label={label}
      className="app-button-secondary relative z-10 shrink-0"
    >
      {content}
    </Link>
  );
}
