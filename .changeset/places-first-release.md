---
'@mdgascar/places': minor
---

First release: `findPlace`, `listPlaces`, `searchPlaces` (best match first, with `level` and `within` options) and `formatPlace`, `locatePlace` (point and area), `nearestPlace` and `distanceBetween` over the regions, districts, communes and fokontany of Madagascar (spec 0.1.0), from the OCHA COD-AB (CC BY-IGO). The 17,000 fokontany are raw files, a names file and a points file per region, loaded with `loadPlaces`, so the package itself stays small.
