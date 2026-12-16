"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
/** The public header and footer do not belong in the admin area, which has its own header. */
export function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname === "/admin" || pathname.startsWith("/admin/") ? null : children;
}
