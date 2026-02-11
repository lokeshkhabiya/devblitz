import Link from "next/link";

import Header from "@/components/header";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <>
      <Header variant="public" />
      <div className="flex flex-col items-center justify-center flex-1 gap-8 p-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Welcome to DevBlitz</h1>
          <p className="text-xl text-muted-foreground max-w-2xl">
            The platform for coding contests. Participate in challenges or
            organize your own competitions.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 max-w-2xl w-full">
          <div className="rounded-none border bg-card p-6 text-center">
            <h2 className="text-2xl font-semibold mb-2">Participants</h2>
            <p className="text-muted-foreground mb-4">
              Join contests, solve problems, and climb the leaderboard.
            </p>
            <div className="flex gap-2 justify-center">
              <Link href="/signup">
                <Button>Sign Up</Button>
              </Link>
              <Link href="/login">
                <Button variant="outline">Sign In</Button>
              </Link>
            </div>
          </div>

          <div className="rounded-none border bg-card p-6 text-center">
            <h2 className="text-2xl font-semibold mb-2">Organizers</h2>
            <p className="text-muted-foreground mb-4">
              Create contests, manage problems, and track participants.
            </p>
            <div className="flex gap-2 justify-center">
              <Link href="/org/signup">
                <Button>Sign Up</Button>
              </Link>
              <Link href="/org/login">
                <Button variant="outline">Sign In</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
