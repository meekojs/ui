import { fileIcons, icons } from '../../dist/app/lib/theme/icons.js'

/** What an icon of the package, or of <UIAttachment>, draws inside its <svg>, to look for it in a regular expression. */
export const drawing = (name) => (icons[name] ?? fileIcons[name])[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The `d` of the first `<path>` of an icon of the package. */
export const strokeOf = (name) => / d="([^"]*)"/.exec(icons[name][1])[1]
