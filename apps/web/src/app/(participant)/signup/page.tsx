"use client";

import { useRouter } from "next/navigation";

import AuthForm from "@/components/auth-form";

export default function ParticipantSignupPage() {
  const router = useRouter();

  return (
    <AuthForm
      role="PARTICIPANT"
      mode="signup"
      onSwitchMode={() => router.push("/login")}
    />
  );
}
