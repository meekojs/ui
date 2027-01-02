/*
 * The pieces with a card of their own in the design system: what is read of their page of the playground, and what is said
 * of each one, in Spanish. Everything else comes from the sources. A new card is an entry here.
 */

/** A section of a page, by its `id`. One that has to be seen open says what is pressed in it, and the keys that go after. */
export interface PieceSection {
	readonly id: string
	readonly press?: string
	readonly keys?: readonly string[]
	/** What pressing it shows goes away by itself, as something that loads: it is held there while it is read. */
	readonly isBrief?: true
}

export interface Piece {
	/** Its page in `playground/app/pages`. */
	readonly page: string
	readonly sections: ReadonlyArray<PieceSection | string>
	/** For what needs room: its card is drawn at 960 px, and made smaller to fit. */
	readonly isWide?: true
	/** The section is the piece itself, not only what holds the example. */
	readonly isSection?: true
	/** Its lists are only drawn once they have been opened. */
	readonly hasLists?: true
	readonly summary: string
	/** What its preview does not say by itself. */
	readonly notes?: string
	readonly rules: readonly string[]
	readonly example: string
}

export const pieces: Readonly<Record<string, Piece>> = {
	UIButton: {
		page: 'button',
		sections: ['variantes-sobre-cada-superficie', 'que-no-se-puede-deshacer', 'con-icono', 'redondo', 'sin-poder-usarse', 'pequeno'],
		summary: 'Lo que se pulsa: una acción o, con `href`, un enlace con aspecto de botón.',
		rules: [
			'`variant="inverted"` es la acción principal: **una por pantalla**. Las demás, `default`; las de icono y las de un menú, `ghost` con `border="none"`.',
			'`danger` es para lo que no se puede deshacer. Con `inverted` (relleno), en el botón que ya lo hace; sin él, en el que antes pregunta. El texto también lo dice: «Eliminar», no «Aceptar».',
			'Solo un icono: pon `label`. Es su nombre para un lector de pantalla, y lo hace cuadrado.',
			'Mientras guarda, `loading`: conserva el foco e ignora los clics. `unavailable` se ve como `disabled`, pero no pierde el foco.',
			'`size="sm"` solo en sitios estrechos, como un aviso. Se dibuja menor, pero se pulsa en la misma zona.',
			'Para ir a otra página usa `href`; para hacer algo, `on:click`.',
		],
		example: `<UIButton variant="inverted" bind:loading="saving.value" on:click="save">
	<UIIcon name="lucide:save" />
	Guardar
</UIButton>

<UIButton danger label="Eliminar">
	<UIIcon name="lucide:trash-2" />
</UIButton>`,
	},
	UICard: {
		page: 'card',
		sections: ['partes', 'acciones-cabecera-propia-y-otra-dentro', 'una-dentro-de-otra', 'borde-y-separador', 'invertida'],
		summary: 'La base de todo lo que tiene superficie: título, acciones, contenido y pie.',
		rules: [
			'No pintes un fondo propio: elige `variant`. La línea la da `border`, que por defecto es `none`.',
			'Una card dentro de otra toma sola el fondo de la página, y una tercera vuelve a destacar. No hay que pedirlo.',
			'Las acciones van en el snippet `actions`: no hacen más alta la cabecera.',
			'`flush` para lo que va de lado a lado, como una lista. `scroll` deja a la vista el título y el pie.',
			'Para un formulario usa UIForm, y para una tabla, UITable: las dos ya son una card.',
		],
		example: `<UICard
	border="all"
	title="Diagnósticos, 30 días"
	description="Resumen del último mes."
>
	<p>128 recibidos, 12 más que el mes anterior.</p>
	<snippet name="footer">0 sin contactar · 128 en total</snippet>
</UICard>`,
	},
	UIInput: {
		page: 'input',
		sections: ['estados', 'tipos', 'icono-y-accion', 'que-se-vacia', 'con-contador'],
		summary: 'Un campo de texto con su etiqueta, su ayuda y su error.',
		rules: [
			'`label` es obligatoria. Si no debe verse, `hideLabel`: un lector de pantalla la sigue leyendo. El `placeholder` no la sustituye.',
			'El error ocupa el sitio de la ayuda, así que nada se mueve. Di qué pasa y cómo se arregla.',
			'En un formulario, `field` (de `useForm`) trae el valor, el nombre y el error; sin formulario, `model`.',
			'Solo tiene los tipos `text`, `email`, `password`, `tel` y `url`. Para lo demás hay otra pieza: UIDateInput, UITimeInput, UINumberInput, UISearchInput, UIPhoneInput y UITextarea.',
			'`counter` deja pasarse y lo dice en rojo: el límite lo comprueba el esquema del formulario.',
		],
		example: `<UIInput
	label="Proyecto"
	description="Se ve en la dirección de la página."
	placeholder="mi-proyecto"
	required
	bind:field="form.field('name')"
/>`,
	},
	UISelect: {
		page: 'select',
		sections: ['estados', 'que-se-puede-quitar', 'varias-opciones'],
		hasLists: true,
		summary: 'Una opción, o varias, de una lista que se abre bajo una caja como la de UIInput.',
		rules: [
			'Para dos a cinco opciones de una o dos palabras, UISegmentedControl; con textos más largos, UIRadioGroup. Con muchas, UICombobox añade una búsqueda.',
			'`placeholder` dice qué elegir mientras no hay nada; no lo uses como etiqueta.',
			'`clearable` solo si no es obligatorio.',
			'Con `multiple`, la lista sigue abierta mientras se elige y la caja no crece: dice cuántas son.',
			'El snippet `option` pinta cada opción, en la lista y en la caja.',
		],
		example: `<UISelect
	label="Proyecto"
	placeholder="Elige un proyecto"
	required
	bind:field="form.field('project')"
	bind:options="[{ label: 'Tienda', value: 'store' }, { label: 'Blog', value: 'blog' }]"
/>`,
	},
	UITable: {
		page: 'table',
		sections: ['con-orden', 'elegir-filas', 'vacia'],
		summary: 'Filas y columnas que se ordenan, se eligen, se pasan por páginas y se cargan.',
		rules: [
			'Necesita `columns`, `rows` y `rowKey`, y un nombre: `title` o, si no se ve, `label`.',
			'Las cifras llevan `numeric: true` en su columna: van al final y alineadas dígito con dígito.',
			'Una celda propia se escribe con el snippet `cell-<columna>`, que recibe la fila. Un estado, con UIBadge.',
			'Vacía, usa el snippet `empty` con un UIEmpty que diga qué hacer. No es lo mismo no tener nada que no encontrar nada.',
			'`loading` reserva el sitio de las filas (`loadingRows`), así que nada salta al llegar.',
			'Si el servidor ordena o pagina, pon `manual` y `total`.',
			'En un teléfono se quedan a la vista el nombre de la fila (la primera columna o la que lleve `isRowHeader`) y lo de `rowEnd`. No la conviertas en tarjetas ni quites columnas. Si una ocupa demasiado ahí, su `width` puede ser `{ narrow, wide }`.',
			'Lo de `rowEnd` lleva título, con `headerEnd`, solo si no se entiende sin él: un interruptor, un precio.',
		],
		example: `<UITable
	label="Proyectos"
	rowKey="id"
	model:sort="sort"
	bind:columns="columns"
	bind:rows="projects"
>
	<snippet name="cell-status" params="row">
		<UIBadge bind:status="statuses[row.status].status">{statuses[row.status].label}</UIBadge>
	</snippet>
</UITable>`,
	},
	UIModal: {
		page: 'modal',
		sections: [{ id: 'sin-codigo', press: '[command=show-modal]' }],
		summary: 'Una card sobre un `<dialog>` nativo, que oscurece la página.',
		rules: [
			'Se abre con un botón `command="show-modal"` y `commandfor`, sin código, o con `model`.',
			'El título pregunta o dice qué se hace, y el botón repite el verbo: «¿Archivar el diagnóstico?» → «Archivar».',
			'Una pregunta de sí o no se hace con `useConfirm`, no con un modal escrito a mano.',
			'Con `form` tiene los botones del formulario, se cierra al guardar y avisa antes de perder lo escrito. `danger` pone en rojo su botón.',
			'`closeOnBackdrop={false}` si un toque de más hace perder algo, como un pago. `closable={false}` si hay que responder antes de seguir: sin equis ni Escape, solo sus botones lo cierran.',
			'`size="sm"` para una pregunta y `lg` para una tabla o dos columnas. Para el detalle de algo o unos filtros, sin perder de vista la página, UIDrawer.',
		],
		example: `<UIButton command="show-modal" commandfor="archive">Archivar</UIButton>

<UIModal
	id="archive"
	title="¿Archivar el diagnóstico?"
	description="Deja de salir en la lista, pero no se borra."
>
	<snippet name="footer">
		<UIButton variant="inverted" command="close" commandfor="archive">Archivar</UIButton>
		<UIButton command="close" commandfor="archive">Cancelar</UIButton>
	</snippet>
</UIModal>`,
	},
	UISidebar: {
		page: 'sidebar',
		sections: ['con-submenus', { id: 'solo-iconos', press: '.ui-sidebar button:is([aria-controls], [aria-expanded], [aria-pressed])' }, 'con-una-marca', 'variante-inverted'],
		isWide: true,
		summary: 'El menú al lado de la página, que en un teléfono pasa a ser una barra con un cajón.',
		rules: [
			'Su padre tiene que ser un contenedor `flex`. Por debajo de 48rem (768 px) se cambia solo por la barra: no escribas otro menú para el teléfono.',
			'Los enlaces van en `groups`. Con `children`, uno abre y cierra sus páginas; solo hay un nivel.',
			'`count` es cuántos esperan respuesta, y un submenú cerrado suma los de sus páginas. `badge` es para un texto, como `Nuevo`.',
			'`collapsible` lo deja en iconos y lo recuerda: cada enlace necesita su `icon`, y el sitio, su logo.',
			'Los iconos que salen de los datos se declaran en `icon.include` de `meeko.config.ts`.',
			'Su variante es `page`: es parte de la página, no algo que está encima.',
		],
		example: `<UISidebar title="Meeko" collapsible bind:groups="groups">
	<snippet name="icon"><UIIcon name="lucide:hexagon" /></snippet>
	<snippet name="footer"><UITheme /></snippet>
</UISidebar>`,
	},
	UIPageHeader: {
		page: 'page-header',
		sections: ['de-una-pagina', 'con-la-ruta', 'de-una-seccion'],
		summary: 'El título de una página o de una sección, con lo que se puede hacer en ella.',
		rules: [
			'Uno por página con `headingLevel` 1, que es el valor por defecto y el único `h1`. Con 2 o más es el de una sección, y es más pequeño.',
			'Aquí va la acción principal de la página: **un solo** botón `inverted`, el último de `actions`.',
			'La ruta va en `breadcrumb`, las pestañas de la página en `tabs` y un estado junto al título en `mark`.',
			'Si lo que titula tiene borde, el título va en la UICard.',
		],
		example: `<UIPageHeader
	title="Pedidos"
	description="Todo lo que se ha vendido, con su estado y su factura."
>
	<snippet name="actions">
		<UIButton>Exportar</UIButton>
		<UIButton variant="inverted">
			<UIIcon name="lucide:plus" />
			Nuevo pedido
		</UIButton>
	</snippet>
</UIPageHeader>`,
	},
	UITabs: {
		page: 'tabs',
		sections: ['basicas', 'con-una-linea', 'con-icono-y-contador', 'con-una-deshabilitada'],
		summary: 'Partes de lo mismo, de las que solo se ve una.',
		rules: [
			'Si cada parte es una página con su dirección, usa UINavTabs. Para elegir un valor, UISegmentedControl.',
			'`border="bottom"` (una línea) en las partes principales de una página o de una card; el fondo, para los grupos pequeños y las pestañas dentro de otras.',
			'`label` dice de qué son: solo lo oye un lector de pantalla.',
			'El snippet `tab` añade un icono o un UIBadge con la cuenta.',
		],
		example: `<UITabs border="bottom" label="Bandeja" bind:options="trays">
	<snippet name="tab" params="option">
		{option.label}
		<UIBadge if="counts[option.value]">{counts[option.value]}</UIBadge>
	</snippet>
	<snippet name="panel" params="option">
		<p>Contenido de {option.label}.</p>
	</snippet>
</UITabs>`,
	},
	UIBadge: {
		page: 'badge',
		sections: ['estados', 'con-icono', 'contadores', 'del-color-de-su-estado', 'junto-a-otros-controles'],
		summary: 'Cómo está algo, o cuántos hay. Se lee y no se pulsa.',
		rules: [
			'El color va en el punto o en el icono, y el texto dice lo mismo: no todo el mundo distingue los colores.',
			'Con `status` hay punto. Sin él no: es una categoría o una cuenta.',
			'`inverted` solo para una cuenta que pide atención. Con `status` se rellena de su color: para una cifra que se mira de lejos, con un texto al lado que diga de qué es.',
			'Dos o tres palabras. En una tabla, `truncate` lo deja en una línea; con muchas filas seguidas, `variant="ghost"` y `border="none"`.',
			'Si hace algo, es un UIButton.',
		],
		example: `<UIBadge status="warning">En revisión</UIBadge>
<UIBadge status="success">
	<UIIcon name="lucide:circle-check" />
	Pagada
</UIBadge>
<UIBadge>12</UIBadge>`,
	},
	UIAlert: {
		page: 'alert',
		sections: ['estados', 'con-una-accion', 'con-una-lista-de-errores'],
		summary: 'Un aviso que se queda en la página, con lo que se puede hacer al respecto.',
		rules: [
			'El color va solo en el icono y el texto dice lo mismo. Sin `status` no hay icono.',
			'Una acción corta, en `action`; varias o con otro aspecto, en el snippet `actions`.',
			'Para algo que se va solo, `useToast`; el error de un campo, en su `error`.',
			'Si aparece después de cargar la página, anúncialo: `role="alert"` para un error y `role="status"` para lo que puede esperar. Si ya venía con ella, ninguno.',
			'`closable` emite `close`: quien lo muestra lo quita y mueve el foco.',
		],
		example: `<UIAlert
	status="danger"
	title="No se ha podido guardar"
	description="Se ha perdido la conexión."
	bind:action="{ label: 'Reintentar', run: save }"
/>`,
	},
	UIEmpty: {
		page: 'empty',
		sections: ['todavia-no-hay-nada', 'sus-partes', 'nada-coincide'],
		summary: 'Lo que se ve cuando no hay nada: qué falta, para qué sirve y cómo empezar.',
		rules: [
			'No tiene superficie: va en una card, en una tabla o sobre la página.',
			'Una sola acción principal. Las partes son opcionales: lo pequeño lleva una línea.',
			'Una búsqueda sin resultados repite lo que se buscó y deja quitarlo.',
			'Si sale después de cargar, ponlo dentro de un `role="status"` que ya estuviera en la página.',
		],
		example: `<UIEmpty
	title="Todavía no hay proyectos"
	description="Un proyecto junta las tareas, los archivos y las personas de un trabajo."
>
	<snippet name="icon"><UIIcon name="lucide:folder" /></snippet>
	<UIButton variant="inverted">
		<UIIcon name="lucide:plus" />
		Nuevo proyecto
	</UIButton>
	<UIButton>Importar</UIButton>
</UIEmpty>`,
	},
	UINotifications: {
		page: 'notifications',
		sections: [
			{ id: 'en-la-barra', press: '.ui-notifications' },
			{ id: 'sin-avisos', press: '.ui-notifications' },
			{ id: 'con-error', press: '.ui-notifications' },
		],
		summary: 'La campana con cuántos avisos quedan sin leer, y el panel que los lista.',
		notes: 'Cada apartado se enseña con su panel abierto.',
		rules: [
			'Va en el snippet `actions` de UINavbar. Una por sitio.',
			'Los datos y el guardado son de la aplicación: pídelos en `open` y márcalos en `select` y `readAll`.',
			'Con `href`, un aviso es un enlace; sin él, un botón. Pulsarlo cierra el panel.',
			'`unread` dice cuántos quedan en total cuando `items` es solo la primera página.',
			'`status` da color al icono de un aviso; su texto también tiene que decir cómo está.',
			'El nombre de `icon` va también en `icon.include` de `meeko.config.ts`.',
			'Un aviso con botones propios se pinta con el snippet `row`: un UIItem que llama a `select`.',
		],
		example: `<UINotifications
	bind:items="items.value"
	bind:unread="unread.value"
	bind:loading="loading.value"
	bind:error="error.value"
	on:open="load"
	on:retry="load"
	on:select="markRead"
	on:readAll="markAllRead"
/>`,
	},
	UINavbar: {
		page: 'navbar',
		sections: ['enlaces-un-menu-y-acciones', 'donde-no-cabe', 'dentro-de-una-aplicacion', 'con-otra-cosa-en-lugar-de-los-enlaces', 'siempre-recogida-y-sin-enlaces', 'variantes'],
		isWide: true,
		summary: 'La barra de arriba: el nombre del sitio, sus enlaces y unas pocas acciones.',
		rules: [
			'Una por sitio, en el layout y no en cada página: así la marca de la página actual se desliza al cambiar. Se queda a la vista al desplazarse.',
			'`items` son enlaces y grupos con `title`, que se abren como un menú. Lo que va en `children` sale en ese menú bajo su nombre.',
			'Donde los enlaces no caben pasan solos a un cajón: no escribas otro menú para el teléfono. Con `compact` están siempre en él.',
			'Se marca un solo enlace, el más cercano, igual en la barra y en el cajón; el de `home`, solo en él. Con `match`, uno es también el de otras rutas: no toques `aria-current` a mano.',
			'En `actions` caben dos o tres en un teléfono, y **una sola** `inverted`.',
			'Junto a un UISidebar lleva `sidebar` y no repite el nombre ni los enlaces. Con un menú plegable, las dos llevan `collapsible` y el mismo `home`.',
			'El cajón sale por la izquierda; `drawerSide="right"` si el botón que lo abre está a la derecha. Con `drawerFull` ocupa todo el ancho de un teléfono.',
			'`width="page"` alinea el nombre y las acciones con el texto de la UIPage de debajo. `border="none"` donde hay poco de lo que separarla, como al entrar.',
		],
		example: `<UINavbar title="Meeko" bind:items="items">
	<snippet name="icon"><UIIcon name="lucide:hexagon" /></snippet>
	<snippet name="actions">
		<UIButton border="none" variant="ghost">Entrar</UIButton>
		<UIButton variant="inverted">Crear cuenta</UIButton>
	</snippet>
</UINavbar>`,
	},
	UIPage: {
		page: 'page',
		sections: ['con-su-titulo-y-su-contenido', 'estrecha', 'a-todo-lo-ancho', 'sin-nada-todavia'],
		isWide: true,
		summary: 'El contenido de una página: su ancho, sus márgenes y el espacio entre sus partes.',
		rules: [
			'Todo lo de una página va dentro de una. No le pongas márgenes ni separaciones propias: ya los tiene, también en el teléfono.',
			'Es el `<main>`, y solo hay uno por documento: va en el layout o en cada página. Dentro de otra, `as="div"`.',
			'`width="narrow"` para lo que se lee o se rellena de arriba abajo; `full` para una tabla ancha o un tablero.',
			'`fill` ocupa lo que deja la barra, sin márgenes: para un UISplitView, un mapa o una conversación, que se desplazan solos.',
			'`toc` pone al lado, en una pantalla ancha, el índice de sus UISection con `id`.',
			'Empieza con un UIPageHeader. El título y los botones no dependen de los datos, así que siguen ahí mientras carga.',
		],
		example: `<UIPage width="narrow">
	<UIPageHeader title="Perfil" description="Lo que ven los demás de ti." />
	<UIForm submitLabel="Guardar" bind:form="form">
		<UIInput label="Nombre" required bind:field="form.field('name')" />
	</UIForm>
</UIPage>`,
	},
	UISection: {
		page: 'section',
		sections: ['con-enlace', 'acciones', 'dentro'],
		isSection: true,
		summary: 'Una parte de la página, con su título y su propia dirección.',
		rules: [
			'Con `id` se puede enlazar (`/cuenta#facturas`), y junto al título sale cómo copiar la dirección. Que sea corto y no cambie: si lo cambias, los enlaces ya compartidos dejan de llegar.',
			'`headingLevel` es uno más que el de aquello en lo que está. Con 3 se ve más pequeña.',
			'Lo que se puede hacer con su contenido va en `actions`. En el teléfono, si no cabe, baja solo.',
			'No tiene fondo ni borde. Si los necesita, es una UICard; si es el título de la página, un UIPageHeader.',
		],
		example: `<UISection
	id="facturas"
	title="Facturas"
	description="Las del último año."
>
	<snippet name="actions">
		<UIButton>Descargar todas</UIButton>
	</snippet>
	<UITable label="Facturas" rowKey="number" bind:columns="columns" bind:rows="invoices" />
</UISection>`,
	},
	UIForm: {
		page: 'form',
		sections: ['con-un-servidor-real', 'con-un-pie-propio', { id: 'en-la-pagina', press: 'button[type=submit]' }],
		summary: 'Una card que es un formulario: valida, guarda y dice qué ha fallado.',
		notes: '«En la página» se enseña después de enviarla vacía, para que se vean los errores.',
		rules: [
			"`form` es lo que devuelve `useForm`. Cada campo toma el suyo con `form.field('nombre')`: su valor, su nombre y su error.",
			'Ya trae el botón de enviar, que es la acción principal: `submitLabel` dice lo que hace, con un verbo («Crear», «Guardar los cambios»). Para otros botones, el snippet `footer`.',
			'El error de un campo va en el campo. Mientras guarda, los campos se bloquean y el botón carga.',
			'Marca lo obligatorio con `required`: solo lo dice. Quien lo comprueba es el esquema, también en el servidor.',
			'En un UIModal o un UIDrawer no pongas una UIForm dentro: pásales `form` a ellos.',
			'`danger` si lo que envía no se puede deshacer. En un formulario largo, UIFormErrors reúne lo que hay que corregir.',
		],
		example: `<UIForm
	title="Nuevo proyecto"
	submitLabel="Crear"
	bind:form="form"
>
	<UIInput label="Nombre" required bind:field="form.field('name')" />
	<UISelect
		label="Plan"
		placeholder="Elige un plan"
		required
		bind:field="form.field('plan')"
		bind:options="plans"
	/>
</UIForm>`,
	},
	UITextarea: {
		page: 'textarea',
		sections: ['estados', 'tamanos', 'con-un-limite'],
		summary: 'Un texto de varias líneas, que crece mientras se escribe.',
		rules: [
			'Comparte la etiqueta, la ayuda y el error con UIInput, y sus mismas reglas. Para una sola línea, UIInput.',
			'`rows` son las líneas que tiene vacío (tres de serie) y `maxRows`, hasta dónde crece antes de desplazarse por dentro. Iguales, no crece.',
			'`counter` dice cuánto llevas y deja pasarse, para que lo que se pega no se corte: el límite lo comprueba el esquema del formulario.',
			'`hideLabel` solo si lo que hay al lado ya dice qué es, como el botón «Comentar». Un lector de pantalla la sigue leyendo.',
			'Para escribir y enviar mensajes en un chat hay otra pieza: UIComposer.',
		],
		example: `<UITextarea
	label="Resumen"
	description="Se ve en la portada del proyecto."
	bind:counter="120"
	bind:field="form.field('summary')"
/>`,
	},
	UICheckbox: {
		page: 'checkbox',
		sections: ['casilla', 'interruptor', 'varias-a-la-vez', 'en-una-tabla', 'en-cada-fondo'],
		summary: 'Una casilla, o un interruptor para lo que se aplica al momento.',
		rules: [
			'La casilla es para lo que se envía después, con un botón. Con `type="switch"`, para lo que se aplica al momento, sin guardar.',
			'La etiqueta dice lo que pasa al marcarla, en positivo: «Avisar al equipo», no «No avisar».',
			'Varias opciones de un mismo campo, UICheckboxGroup; una sola entre varias, UIRadioGroup.',
			'`indeterminate` es para la que representa a otras que no coinciden. Es solo su aspecto.',
			'En una tabla, `hideLabel` con el nombre de la fila: «Elegir Tienda».',
		],
		example: `<UICheckbox
	label="Avisar al equipo"
	bind:field="form.field('notify')"
/>

<UICheckbox label="Recibir novedades" type="switch" model="news" />`,
	},
	UICombobox: {
		page: 'combobox',
		sections: ['estados', 'que-se-puede-quitar', 'con-iconos', { id: 'varias-opciones', press: '[aria-haspopup=dialog]' }],
		isWide: true,
		hasLists: true,
		summary: 'Una opción, o varias, entre muchas, con un buscador en su lista.',
		notes: 'La lista de «Países con oficina» se enseña abierta. Las demás se abren al pulsar su caja.',
		rules: [
			'Para cuando hay demasiadas opciones para leerlas todas. Con pocas, UISelect: el buscador estorba.',
			'Busca sin tildes ni mayúsculas: «mexico» encuentra México.',
			'Si las opciones están en el servidor, `search`: espera a la última letra y cancela lo que ya no sirve. `minLength` pide un mínimo de letras, y `options` es lo que se ve antes de escribir.',
			'Con `multiple`, lo elegido sale arriba al abrir y la caja dice cuántas son.',
			'`clearable` solo si no es obligatorio.',
			'Para filtrar lo que ya se ve en la página, UISearchInput.',
		],
		example: `<UICombobox
	label="País"
	placeholder="Elige un país"
	required
	bind:field="form.field('country')"
	bind:options="countries"
/>

<UICombobox
	label="Cliente"
	placeholder="Busca un cliente"
	model="client"
	bind:search="findClients"
/>`,
	},
	UISearchInput: {
		page: 'search-input',
		sections: ['estados', 'con-una-lista', 'junto-a-otros-controles'],
		summary: 'Una búsqueda, que se vacía con un clic o con Escape.',
		rules: [
			'La lupa ya dice qué es, así que suele llevar `hideLabel`. La etiqueta dice qué se busca: «Buscar facturas», no «Buscar».',
			'No filtra por sí misma: su valor sale por `model`, y lo usa quien tiene la lista.',
			'Mientras busca, `loading`: el anillo ocupa el sitio de la lupa y nada se mueve.',
			'Sin resultados, un UIEmpty que repite lo que se buscó: «Nadie coincide con «zzz».».',
			'Para elegir una opción de un campo, UICombobox. Para ir a una página o hacer algo con Ctrl K, UICommandPalette.',
		],
		example: `<UISearchInput
	hideLabel
	label="Buscar facturas"
	placeholder="Buscar facturas…"
	model="search"
	bind:loading="isSearching.value"
/>`,
	},
	UIAutocomplete: {
		page: 'autocomplete',
		sections: ['estados', { id: 'con-algo-mas', press: '[role=combobox]' }, 'desde-el-servidor'],
		hasLists: true,
		notes: 'La lista de «Producto» se enseña abierta. Las demás se abren al escribir o al pulsar su campo.',
		summary: 'Un texto libre con sugerencias debajo: vale lo que se escribe, esté o no en la lista.',
		rules: [
			'Si solo vale una opción de la lista, UICombobox. Aquí las sugerencias ahorran escribir, y nada obliga a usarlas.',
			'El valor es el texto. Al elegir se escribe su nombre, y `select` trae la opción entera, para guardar su id aparte.',
			'Con las opciones en el servidor, `search`, la misma función que en UICombobox. `minLength` pide un mínimo de letras, y `options` es lo que se ve antes de escribir.',
			'Sin coincidencias la lista se cierra, y no es un error. Si `search` falla, se sigue escribiendo.',
			'Intro elige solo la sugerencia marcada con las flechas; sin ninguna, envía el formulario. Escape cierra la lista sin borrar nada.',
		],
		example: `<UIAutocomplete
	label="Oficio"
	bind:field="form.field('job')"
	bind:options="jobs"
/>

<UIAutocomplete
	label="Cliente"
	model="client"
	bind:search="findClients"
	on:select="(option) => (clientId = option.value)"
/>`,
	},
	UIDateInput: {
		page: 'date-input',
		sections: ['estados', 'que-se-puede-quitar', { id: 'un-dia-un-rango-o-un-dia-con-su-hora', press: '.ui-field:nth-child(3) [popovertarget]' }, { id: 'con-dos-meses', press: '[popovertarget]' }, { id: 'con-atajos', press: '[popovertarget]' }],
		isWide: true,
		hasLists: true,
		summary: 'Un día, un rango o un día con su hora, que se escribe o se elige en el calendario.',
		notes: 'Los calendarios de «Reunión», «Ida y vuelta» y «Periodo» se enseñan abiertos, y tapan lo que tienen debajo como en una página. El día de hoy es el de la captura.',
		rules: [
			'`mode` dice qué se pide: `date`, `range`, `datetime` o `month`. No juntes dos campos para un rango.',
			'Su valor es un texto: `2026-12-27`, `2026-12-01/2026-12-27` o `2026-12-27T09:30`.',
			'Lo que no se entiende se queda como se escribió: compruébalo en el esquema con `isDateValue`.',
			'Para un rango, `months={2}` es más cómodo; en un teléfono sale uno solo. Lo que más se elige, en `shortcuts`, como los de `useDateShortcuts`.',
			'Los límites van en `min` y `max`, y los días sueltos que no se pueden elegir, en `isUnavailable`. Di el porqué en la ayuda: «De lunes a viernes.».',
			'Solo una hora, UITimeInput. Un calendario siempre a la vista, UICalendar.',
		],
		example: `<UIDateInput
	label="Ida y vuelta"
	mode="range"
	required
	bind:field="form.field('dates')"
	bind:months="2"
/>`,
	},
	UIMenu: {
		page: 'menu',
		sections: ['muchas-opciones', { id: 'acciones', press: '[popovertarget=actions]' }, { id: 'submenus', press: '[popovertarget=issue]', keys: ['ArrowDown', 'ArrowRight'] }],
		summary: 'Las acciones de un botón, con el teclado de un menú.',
		notes: '«Acciones» y «Submenús» se enseñan abiertos. Todos se abren y se cierran con su botón.',
		rules: [
			'El botón que lo abre lleva `popovertarget` con su `id` y `aria-haspopup="menu"`. Si solo tiene un icono, también `label`.',
			'Dentro van UIMenuItem y UISubmenu, y `<hr data-border="top">` entre grupos. Un solo nivel de submenús.',
			'Es para hacer algo. Para elegir un valor, UISelect; para cualquier otro contenido, UIPopover.',
			'Lo que abre otra cosa antes de actuar acaba en puntos suspensivos: «Renombrar…».',
			'Lo que no se puede deshacer lleva `danger` y va el último, tras una línea.',
			'La acción principal de la página no se esconde en un menú.',
		],
		example: `<UIButton label="Más acciones" aria-haspopup="menu" popovertarget="more" variant="ghost">
	<UIIcon name="lucide:ellipsis" />
</UIButton>

<UIMenu id="more" align="end" label="Más acciones">
	<UIMenuItem on:click="rename">
		<UIIcon name="lucide:pencil" />
		Renombrar…
	</UIMenuItem>
	<hr data-border="top" />
	<UIMenuItem danger on:click="remove">
		<UIIcon name="lucide:trash-2" />
		Eliminar…
	</UIMenuItem>
</UIMenu>`,
	},
	UIDrawer: {
		page: 'drawer',
		sections: ['tamanos', { id: 'a-la-izquierda-del-color-de-la-pagina', press: '[commandfor=menu]' }, { id: 'a-la-derecha', press: '.lab-row button' }],
		isWide: true,
		summary: 'Un panel a un lado de la pantalla, sobre un `<dialog>` nativo.',
		notes: '«A la izquierda, del color de la página» y «A la derecha» se enseñan abiertos dentro de un marco. En una página, un panel ocupa todo el alto de la pantalla y oscurece lo que hay detrás: así se abren todos al pulsar su botón.',
		rules: [
			'Para el detalle de algo o unos filtros, sin perder de vista la página. Una pregunta o algo corto, UIModal.',
			'Se abre con un botón `command="show-modal"` y `commandfor`, sin código, o con `model`.',
			'A la derecha, que es lo normal, el detalle; a la izquierda (`side="left"`, `variant="page"`), un menú.',
			'`size="sm"` para una lista de enlaces y `lg` para una tabla o dos columnas. En un teléfono siempre deja ver un poco de página, salvo con `full`.',
			'Con `form` tiene los botones del formulario, se cierra al guardar y avisa antes de perder lo escrito.',
			'Si necesita datos, `load`: se abre cuando ya los tiene. `divide` separa el título y el pie de lo que se desplaza.',
		],
		example: `<UIButton command="show-modal" commandfor="filters">Editar los filtros</UIButton>

<UIDrawer
	id="filters"
	title="Filtros"
	description="Se aplican al guardar."
	divide
	submitLabel="Guardar"
	bind:form="form"
>
	<UIDateInput label="Creado" mode="range" bind:field="form.field('created')" />
</UIDrawer>`,
	},
	UIStat: {
		page: 'stat',
		sections: ['en-un-panel', 'con-su-evolucion', 'con-menos-y-sin-datos', 'que-llevan-a-su-detalle', 'varias-en-una-tarjeta', 'con-su-estado'],
		summary: 'Una cifra que importa, y cuánto ha cambiado.',
		rules: [
			'Dale el valor y el de antes (`previous`): el cambio lo calcula ella. `description` dice con qué se compara.',
			'La flecha dice si sube o baja, y el color, si es bueno. Con `better="lower"`, bajar es lo bueno: devoluciones, errores, esperas.',
			'La unidad y la moneda, con `format`. La cifra nunca se corta: si no cabe, baja de línea.',
			'`status` da color a la cifra cuando ella sola ya dice cómo está algo, como una deuda. El motivo va también en `description`: un color no se oye.',
			'Al cargar mide lo mismo. Si ya había una cifra, se queda hasta que llega la nueva.',
			'Con `href` se pulsa la tarjeta entera, y lleva a su detalle.',
			'Varios datos de una misma cosa van en UIDescriptionList.',
		],
		example: `<UIStat
	label="Ventas"
	description="frente al mes pasado"
	href="/ventas"
	bind:format="(value) => \`\${value} €\`"
	bind:previous="121000"
	bind:trend="[96000, 104000, 121000, 128400]"
	bind:value="128400"
/>`,
	},
	UIPagination: {
		page: 'pagination',
		sections: ['basica', 'segun-cuantas-haya', 'links', 'en-una-tabla', 'en-cada-fondo'],
		summary: 'Qué parte se ve de una lista larga, y cómo ir al resto.',
		rules: [
			'`total` es el de toda la lista, no el de páginas. No corta la lista: eso lo hace quien la tiene.',
			'Una UITable ya la trae con `pageSize`: no pongas otra.',
			'En una lista pública, como un blog, `pageHref`: cada página tiene su dirección y funciona sin JavaScript.',
			'Con varias en una página, `label` dice de qué es cada una.',
			'Al buscar o filtrar se vuelve a la primera página.',
			'Se mide a sí misma: donde no caben los números, quedan las flechas.',
		],
		example: `<UIPagination
	label="Páginas de facturas"
	model="page"
	bind:pageSize="25"
	bind:total="97"
/>`,
	},
	UISurface: {
		page: 'surface',
		sections: ['cambia-el-tema', 'los-dos-tonos'],
		summary: 'Una parte de la página, o la página entera, con el color de lo que enseña: un producto, una colección, una campaña.',
		rules: [
			'Dale un solo `color`. Su tono claro, su tono oscuro y los colores que se leen encima salen de él: no los elijas a mano.',
			'Si ya es bastante claro o bastante oscuro, en ese tema es ese mismo color.',
			'Lo de dentro no pide nada: cards, campos, botones y avisos toman sus tonos.',
			'Su espacio y su forma se los da quien la usa, con `class`.',
			'Es para lo que tiene un color propio. Para separar partes de una página normal, UICard o UISection.',
			'Una gráfica va fuera: los colores de sus series se eligen para el fondo de la página.',
		],
		example: `<UISurface as="article" bind:color="product.color">
	<h1>{product.name}</h1>
	<UICard title="Envío">…</UICard>
</UISurface>`,
	},
	UIImage: {
		page: 'image',
		sections: ['con-su-proporcion', 'llena-su-sitio-o-se-ve-entera', 'si-falta-o-falla', 'otra-cosa-en-su-lugar', 'en-miniatura'],
		summary: 'Una foto, una captura o un dibujo, con su sitio reservado antes de que llegue.',
		notes: 'El gris con un icono es lo que se ve sin foto, y con el icono tachado, si no se pudo cargar.',
		rules: [
			'Pon `ratio` en todas las de una rejilla: así miden lo mismo, sea como sea cada foto. Sin él, da `width` y `height`.',
			'`fit="contain"` para lo que no se puede cortar: un comprobante, un logo, una captura.',
			'`alt` dice lo que se ve. Vacío si el texto de al lado ya lo dice, como el nombre de un producto.',
			'Carga en diferido. La que se ve al abrir la página, como una portada, lleva `loading="eager"` y `fetchpriority="high"`.',
			'Una persona es un UIAvatar, y un país, un UIFlag. En un UIItem va en `media`, sin medidas.',
		],
		example: `<UIImage
	alt="Silla de roble"
	ratio="4 / 3"
	bind:src="product.photo"
/>`,
	},
	UIFlowCanvas: {
		page: 'flow-canvas',
		sections: ['un-proceso', 'un-plano', 'en-una-tarjeta-y-sin-snippets', 'vacio'],
		isWide: true,
		summary: 'Un lienzo con tarjetas que se mueven y líneas que las unen: un proceso, un mapa, el plano de un local.',
		rules: [
			'Solo para lo que se entiende por su posición o por sus uniones. Una lista que se ordena es UIItemList; unos pasos en fila, UISteps.',
			'No tiene superficie: va en una UICard con `flush` o sobre la página.',
			'Sin `movable` solo se mira y se pulsa. Si mover algo sin querer molesta, como una mesa, ponlo detrás de un interruptor.',
			'Las tarjetas son pequeñas: un título y una línea. Lo demás se ve al lado, o en un UIDrawer, al elegir una.',
			'`bare` quita la superficie de las tarjetas, para dibujarlas enteras: una mesa redonda. Lo que va detrás, como las paredes, en el snippet `background`, y `area` lo encuadra.',
			'Empieza con todo a la vista. `minScale` dice hasta dónde encoge para conseguirlo: 0.7 para que se lea en un teléfono, donde se corta y se desliza.',
			'Sus botones van abajo a la derecha: no pongas nada encima. Lo que añade o quita tarjetas va fuera.',
		],
		example: `<UIFlowCanvas
	connectable
	label="Del pedido a la entrega"
	movable
	model:selected="step"
	bind:cards="steps.value"
	bind:links="links.value"
	bind:snap="24"
	on:connect="connect"
	on:move="place"
>
	<snippet name="card" params="card">
		<p>{card.label}</p>
		<p>{card.detail}</p>
	</snippet>
</UIFlowCanvas>`,
	},
	UISkeleton: {
		page: 'skeleton',
		sections: ['un-texto', 'varias-lineas', 'lo-que-no-es-texto', 'sobre-cada-superficie', { id: 'nada-se-mueve-al-llegar', press: '.lab-row button', isBrief: true }],
		summary: 'El sitio de lo que está por llegar, para que nada se mueva.',
		notes: '«Nada se mueve al llegar» se enseña mientras carga.',
		rules: [
			'Va dentro del elemento que tendrá el texto (`<p>`, `<h3>`), así mide lo mismo que su línea.',
			'Solo en lo que falta. Los títulos, las etiquetas y los botones que ya se saben salen desde el principio.',
			'Lo que no es texto lleva `width` y `height`: `var(--size-control)` mide lo mismo que un botón. Con `rounded`, un círculo o una píldora.',
			'Un lector de pantalla se lo salta: di una sola vez que está cargando, en un `role="status"`.',
			'UITable y UIStat ya lo traen con `loading`. En una acción, `loading` del UIButton.',
		],
		example: `<p>
	<UISkeleton if="loading.value" bind:lines="2" />
	<template else>{project.description}</template>
</p>`,
	},
	UIWeekCalendar: {
		page: 'week-calendar',
		sections: ['una-agenda', 'entre-dos-anos', 'con-limites', 'en-el-telefono'],
		summary: 'Una semana, para elegir uno de sus días y ver lo que tiene: la agenda de un negocio.',
		notes: 'El número bajo un día es cuánto tiene. El relleno es el elegido; el borde fino, hoy; y lo tachado queda fuera de los límites.',
		rules: [
			'Es para ver lo de cada día. Para elegir una fecha en un formulario, UIDateInput; para un mes a la vista, UICalendar.',
			'Su valor es el día elegido, `2027-01-05`, con `model`, y la semana a la vista es la suya. Sin él es hoy.',
			'Cuántas cosas tiene cada día va en `counts`, y qué son, en `countText`: «3 citas» para un lector de pantalla.',
			'Lo del día va en el snippet `day`, que recibe la fecha, normalmente en un UIItemList. Sin nada, su vacío lo pones tú.',
			'Los límites van en `min` y `max`. Si el negocio está en otra zona horaria, pasa `today`.',
			'Dale al menos 19.25rem de ancho: así cada día mide 44 px.',
		],
		example: `<UIWeekCalendar
	label="Citas de la semana"
	model="day"
	bind:counts="counts"
	bind:countText="(count) => (count === 1 ? '1 cita' : count + ' citas')"
>
	<snippet name="day" params="date">
		<UIItemList rowKey="id" label="Citas del día" emptyText="Sin citas este día" bind:rows="appointments[date] ?? []">
			<snippet name="row" params="appointment">
				<UIItem bind:title="appointment.client" bind:description="appointment.service" />
			</snippet>
		</UIItemList>
	</snippet>
</UIWeekCalendar>`,
	},
}
