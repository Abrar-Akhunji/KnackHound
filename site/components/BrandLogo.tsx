import Link from "next/link";
import { siteName } from "@/lib/brand";

// The mark is a K drawn as a hound: stem = head, upper arm = snout, lower arm = ear, dot = nose.
export function BrandMark({ className = "kh-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 8.5v47" />
        <path d="M14 37.5 44.5 18.5" />
        <path d="M23.5 32.5c9 4.5 15.5 10.5 19 20" />
      </g>
      <circle className="kh-mark-eye" cx="29.2" cy="27.6" r="2.3" />
      <circle className="kh-mark-nose" cx="51.5" cy="15" r="5.6" />
    </svg>
  );
}

export function BrandLogo() {
  return (
    <Link href="/" className="brand knackhound-brand" aria-label={`${siteName} home`}>
      <BrandMark />
      <span className="kh-wordmark">Knack<b>Hound</b></span>
    </Link>
  );
}
