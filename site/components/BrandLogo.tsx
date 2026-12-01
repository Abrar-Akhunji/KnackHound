import Link from "next/link";
import { siteName } from "@/lib/brand";

export function BrandLogo() {
  return (
    <Link href="/" className="brand knackhound-brand" aria-label={`${siteName} home`}>
      <img src="/brand/knackhound-logo.svg" width={156} height={46} alt="" />
    </Link>
  );
}
