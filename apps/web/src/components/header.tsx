"use client";
import Link from "next/link";

import { ModeToggle } from "./mode-toggle";
import UserMenu from "./user-menu";

type HeaderVariant = "participant" | "organizer" | "public";

interface HeaderProps {
  variant?: HeaderVariant;
}

const participantLinks = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard" },
] as const;

const organizerLinks = [
  { to: "/", label: "Home" },
  { to: "/org/dashboard", label: "Dashboard" },
] as const;

const publicLinks = [
  { to: "/", label: "Home" },
  { to: "/login", label: "Participate" },
  { to: "/org/login", label: "Organize" },
] as const;

export default function Header({ variant = "public" }: HeaderProps) {
  const links =
    variant === "organizer"
      ? organizerLinks
      : variant === "participant"
        ? participantLinks
        : publicLinks;

  const portalLabel =
    variant === "organizer"
      ? "Organizer Portal"
      : variant === "participant"
        ? "Participant Portal"
        : null;

  return (
    <div>
      <div className="flex flex-row items-center justify-between px-4 py-2">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-xl font-bold">
            DevBlitz
          </Link>
          {portalLabel && (
            <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
              {portalLabel}
            </span>
          )}
          <nav className="flex gap-4 text-sm">
            {links.map(({ to, label }) => {
              return (
                <Link
                  key={to}
                  href={to}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ModeToggle />
          <UserMenu variant={variant} />
        </div>
      </div>
      <hr />
    </div>
  );
}
