"use client";

import { useState, useEffect } from "react";
import { getCountdownDisplay } from "@/lib/participant-utils";

interface CountdownTimerProps {
  startDate: Date;
}

export function CountdownTimer({ startDate }: CountdownTimerProps) {
  const [countdown, setCountdown] = useState(getCountdownDisplay(startDate));

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(getCountdownDisplay(startDate));
    }, 1000);

    return () => clearInterval(interval);
  }, [startDate]);

  return (
    <div className="text-2xl font-bold tabular-nums">
      {countdown}
    </div>
  );
}
