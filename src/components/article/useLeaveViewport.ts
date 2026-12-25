import { type RefObject, useEffect } from "react";

/** 図が画面の外に出たときに呼び出す。画面の外で動き続けて、読書中の注意を引かないようにする。 */
export function useLeaveViewport(ref: RefObject<HTMLElement | null>, onLeave: () => void): void {
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) onLeave();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, onLeave]);
}
