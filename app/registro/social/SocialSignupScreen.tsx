"use client";

import dynamic from "next/dynamic";

// El ticket vive sólo en el navegador (sessionStorage): no se prerenderiza.
const SocialSignupForm = dynamic(() => import("./SocialSignupForm"), { ssr: false });

export default function SocialSignupScreen() {
  return <SocialSignupForm />;
}
