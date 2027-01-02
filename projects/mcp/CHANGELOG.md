# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The major version
tracks the Angular major the ng-hub-ui libraries target, as every package in the family does.

## [Unreleased]

## [22.1.0] - 2027-01-02

### Added

- React. The four tools take an optional `framework` (`angular` or `react`) and answer with the
  `react-hub-ui-*` packages: their install command, props, events, render props and hooks, `.tsx` examples and
  CSS variables. Without it they answer for Angular as before, unless the library is given by its
  React package name.
- A library that has no React package says so and lists the ones that do.

### Changed

- The source moved to [hub-ui](https://github.com/hub-env/hub-ui/tree/main/projects/mcp), the repository that now
  holds every Hub UI package. Nothing changes in how you install or use this one.

## [22.0.1] - 2026-11-16

### Fixed

- The package now links to its public source repository, [hub-env/ng-hub-ui-mcp](https://github.com/hub-env/ng-hub-ui-mcp).
  The previous link pointed to a repository that does not hold the server.

## [22.0.0] - 2026-11-15

### Added

- First release. An MCP server over stdio with four tools: `search_components`,
  `get_component_api`, `get_examples` and `get_css_variables`.
- The catalog is generated from the documentation site's own pages: API tables, registered
  examples with their code, and the CSS-variable tables. It is read live from
  `https://hubui.dev/mcp/catalog.json`, and the package carries a copy for when the network fails
  or `HUB_UI_MCP_OFFLINE=1` is set.
- Libraries with a migration guide (`ng-hub-ui-signature` from angular2-signaturepad,
  `ng-hub-ui-sortable` from ngx-sortablejs) point to it in every answer, and search finds them by
  the package being replaced.
- Search reads the site copy in its eight languages and matches on word starts, so «firma» finds
  the signature field and not «confirmar».
