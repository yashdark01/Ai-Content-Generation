"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, LayoutDashboard, LogIn, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setToken } from "@/store/slices/authSlice";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const token = useAppSelector((s) => s.auth.token);
  const dispatch = useAppDispatch();
  const router = useRouter();

  return (
    <div className="bg-background flex min-h-screen">
      <aside className="border-border bg-card text-card-foreground flex w-56 flex-col border-r p-4">
        <div className="mb-6 flex items-center gap-2 font-semibold tracking-tight">
          <FileText className="h-5 w-5" />
          AI Reports
        </div>
        <nav className="flex flex-1 flex-col gap-1 text-sm">
          <Link
            href="/dashboard"
            className="hover:bg-accent flex items-center gap-2 rounded-md px-2 py-2"
          >
            <LayoutDashboard className="h-4 w-4" />
            Reports
          </Link>
        </nav>
        <Separator className="my-4" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {token ? (
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 justify-start"
              type="button"
              onClick={() => {
                dispatch(setToken(null));
                router.push("/login");
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </Button>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "flex-1 justify-start",
              )}
            >
              <LogIn className="mr-2 h-4 w-4" />
              Log in
            </Link>
          )}
        </div>
      </aside>
      <div className="flex min-h-screen flex-1 flex-col">
        <main className="flex-1 p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
