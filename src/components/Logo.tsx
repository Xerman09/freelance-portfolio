// EA monogram. Takes its color from the surrounding text color.
export const LOGO_PATH =
  "M10 18H64L60.33 29H21V54.5H51.83L48.17 65.5H21V91H39.67L36 102H10ZM70 18H82L110 102H98L76 36L54 102H42ZM69.83 54.5H82.17L85.83 65.5H66.17Z";

export default function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={className}>
      <path fill="currentColor" pathLength={1} d={LOGO_PATH} />
    </svg>
  );
}
