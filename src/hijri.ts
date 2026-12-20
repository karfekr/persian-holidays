//? src/hijri  →  entry: "persian-holidays/hijri"
// Keeps the bundle small

export * from "./public";

import { registerData } from "./core/loader";
import hijriEvents from "./data/hijri.json" with { type: "json" };
import type { RawEvent } from "./types";

registerData("hijri", hijriEvents as RawEvent[]);
