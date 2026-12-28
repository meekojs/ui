import { href } from '@meekojs/meeko/framework'

import type { UILinkItem } from '../types/ui'
/** Where a link goes. */
export const addressOf = (item: UILinkItem) => (item.to === undefined ? item.href : href(item.to))

const pathOf = (address: string) => address.split(/[?#]/)[0]!.replace(/(?<=.)\/$/, '')

/** The one of this page or, if there is none, the closest one that it is under: the first tab of a section has all the others under it. */
export const currentAddress = (addresses: readonly string[], path: string) => addresses.filter((address) => `${pathOf(path)}/`.startsWith(`${pathOf(address)}/`)).sort((first, second) => pathOf(second).length - pathOf(first).length)[0]

/** It is the page itself, and not another one under it. */
export const isSamePage = (address: string, path: string) => pathOf(address) === pathOf(path)
