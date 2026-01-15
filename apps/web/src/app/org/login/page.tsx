"use client";

import { useRouter } from "next/navigation";

import AuthForm from "@/components/auth-form";

export default function OrganizerLoginPage() {
  const router = useRouter();

  return (
    <AuthForm
      role="ORGANIZER"
      mode="signin"
      onSwitchMode={() => router.push("/org/signup")}
    />
  );
}
