# Dependency security fixes

Reviewed on 2026-12-31 using npm audit, including development dependencies.

| Finding | Previous version | Resolution |
| --- | --- | --- |
| css-what (moderate) | 6.2.2 | Override to patched 8.1.0. |
| domutils (high) | 3.2.2 | Override to patched 4.1.0. |
| css-select (high, inherited) | 5.2.2 | Keep the existing API; replace its vulnerable parser dependencies through overrides. |
| svgo (moderate, inherited) | 3.3.5 | Keep the existing SVGR toolchain; replace its vulnerable parser dependencies through overrides. |
| tar (high) | 7.5.24 | Remove it by updating Tailwind and its PostCSS plugin from 4.1.11 to 4.1.18. |

The parser overrides cross major versions because the fixes are not available on
the older dependency ranges. Their ESM exports require the Node.js versions
specified in `package.json`. The existing SVG assets and styled SVG selector
optimization must continue to work before these overrides are changed or removed.

The existing Next.js 16.5.3 installation is retained. Its compatibility updates use
`--webpack` for the custom SVG loader, remove the unsupported `eslint` option from
`next.config.ts`, and replace `next lint` with the ESLint CLI. Development and
production output remain separate.

Verification after a clean installation:

- `npm ci`: successful.
- `npm audit`: 0 vulnerabilities across runtime and development dependencies.
- `npm run build`: successful, including Next.js TypeScript checks.
- `node --test tests/*.test.cjs`: 13 tests passed.
- SVG regression coverage converts all 12 existing SVG assets and checks class and
  attribute selector styling.
- Targeted ESLint checks for the updated configuration files passed.

No advisories are ignored. Re-run `npm ci`, `npm audit`, `npm run build`, and
`node --test tests/*.test.cjs` when refreshing the lockfile. The audit result is a
snapshot of published advisories, not a guarantee against unknown vulnerabilities.

References:

- [css-what advisory and patched version](https://github.com/advisories/GHSA-4x64-245j-54h4)
- [domutils advisory and patched version](https://github.com/advisories/GHSA-42h4-gpjh-8xhf)
- [Next.js 16 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16)
