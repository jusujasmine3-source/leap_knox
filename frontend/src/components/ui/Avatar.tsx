import { initials } from "@/lib/utils/format";

export function Avatar({
  firstName,
  lastName,
  color = "#2563eb",
  size = 36,
}: {
  firstName: string;
  lastName: string;
  color?: string;
  size?: number;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        fontSize: size * 0.38,
      }}
      aria-hidden
    >
      {initials(firstName, lastName)}
    </span>
  );
}