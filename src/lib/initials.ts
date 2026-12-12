/** Up to two capital letters for an avatar: "Asha Khan" gives "AK". Works with any script. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const letters = words.map((word) => Array.from(word)[0]?.toLocaleUpperCase() ?? "").join("");
  return letters || "?";
}
