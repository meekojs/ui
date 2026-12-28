/// <reference path="../types/virtual.d.ts" />
import type { IconData } from '@meekojs/icon'

import { icons } from 'virtual:meeko-ui-icons'

/** The icons of the app, by name, that its data can ask for: those of its `icon.include`. */
export const appIcons: Readonly<Record<string, IconData>> = icons
