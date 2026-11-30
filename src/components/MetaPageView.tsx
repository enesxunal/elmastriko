"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { analyticsAllowed, currentAnalyticsPage } from "@/lib/analytics-client";
import { gaPageView, syncGaPrivacy } from "@/lib/ga4";
import { metaTrack } from "@/lib/meta-pixel";
export default function MetaPageView() {
  const pathname = usePathname();
  useEffect(() => {
    const update = () => {
      syncGaPrivacy();
      if (!pathname || !analyticsAllowed(pathname)) return;
      try { const page = currentAnalyticsPage(pathname); gaPageView(page.id); metaTrack("PageView", {}, page.id); } catch {}
    };
    update();
    window.addEventListener("storage", update);
    window.addEventListener("et-measurement-preference", update);
    return () => { window.removeEventListener("storage", update); window.removeEventListener("et-measurement-preference", update); };
  }, [pathname]);
  return null;
}
