import { useEffect, useState } from "react";
import type { MotionPreference } from "../lib/types";

const QUERY = "(prefers-reduced-motion: reduce)";

function readSystemPreference() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(QUERY).matches
    : false;
}

export function useReducedMotion(preference: MotionPreference) {
  const [systemReduced, setSystemReduced] = useState(readSystemPreference);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(QUERY);
    const update = () => setSystemReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return preference === "reduced" || (preference === "system" && systemReduced);
}