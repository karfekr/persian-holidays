//? src/jalali  →  entry: "persian-holidays/jalali"
// Keeps the bundle small

export * from "./public";

import { registerData } from "./core/loader";
import jalaliEvents from "./data/jalali.json" with { type: "json" };
import type { RawEvent } from "./types";

registerData("jalali", jalaliEvents as RawEvent[]);
