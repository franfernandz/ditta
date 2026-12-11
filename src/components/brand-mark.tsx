const SIZES = {
  md: { box: "h-9 w-9 rounded-xl" },
  lg: { box: "h-12 w-12 rounded-2xl" },
} as const;

/**
 * Isotipo de Ditta: la marca redondeada con la ilustración de perfil.
 * Se usa junto al wordmark o como emblema en páginas de estado.
 */
export function BrandMark({
  size = "md",
  className = "",
}: {
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-[var(--brand-surface)] ring-1 ring-[var(--brand-border)] ${SIZES[size].box} ${className}`}
    >
      <img
        src="/ditta_perfil.webp"
        alt=""
        width={256}
        height={256}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
