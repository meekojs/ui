export default {
	modules: ['@meekojs/ui', '@meekojs/i18n'],
	theme: { default: 'dark' },
	viewTransitions: true,
	document: { lang: 'es' },
	i18n: { defaultLocale: 'es', catalogs: { es: 'app/locales/es.json', en: 'app/locales/en.json' } },
	server: { adapter: 'node' },
}
