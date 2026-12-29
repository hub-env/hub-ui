# Coding Rules

## Style encapsulation: when a library component may leave it

`ViewEncapsulation.Emulated` is the default and stays the default. Turning it off — or
reaching past it with `::ng-deep` — publishes the component's stylesheet into the
application's global cascade, where it competes with rules the library never sees and cannot
be removed by anyone who did not know it was there. So it needs a reason, and the reason has
to be one of these four.

**1. The element is not in the component's own view.** Content the consumer wrote and the
component only receives — `<ng-content>` slots, or nodes moved in imperatively as the modal
and portal windows do — carries the consumer's `_ngcontent` marker, not the component's, so
an encapsulated rule never reaches it. Same for a node the component creates on `document.body`
(a backdrop, an overlay) and for a class it writes on `body` or `:root`.

**2. The stylesheet is a public contract a consumer's own sheet has to reproduce.** When the
library ships a Sass mixin that emits rules for the component's *inner* elements, those rules
are authored outside the component and cannot carry its marker attribute. The component's own
rules must then match on the same plain selectors, or the built-in variants and the
consumer-generated ones stop being interchangeable.

**3. The rules also dress a sibling that is not this component.** One base stylesheet shared by
a component and a directive — `<hub-icon>` and `[hubIcon]` — is emitted once from the
component, and the directive's host is nobody's view.

**4. A third-party directive builds its element outside your reach** and accepts no class of
yours. Rare; the same rule applies — state which library and which element.

**What is not a reason:** applying the host's own class from the stylesheet (use `:host`);
"the tokens need to be global" (declare them on `:host` and let the consumer re-declare them
wherever they want — a custom property inherits); needing to beat a consumer's utility class
(that is a specificity decision, and it does not need the whole sheet made global); and "the
other components in this library already do it".

**Every exception is written down where it is taken.** A comment immediately above
`encapsulation: ViewEncapsulation.None` (or above the `::ng-deep` rule) naming which of the
four reasons applies and which element forced it. Not a link to this file — the reason the
next reader needs is the specific one, and it belongs at the exception. Without that comment
the exception cannot be reviewed, and nobody can ever tell whether it is still needed.

**Namespacing is required, not optional.** A global rule is still the library's, so every
selector it emits stays under the component's own `.hub-<component>*` prefix. No bare element
selectors, no utility-class names, nothing that could match an element the library does not own.

## Releasing a package

1. Set the version in `projects/<package>/package.json`.
2. In its `CHANGELOG.md`, turn `## [Unreleased]` into `## [x.y.z] - YYYY-MM-DD`. A breaking change
   also goes in `BREAKING_CHANGES.md`.
3. Commit it as `release(<package>): version x.y.z` and tag that commit `<npm name>@x.y.z`, for
   example `ng-hub-ui-modal@22.16.3`.
4. Run `npm run publish <package>`. It builds the package and the ones it uses, and stops if a file
   the package lists is missing. Add `-- --dry-run` to see what npm would receive.

`ng add ng-hub-ui` offers the libraries listed in
`projects/installer/schematics/ng-add/library-packages.ts`. A new library, or a version it should
install, is added there, and then the installer is released too. The `.js` files its build writes in
`schematics/` are not committed.
