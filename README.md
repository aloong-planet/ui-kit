# ui-kit

React components and themes built on shadcn/ui (Base UI), styled by your app's own Tailwind CSS v4.

The kit is one npm package, `@aloong-planet/ui`, which carries the components and the theme stylesheet; an app
installs it and compiles the styles with its own Tailwind CSS v4. It provides the following components (button, search box,
select, segmented control, card, badge, tooltip, drawer, confirm dialog, toast, skeleton, tabs, collapsible, in-page alert, toggle, switch, checkbox, checkbox group, radio group, slider, combobox, text field, text area, OTP field, native select, date picker, table, sidebar, breadcrumb, pagination and bar chart) and four themes
(<!-- members: Theme -->purple, blue, amber and green), each in light and dark. It requires React 19.

How to set up and use the package in an app is in the package's own readme,
[`packages/ui/README.md`](packages/ui/README.md).

## Layout

This repository is a pnpm workspace. Besides its private root, it has two packages:

| Directory | Contents |
|---|---|
| `packages/ui` | The package `@aloong-planet/ui`: the components, the ThemeProvider, the apply function, the theme stylesheet, and the package's own tests |
| `storybook` | Storybook, which uses the package exactly as an app does: stories for every component, for the theming and for a form built from the form controls, and the browser tests that drive them. It is private and never published |

## Development

Install the dependencies, then, once, the Chromium that Playwright drives the browser tests in:

```sh
pnpm install
pnpm --filter @aloong-planet/ui-storybook exec playwright install chromium
```

| Command | What it does |
|---|---|
| `pnpm dev` | Builds the package, then rebuilds it on every change and serves Storybook at <http://localhost:6006>, or at the port `STORYBOOK_PORT` names |
| `pnpm build` | Builds the package into `packages/ui/dist` |
| `pnpm typecheck` | Type-checks both packages. The stories type-check against the built package, so run `pnpm build` first |
| `pnpm lint` | Runs ESLint over the repository and fails on any warning |
| `pnpm check:tokens` | Checks the theme stylesheet's tokens against the token table in [`docs/specs/theming.md`](docs/specs/theming.md) and against their Tailwind mapping, and checks the component source against the tokens and the scale |
| `pnpm check:inventory` | After `pnpm build`, compares the component lists in this README, the component spec and Storybook with the public exports. Checks named size tables, rendered Sizes stories and the package README's large Button variants. |
| `pnpm test` | Runs both packages' tests with Vitest, in Node and in headless Chromium; every story runs as a test |
| `pnpm --filter @aloong-planet/ui-storybook build-storybook` | Builds a static Storybook into `storybook/storybook-static` |

When Storybook stops with an error under `pnpm dev`, it leaves its debug log in `storybook/.logs/debug-storybook.log`,
which Git ignores.

Keep each README inventory in a single top-level Markdown paragraph. In the component spec, the check reads
members from the first column of each top-level inventory table. Keep each size or variant table under its component heading.

CI's Kit checks job runs `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm check:tokens`, `pnpm check:inventory`
and `pnpm test`, in that order, on Node 26. Changes to either README or the component spec also select Kit checks.

CI's Repository policy job runs `node --test .github/ci/*.test.mjs` on every pull request, whatever it changes.
One of its checks compares the lists of the themes, modes and looks in the repository's Markdown files with
`packages/ui/src/theming.ts`. Mark such a list with an HTML comment: which sentences count as a list, and how to
mark one, is written at the top of `.github/ci/member-lists.test.mjs`.

## Specs

What the kit does, the terms it uses and the decisions behind it are written in [`docs/specs/`](docs/specs/README.md),
one spec per feature, each listed in its index.

## License

[MIT](LICENSE).
