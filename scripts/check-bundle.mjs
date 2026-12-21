import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { rolldown } from "rolldown";
import pkg from "../package.json" with { type: "json" };

const require = createRequire(import.meta.url);
const samples = {
  jalali: [1, 1, "jalali-01-01-3imwl2"],
  gregorian: [11, 25, "gregorian-11-25-e059d9c8"],
  hijri: [10, 1, "hijri-10-01-hum8ft"],
};

// Bundle each import in isolation so a root import cannot mask a missing registration.
for (const [path, entry] of Object.entries(pkg.exports)) {
  const specifier = pkg.name + path.slice(1);
  for (const file of [entry.import, entry.require]) {
    assert.ok(pkg.sideEffects.includes(file), `Missing side effect declaration for ${file}`);
  }
  const input = resolve("consumer.mjs");
  const bundle = await rolldown({
    input,
    treeshake: true,
    plugins: [
      {
        name: "test-consumer",
        resolveId: (id) => (id === input ? id : null),
        load: (id) => (id === input ? `export { getEvents } from "${specifier}";` : null),
      },
    ],
  });
  const {
    output: [chunk],
  } = await bundle.generate({ format: "esm", minify: true });
  await bundle.close();
  const esm = await import(
    `data:text/javascript;base64,${Buffer.from(chunk.code).toString("base64")}`
  );
  const cjs = require(specifier);
  for (const [calendar, [month, day, id]] of Object.entries(samples)) {
    const included = path === "." || path === `./${calendar}`;
    assert.equal(chunk.code.includes(id), included, `${specifier} data for ${calendar}`);
    if (included) {
      for (const api of [esm, cjs]) {
        assert.ok(
          api.getEvents(calendar, month, day).some((event) => event.id === id),
          specifier,
        );
      }
    }
  }
  console.log(`Verified ${specifier} (tree-shaken ESM and CommonJS)`);
}

// Business-day helpers need all calendars and are deliberately root-only.
for (const api of [await import(pkg.name), require(pkg.name)]) {
  const next = api.nextBusinessDay(new Date("2025-12-25T00:00:00Z"));
  assert.equal(next.toISOString(), "2025-12-27T00:00:00.000Z");
}
for (const calendar of Object.keys(samples)) {
  const specifier = `${pkg.name}/${calendar}`;
  for (const api of [await import(specifier), require(specifier)]) {
    assert.ok(!("nextBusinessDay" in api), specifier);
  }
}
