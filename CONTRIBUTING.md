# Contributing to Hub UI

Thanks for taking the time to help. A typo fix or a clear bug report counts as much as a new feature.

## Where things live

| Folder | What it holds |
| --- | --- |
| [`projects/`](projects) | One folder per npm package, with its source, tests, `CHANGELOG.md` and `BREAKING_CHANGES.md`. It is named after the package without the prefix: `ng-hub-ui-board` is in `projects/board`. The `ng-hub-ui` installer is in `projects/installer` |
| [`scripts/`](scripts) | The commands that build, test and publish the packages |

The documentation site at [hubui.dev](https://hubui.dev/en/) is a private application that builds on this repository. That is where each change is tested against the live examples before it is released.

## Building and testing a package

You need Node 22 (22.22.3 or later), 24 (24.15 or later) or 26.

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install

npm run build modal   # the package and the ones it uses
npm test modal        # its tests
```

Without a name, both commands go through every package. `npm run format:check` checks the format of the code, and `npx prettier --write <file>` fixes it.

## Reporting a bug or asking for a feature

Open an issue in [hub-ui](https://github.com/hub-env/hub-ui/issues/new/choose) and pick the package from the list. A bug report is much easier to act on when it includes:

- the package and version (`npm ls ng-hub-ui-board` prints it);
- your Angular version;
- a minimal reproduction, ideally a StackBlitz;
- what you expected and what happened instead.

Security problems go by email, never in a public issue. See [SECURITY.md](.github/SECURITY.md).

## Sending a change to a package

1. Open an issue first for anything bigger than a small fix, so the approach is settled before you write it.
2. Fork this repository and create a branch.
3. Make the change, and add or update the `*.spec.ts` file next to the code you touched.
4. Add an entry to the package's `CHANGELOG.md` under `[Unreleased]`, in English.
5. Update `README.md` and `README.es.md` if the public API changed.
6. Run the tests of the package.
7. Open the pull request, link the issue, and say how you tested the change.

Before merging I also try each pull request against the examples of the documentation site, so you don't need access to it to contribute.

## Code guidelines

The packages follow the current [Angular style guide](https://angular.dev/style-guide). In practice:

- Standalone components with `ChangeDetectionStrategy.OnPush`, and signals for state.
- Built-in control flow (`@if`, `@for`, `@switch`) in templates, and no `CommonModule`.
- Host bindings and listeners in the `host` metadata object, not `@HostBinding` or `@HostListener`.
- Styles stay encapsulated and are themed through `--hub-*` custom properties. [CODING_RULES.md](CODING_RULES.md) lists the only reasons to leave encapsulation.
- JSDoc in English on public classes and methods, explaining why the code does what it does.
- Keyboard support and screen-reader behaviour are part of the feature. A change that breaks them is a bug.
- Formatting: tabs, single quotes, 128 columns, no trailing commas.

## Commit messages

Commits use [Conventional Commits](https://www.conventionalcommits.org/) with the package as the scope:

```
fix(board): announce the columns as the items of the board's list
feat(forms): add a clear button to the datepicker
docs(paginable): document the server-side mode
```

## Versioning

A package's major version matches the Angular major it supports, so a breaking change inside `22.x` is released as a minor version and explained in `BREAKING_CHANGES.md`. You don't need to bump versions in your pull request; that happens at release time.

## Finding something to work on

Issues labelled [`good first issue`](https://github.com/hub-env/hub-ui/labels/good%20first%20issue) are a reasonable size for a first contribution, and [`help wanted`](https://github.com/hub-env/hub-ui/labels/help%20wanted) marks the ones where outside help would make a difference. If you want to take one, leave a comment so nobody else starts on it at the same time.

## Code of conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contribution is released under the [MIT license](LICENSE).
