import type { HealthStatus } from "@/lib/opspulse-analytics";
import { Badge } from "@/components/ui/badge";

export function StatusBadge({
  status,
  className,
}: {
  status: HealthStatus | "Notice" | null;
  className?: string;
}) {
  const variant =
    status === "Critical"
      ? "destructive"
      : status === "Warning"
        ? "warning"
        : status === "Healthy"
          ? "success"
          : status === "Notice"
            ? "default"
            : "secondary";

  return (
    <Badge variant={variant} className={className}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status ?? "No data"}
    </Badge>
  );
}
