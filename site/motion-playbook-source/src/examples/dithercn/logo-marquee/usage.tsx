import { LogoMarquee } from "@/components/dithercn/logo-marquee";

const logos = [
  { src: "/logos/acme.svg", alt: "Acme", ratio: 4 },
  {
    src: "/logos/globex.svg",
    alt: "Globex",
    ratio: 3.5,
    href: "/customers/globex",
  },
];

export function Customers() {
  return <LogoMarquee logos={logos} label="Customers" />;
}

export default Customers;
