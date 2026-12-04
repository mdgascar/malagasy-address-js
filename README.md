<p align="center"><img src="https://raw.githubusercontent.com/mdgascar/.github/main/profile/assets/mark.png" alt="md.gascar" width="72"></p>

# malagasy-address-js

The regions, districts, communes and fokontany of Madagascar for JavaScript and TypeScript: find
a place by its code, list what is below it, search by name. Built from **one shared spec**, so
every language gives the same answers.

[![CI](https://github.com/mdgascar/malagasy-address-js/actions/workflows/ci.yml/badge.svg)](https://github.com/mdgascar/malagasy-address-js/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@mdgascar/places?label=%40mdgascar%2Fplaces)](https://www.npmjs.com/package/@mdgascar/places)

Implements [spec](https://github.com/mdgascar/malagasy-address-spec) **0.1.0**.

| Module                                                                                        | Package                               |
| --------------------------------------------------------------------------------------------- | ------------------------------------- |
| [places](https://github.com/mdgascar/malagasy-address-spec/blob/dev/modules/places/README.md) | [`@mdgascar/places`](packages/places) |

```sh
npm install @mdgascar/places
```

```ts
import { findPlace, formatPlace, listPlaces, searchPlaces } from '@mdgascar/places';

findPlace('MG11102430').name; // 'Ankadinandriana' (a commune)
listPlaces('MG11'); // the districts of Analamanga
searchPlaces('avaradrano', { level: 'district' })[0]?.code; // 'MG11102'
searchPlaces('ambohi', { within: 'MG11102' })[0]?.name; // a place below that district
formatPlace('MG11102'); // 'Antananarivo Avaradrano, Analamanga'
```

## How it works

```text
spec/modules/places/data.yaml  ──codegen──▶ packages/places/src/generated/ and data/
spec/modules/places/tests.yaml ──────────▶ conformance/ runs every vector
```

- **One source of truth.** The data lives once in
  [malagasy-address-spec](https://github.com/mdgascar/malagasy-address-spec), included here as a
  git submodule at `spec/`, with its source and the date it was checked. Code never hard-codes it.
- **Tests are the contract.** A port is done when it passes every vector.
- **Zero runtime dependencies.** ESM + CommonJS + types.

## Data and licence

The code is MIT. The place data comes from the OCHA COD-AB for Madagascar (CC BY-IGO): see
[`NOTICE`](NOTICE).

## Contributing

Data and test vectors go to
[malagasy-address-spec](https://github.com/mdgascar/malagasy-address-spec), no code needed. Code
changes: start with [CONTRIBUTING.md](.github/CONTRIBUTING.md).

## License

[MIT](LICENSE)
