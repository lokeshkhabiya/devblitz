"use client";

import { useRouter } from "next/navigation";

import AuthForm from "@/components/auth-form";

export default function ParticipantLoginPage() {
  const router = useRouter();

  return (
    <AuthForm
      role="PARTICIPANT"
      mode="signin"
      onSwitchMode={() => router.push("/signup")}
    />
  );
}
