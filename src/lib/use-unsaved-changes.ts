import { useEffect } from "react";

/**
 * Asks the browser to confirm before the page is reloaded, closed or left through a full page load while a form
 * has unsaved edits. In-app links are not covered: Next.js changes pages without unloading this one.
 */
export function useUnsavedChangesWarning(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers need returnValue set to show the prompt.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
