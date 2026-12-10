import Image from "next/image";
import logo from "../../../public/brand/innovip-logo.webp";

type LogoProps = {
  size?: number;
  priority?: boolean;
  className?: string;
  /** Texto alternativo; use "" quando o nome já aparece ao lado (evita leitura dupla). */
  alt?: string;
};

export function Logo({ size = 96, priority = false, className, alt = "Innovip — clínica de estética" }: LogoProps) {
  return (
    <Image
      src={logo}
      alt={alt}
      width={size}
      height={size}
      priority={priority}
      className={className}
    />
  );
}
