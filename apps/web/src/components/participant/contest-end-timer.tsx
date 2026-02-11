"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Clock, AlertTriangle } from "lucide-react";

interface ContestEndTimerProps {
  endDate: string;
  contestId: string;
}

export function ContestEndTimer({ endDate, contestId }: ContestEndTimerProps) {
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const end = new Date(endDate);
      const diffMs = end.getTime() - now.getTime();

      if (diffMs <= 0) {
        setTimeLeft("00:00:00");
        router.push(`/contests/${contestId}/result`);
        return false;
      }

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      setTimeLeft(
        `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
      );
      setIsUrgent(diffMs < 5 * 60 * 1000);
      return true;
    };

    // Initial update
    const shouldContinue = updateTimer();
    if (!shouldContinue) return;

    const interval = setInterval(() => {
      const shouldContinue = updateTimer();
      if (!shouldContinue) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [endDate, contestId, router]);

  if (!endDate || !timeLeft) return null;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-none transition-colors ${
        isUrgent
          ? "bg-red-500/10 text-red-500 animate-pulse"
          : "bg-muted text-muted-foreground"
      }`}
    >
      {isUrgent ? (
        <AlertTriangle className="size-4" />
      ) : (
        <Clock className="size-4" />
      )}
      <span className="text-sm font-mono font-semibold tabular-nums">
        {timeLeft}
      </span>
      <span className="text-xs">remaining</span>
    </div>
  );
}
