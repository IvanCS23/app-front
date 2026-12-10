"use client";

import dynamic from "next/dynamic";

// El token vive sólo en el navegador (window.location.hash): no se prerenderiza.
const VerifyEmailForm = dynamic(() => import("./VerifyEmailForm"), { ssr: false });

export default function VerifyEmailScreen() {
  return <VerifyEmailForm />;
}
