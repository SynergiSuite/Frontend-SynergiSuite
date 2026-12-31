# UI components

Use ReUI for new UI components and UI changes. Place ReUI primitives in
`src/components/reui`, using the existing Tailwind theme and `@/lib/utils`.
The `@reui` shadcn registry is configured in `components.json`.

Import `toast` from `@/components/reui/sonner` for all notifications. Mount
`Toaster` once in the root layout. Use success, error, warning, and info variants;
update async loading notifications with the same toast ID. Keep persistent
notices dismissible and preserve server-provided retry timing.

Use `FormError` from `@/components/reui/form-error` for persistent form errors
and `FieldError` for validation beside a field. Give summaries a specific heading
and preserve error refs, input associations, and entered values.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
