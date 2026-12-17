---
status: accepted
---

# Mantine for UI components and charts

The PWA is built with Mantine. The Applications sub-tab needs a sortable table and bar graphs, and Mantine provides both: its table components and `@mantine/charts`. It also has the phone-friendly basics the wireframes use (tabs, segmented controls, modals, menus, form inputs), and one theme object set from the brand tokens in `assets/jobif-brand-kit/jobif.css` styles all of it to match the hi-fi wireframes.

## Considered Options

- **Hand-written CSS, as in the local-first client**: rejected because building a responsive table, charts, modals and accessible menus by hand would take longer than the rest of the UI.
- **shadcn/ui + Tailwind**: rejected because it has no charts of its own and means learning Tailwind as well.
- **MUI**: rejected because its Material look fights the brand, and restyling it costs more than theming Mantine.

## Consequences

- Mantine ends up in nearly every component, so switching libraries later would mean rewriting most of the UI.
