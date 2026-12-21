"use client";

import { useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import * as Popover from "@radix-ui/react-popover";
import { LoaderCircle, Menu, Moon, Settings, Activity, Sun, X } from "lucide-react";
import { cn } from "@/lib/utils";

const pages = [
  { href: "/", label: "Overview" },
  { href: "/services", label: "Services" },
  { href: "/analytics", label: "Usage Analytics" },
  { href: "/reliability", label: "Reliability" },
];

function NavigationStatus() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span
      role="status"
      className="absolute inset-0 grid place-items-center rounded-md bg-white"
    >
      <LoaderCircle className="size-4 animate-spin text-blue-600" />
      <span className="sr-only">Loading page…</span>
    </span>
  ) : null;
}

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("opspulse-theme", theme);
  } catch {
    // The current page can still change theme when storage is unavailable.
  }
}

export function DashboardNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = pages.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      aria-current={pathname === href ? "page" : undefined}
      className={cn(
        "relative flex min-h-10 items-center rounded-md px-3 text-sm md:min-h-8",
        pathname === href
          ? "nav-current font-semibold"
          : "text-slate-600 hover:bg-slate-100"
      )}
    >
      {label}
      <NavigationStatus />
    </Link>
  ));

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="dashboard-width flex h-14 items-center gap-2 sm:gap-6">
        <Link
          href="/"
          aria-label="OpsPulse overview"
          className="flex items-center gap-2.5 rounded-md font-semibold tracking-tight"
        >
          <span className="grid size-7 place-items-center rounded-md bg-[#2563ff] text-[#fff]">
            <Activity className="size-4" strokeWidth={2.4} aria-hidden="true" />
          </span>
          OpsPulse
        </Link>
        <nav aria-label="Global navigation" className="hidden items-center gap-1 md:flex">
          {links}
        </nav>
        <div className="ml-auto flex items-center gap-0 sm:gap-1">
          <button type="button" onClick={toggleTheme} className="nav-icon">
            <span className="light-only">
              <Moon className="size-4 fill-current stroke-none" />
              <span className="sr-only">Switch to dark mode</span>
            </span>
            <span className="dark-only">
              <Sun className="size-4" />
              <span className="sr-only">Switch to light mode</span>
            </span>
          </button>
          <Link
            href="/settings"
            aria-label="Settings"
            title="Settings"
            aria-current={pathname === "/settings" ? "page" : undefined}
            className="nav-icon relative"
          >
            <Settings className="size-4" strokeWidth={2.5} />
            <NavigationStatus />
          </Link>
          <span className="ml-1 grid size-8 place-items-center rounded-full bg-slate-200 text-xs font-medium text-slate-700">
            AR
          </span>
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              className="nav-icon md:hidden"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={6}
                collisionPadding={12}
                aria-label="Navigation menu"
                className="z-50 max-h-[var(--radix-popover-content-available-height)] w-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg md:hidden"
              >
                <nav aria-label="Global navigation">{links}</nav>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </div>
    </header>
  );
}
