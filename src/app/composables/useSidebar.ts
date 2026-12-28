import { useStorage } from '@meekojs/meeko/framework'
/** If the sidebar of a site only shows its icons, which is remembered. One for each site, by its home: whoever asks for the same one shares it. */
export const useSidebar = (home: string) => {
	const key = `sidebar:${home}`
	return { isNarrow: useStorage(key, false), key }
}
