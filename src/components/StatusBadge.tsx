import { cn } from "@/lib/utils";
import { InventoryStatus } from "@/types";

interface StatusBadgeProps {
  status: InventoryStatus;
  className?: string;
}

const statusConfig = {
  optimal: {
    label: "Optimal",
    className: "status-optimal",
  },
  low: {
    label: "Lav",
    className: "status-low",
  },
  critical: {
    label: "Kritisk",
    className: "status-critical",
  },
  excess: {
    label: "Overskud",
    className: "status-pending",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <span className={cn("status-badge", config.className, className)}>
      {config.label}
    </span>
  );
}