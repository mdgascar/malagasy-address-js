# @mdgascar/places

Find, list and search the regions, districts, communes and fokontany of Madagascar, from the
OCHA COD-AB list ([COD-AB for Madagascar](https://data.humdata.org/dataset/cod-ab-mdg), CC BY-IGO, see the NOTICE of the
repository). Zero dependencies, ESM + CommonJS +
types.

Implements spec 0.1.0.

```sh
npm install @mdgascar/places
```

The regions, districts and communes (about 1,800 places, 18 KB gzipped) are part of the package.
The 17,000 fokontany are raw files, two per region (`data/fokontany/MG11.json` for the names and
`data/geo/MG11.json` for the points, 3 to 60 KB each),
that you load when you need them, so an app that needs one region does not carry the other 23.

```ts
import {
  distanceBetween,
  findPlace,
  formatPlace,
  listPlaces,
  loadPlaces,
  locatePlace,
  nearestPlace,
  searchPlaces,
} from '@mdgascar/places';
import { readFile } from 'node:fs/promises';

findPlace('MG11102430').name; // 'Ankadinandriana' (a commune)
findPlace('MG11102430').parents[0]?.name; // 'Analamanga' (its region)
listPlaces('MG11'); // the districts of Analamanga
searchPlaces('avaradrano', { level: 'district' })[0]?.code; // 'MG11102'
searchPlaces('ambohi', { within: 'MG11102' })[0]?.name; // a place below that district
formatPlace('MG11102'); // 'Antananarivo Avaradrano, Analamanga'
locatePlace('MG11').areaKm2; // the area of Analamanga in km2
nearestPlace(-18.9, 47.52, 'region').name; // 'Analamanga'
distanceBetween('MG11', 'MG12'); // the km between the two regions

const read = async (path: string) =>
  JSON.parse(await readFile(`node_modules/@mdgascar/places/data/${path}`, 'utf8'));
const places = await loadPlaces({ read, regions: ['MG11'] });
places.findPlace('MG11102430001').name; // 'Ankadinandriana' (a fokontany)
places.listPlaces('MG11102430'); // the fokontany of the commune
```

`searchPlaces` puts the best match first: the exact name, then names that start with the text, then
the rest. `within` keeps the places below a code and `level` keeps one level; they combine.

`loadPlaces` returns the same functions with the loaded fokontany added. The reader is yours: read
the file from the disk as above, or host the `data/` folder and use
`fetchBlobReader('https://example.com/malagasy-data/')` in a browser or on a server. Without
`regions`, all 24 regions load.

`locatePlace` gives the point (latitude and longitude, 5 decimals) and the area of a place.
`nearestPlace` finds the place of a level whose point is nearest to a point in Madagascar: it
answers "nearest point", not "contains". `distanceBetween` is the great circle distance in km
between two places, rounded to metres. Fokontany points are in `data/geo/`, which `loadPlaces`
reads next to `data/fokontany/`.

Errors are `MalagasyAddressError` with a shared code: `INVALID_TYPE`, `INVALID_FORMAT`,
`UNKNOWN_PLACE`, `OUT_OF_RANGE`. `safeFindPlace` returns `{ success, data | error }` instead of throwing.

## Requirements

Node.js 22.18 or later (tested on 22, 24 and 26), Bun, Deno, or a browser with ES2022 (Chrome
and Edge 94+, Firefox 93+, Safari 16.4+). ESM and CommonJS.

Rules, sources and recorded disagreements: [spec/places](https://github.com/mdgascar/malagasy-address-spec/blob/dev/modules/places/README.md).
