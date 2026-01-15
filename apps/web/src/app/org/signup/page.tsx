"use client";

import { useRouter } from "next/navigation";

import AuthForm from "@/components/auth-form";

export default function OrganizerSignupPage() {
  const router = useRouter();

  return (
    <AuthForm
      role="ORGANIZER"
      mode="signup"
      onSwitchMode={() => router.push("/org/login")}
    />
  );
}
