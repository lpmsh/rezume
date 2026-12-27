"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

/** Session-aware header buttons: Dashboard when signed in, else Log in / Get Started. */
export function HeaderActions() {
  const { data: session } = authClient.useSession();

  if (session) {
    return (
      <Link href="/app">
        <Button size="sm">Dashboard</Button>
      </Link>
    );
  }

  return (
    <>
      <Link
        href="/login"
        className="text-neutral-500 hover:text-black transition-colors"
      >
        Log in
      </Link>
      <Link href="/signup">
        <Button size="sm">Get Started</Button>
      </Link>
    </>
  );
}
