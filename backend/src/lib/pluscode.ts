/**
 * Plus Code (Open Location Code) decoding, so a team member can paste the code Google Maps
 * shows ("PHQ6+9Q Iloilo City") instead of copying latitude and longitude by hand.
 * Decodes full codes and short codes (completed from a reference point) of 8 to 10 digits.
 */
const ALPHABET = "23456789CFGHJMPQRVWX";
const RESOLUTION = [20, 1, 0.05, 0.0025, 0.000125]; // degrees covered by each pair of digits

/** the first `n` digits of the code that contains `ref` */
function prefix(ref: [number, number], n: number): string {
  let lat = ref[0] + 90;
  let lng = ref[1] + 180;
  let out = "";
  for (let i = 0; out.length < n; i++) {
    const a = Math.floor(lat / RESOLUTION[i]);
    const b = Math.floor(lng / RESOLUTION[i]);
    out += ALPHABET[a] + ALPHABET[b];
    lat -= a * RESOLUTION[i];
    lng -= b * RESOLUTION[i];
  }
  return out.slice(0, n);
}

/**
 * Centre of a Plus Code's cell as [lat, lng]. Text after the code ("PHQ6+9Q Iloilo City") is ignored.
 * A short code is completed with the cell nearest `ref`. Accepts 10-digit codes and the 11-digit form with a
 * grid digit; a lone digit after the "+" is refused.
 */
export function decodePlusCode(input: string, ref?: [number, number]): [number, number] {
  const code = input.trim().toUpperCase().split(/\s+/)[0] ?? "";
  const m = /^([2-9CFGHJMPQRVWX]{2,8})\+([2-9CFGHJMPQRVWX]{0,3})$/.exec(code);
  if (!m) throw new Error(`"${input}" is not a Plus Code.`);
  let [, before, after] = m;
  // digits come in pairs, with an optional 11th "grid" digit; one digit after the "+" is a mistake
  if (before.length % 2 || after.length === 1) throw new Error(`"${input}" is not a 10-digit Plus Code.`);
  const missing = before.length < 8 ? 8 - before.length : 0;
  if (missing) {
    if (!ref) throw new Error(`"${input}" is a short code and needs a reference point.`);
    before = prefix(ref, missing) + before;
  }
  const digits = before + after.slice(0, 2);
  let lat = -90;
  let lng = -180;
  const pairs = digits.length / 2;
  for (let i = 0; i < pairs; i++) {
    lat += ALPHABET.indexOf(digits[2 * i]) * RESOLUTION[i];
    lng += ALPHABET.indexOf(digits[2 * i + 1]) * RESOLUTION[i];
  }
  if (after.length === 3) {
    // the 11th digit splits the last cell into a grid of 5 rows by 4 columns
    const g = ALPHABET.indexOf(after[2]);
    const last = RESOLUTION[pairs - 1];
    lat += (Math.floor(g / 4) + 0.5) * (last / 5);
    lng += ((g % 4) + 0.5) * (last / 4);
  } else {
    lat += RESOLUTION[pairs - 1] / 2;
    lng += RESOLUTION[pairs - 1] / 2;
  }
  if (missing && ref) {
    // the code is named for the cell that contains the reference; if the decoded cell is more than half a
    // cell away, the code belongs to the neighbouring one
    const cell = RESOLUTION[missing / 2 - 1];
    if (ref[0] + cell / 2 < lat) lat -= cell;
    else if (ref[0] - cell / 2 > lat) lat += cell;
    if (ref[1] + cell / 2 < lng) lng -= cell;
    else if (ref[1] - cell / 2 > lng) lng += cell;
  }
  return [lat, lng];
}
