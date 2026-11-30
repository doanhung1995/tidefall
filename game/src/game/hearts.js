// Three hearts stand between the diver and the tide. Eels take one; losing all of them, or running
// out of air, ends the run as "Swallowed by the tide".
export function createHearts(start = 3) {
  let hearts = start;
  const max = start;

  return {
    damage(amount = 1) {
      hearts = Math.max(0, hearts - amount);
      return hearts;
    },
    heal(amount = 1) {
      hearts = Math.min(max, hearts + amount);
      return hearts;
    },
    reset() {
      hearts = max;
    },
    get hearts() {
      return hearts;
    },
    get max() {
      return max;
    },
    get dead() {
      return hearts <= 0;
    },
  };
}