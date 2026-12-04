import { emWidth } from "@/lib/textWidth";

// How wide the contact lines are, in em of the address's font size, so CSS
// can size the address to fit: font-size = available width / these.

/** The contact block on phones: the address plus a little room. */
export const contactLineEm = (email: string) => emWidth(email) + 0.641;

/** The menu, stacked: the address alone. */
export const menuEmailEm = (email: string) => emWidth(email);

/**
 * The menu on one line: the address, the profiles (set at 0.78em, each with
 * a 1.17em arrow, 0.9em apart; see Navbar) and the space between.
 */
export const menuLineEm = (email: string, profiles: readonly string[]) =>
  emWidth(email) +
  0.78 *
    (profiles.reduce((sum, name) => sum + emWidth(name) + 1.17, 0) +
      (profiles.length - 1) * 0.9) +
  2.514;
