import type { UINavGroup, UINavItem } from '@meekojs/ui/runtime'
interface LabGroup extends UINavGroup {
	items: readonly LabPage[]
	title: string
}

interface LabPage extends UINavItem {
	description: string
}

/** A page for each component, in the order of the menu. */
export const labGroups: readonly LabGroup[] = [
	{
		items: [
			{ description: 'Secciones que se abren y se cierran.', label: 'UIAccordion', to: '/accordion' },
			{ description: 'Un aviso que se queda en la página.', label: 'UIAlert', to: '/alert' },
			{ description: 'Lo que envuelve la aplicación: avisos, modales, textos de los iconos y el salto al contenido.', label: 'UIApp', to: '/app' },
			{ description: 'La foto o las iniciales de una persona.', label: 'UIAvatar', to: '/avatar' },
			{ description: 'El color de cada web: el botón principal, lo elegido, el avance y los enlaces de un texto.', label: 'Color de marca', to: '/brand' },
			{ description: 'Cómo está algo, o cuántos hay.', label: 'UIBadge', to: '/badge' },
			{ description: 'Las acciones: variantes, carga y solo icono.', label: 'UIButton', to: '/button' },
			{ description: 'La base de todo lo que tiene una superficie.', label: 'UICard', to: '/card' },
			{ description: 'Cómo cambia algo o cuánto pesa cada parte, con sus cifras.', label: 'UIChart', to: '/chart' },
			{ description: 'Un código, para leerlo y copiarlo.', label: 'UICodeBlock', to: '/code-block' },
			{ description: 'Copia un texto, y lo dice en su icono.', label: 'UICopyButton', to: '/copy-button' },
			{ description: 'Los datos de una sola cosa: su nombre y su valor.', label: 'UIDescriptionList', to: '/description-list' },
			{ description: 'Qué ha cambiado entre dos textos.', label: 'UIDiff', to: '/diff' },
			{ description: 'Lo que se ve cuando no hay nada, y qué hacer.', label: 'UIEmpty', to: '/empty' },
			{ description: 'La bandera de un país.', label: 'UIFlag', to: '/flag' },
			{ description: 'Una foto que ya tiene su sitio antes de llegar, y lo conserva si falla.', label: 'UIImage', to: '/image' },
			{ description: 'Alguien o algo en una fila, solo o en una lista que se puede ordenar.', label: 'UIItem', to: '/item' },
			{ description: 'En qué idioma se ve la página.', label: 'UILocaleSwitcher', to: '/locale-switcher' },
			{ description: 'El contenido de una página: su ancho, sus márgenes y el espacio entre sus partes.', label: 'UIPage', to: '/page' },
			{ description: 'El título de una página o de una sección, con lo que se puede hacer en ella.', label: 'UIPageHeader', to: '/page-header' },
			{ description: 'Cuánto lleva algo que tarda, si se sabe cuánto falta.', label: 'UIProgress', to: '/progress' },
			{ description: 'Un texto largo: un artículo, unas condiciones, la respuesta de un asistente.', label: 'UIProse', to: '/prose' },
			{ description: 'Una parte de la página, con su título y su propia dirección.', label: 'UISection', to: '/section' },
			{ description: 'El hueco de lo que está por llegar, para que nada se mueva.', label: 'UISkeleton', to: '/skeleton' },
			{ description: 'Cómo va algo, en el alto de una línea de texto.', label: 'UISparkline', to: '/sparkline' },
			{ description: 'El anillo de carga, solo o en una tarjeta redonda.', label: 'UISpinner', to: '/spinner' },
			{ description: 'Dos paneles, con lo que ocupa cada uno a tu gusto.', label: 'UISplitView', to: '/split-view' },
			{ description: 'Una cifra que importa, y cuánto ha cambiado.', label: 'UIStat', to: '/stat' },
			{ description: 'Los pasos de algo que va en orden, y por cuál va.', label: 'UISteps', to: '/steps' },
			{ description: 'Una parte de la página con su color de fondo, que cambia con el tema.', label: 'UISurface', to: '/surface' },
			{ description: 'Filas y columnas que se ordenan, también a mano, se eligen, van por páginas, cargan y avisan cuando no hay nada.', label: 'UITable', to: '/table' },
			{ description: 'Las partes de una página, y por cuál vas.', label: 'UITableOfContents', to: '/table-of-contents' },
			{ description: 'Cambia entre claro y oscuro.', label: 'UITheme', to: '/theme' },
			{ description: 'Una semana, para elegir uno de sus días y ver lo que tiene: una agenda.', label: 'UIWeekCalendar', to: '/week-calendar' },
		],
		title: 'Base',
	},
	{
		items: [
			{ description: 'Un texto libre con sugerencias, propias o del servidor.', label: 'UIAutocomplete', to: '/autocomplete' },
			{ description: 'El campo que le toca a cada dato de un formulario, sin elegirlo.', label: 'UIAutoField', to: '/auto-field' },
			{ description: 'Un mes, para elegir un día o un rango.', label: 'UICalendar', to: '/calendar' },
			{ description: 'Una casilla, o un interruptor para lo que se aplica al momento.', label: 'UICheckbox', to: '/checkbox' },
			{ description: 'Varias opciones entre pocas, con todas a la vista.', label: 'UICheckboxGroup', to: '/checkbox-group' },
			{ description: 'Una opción o varias entre muchas, con un buscador sobre la lista.', label: 'UICombobox', to: '/combobox' },
			{ description: 'Un país con su bandera, de una lista con buscador.', label: 'UICountrySelect', to: '/country-select' },
			{ description: 'Una fecha, un rango o una fecha con hora, escrita, del calendario o por su nombre.', label: 'UIDateInput', to: '/date-input' },
			{ description: 'La etiqueta, la ayuda y el error de cualquier control.', label: 'UIField', to: '/field' },
			{ description: 'Archivos que se eligen o se arrastran, con su avance y su orden.', label: 'UIFileInput', to: '/file-input' },
			{ description: 'Una tarjeta que valida, también en un modal que espera sus datos.', label: 'UIForm', to: '/form' },
			{ description: 'Todo lo que hay que corregir en un formulario largo, y cómo ir a ello.', label: 'UIFormErrors', to: '/form-errors' },
			{ description: 'Un campo de texto con su etiqueta, su ayuda y su error.', label: 'UIInput', to: '/input' },
			{ description: 'Un código que te han enviado, en casillas. Se pega, y el móvil lo rellena solo.', label: 'UIInputOTP', to: '/input-otp' },
			{ description: 'Un número con su unidad, sus límites y sus botones.', label: 'UINumberInput', to: '/number-input' },
			{ description: 'Un teléfono, con el prefijo de su país.', label: 'UIPhoneInput', to: '/phone-input' },
			{ description: 'Una opción entre pocas, con todas a la vista.', label: 'UIRadioGroup', to: '/radio-group' },
			{ description: 'Una búsqueda que se vacía con un clic o con Escape.', label: 'UISearchInput', to: '/search-input' },
			{ description: 'Una opción entre pocas y cortas, en una sola caja: un periodo, una vista, una moneda.', label: 'UISegmentedControl', to: '/segmented-control' },
			{ description: 'Una opción o varias de una lista, con el mismo popover y teclado que el menú.', label: 'UISelect', to: '/select' },
			{ description: 'Un número o un rango que se elige a ojo, arrastrando.', label: 'UISlider', to: '/slider' },
			{ description: 'Un texto de varias líneas, que crece al escribir.', label: 'UITextarea', to: '/textarea' },
			{ description: 'Una hora, escrita o de una lista.', label: 'UITimeInput', to: '/time-input' },
		],
		title: 'Formularios',
	},
	{
		items: [
			{ description: 'Un buscador de páginas y acciones, con Ctrl K.', label: 'UICommandPalette', to: '/command-palette' },
			{ description: 'Un panel en un lado de la pantalla.', label: 'UIDrawer', to: '/drawer' },
			{ description: 'Pregunta antes de salir de una página con algo sin guardar.', label: 'UILeaveGuard', to: '/leave-guard' },
			{ description: 'Las acciones de un botón, con el teclado de un menú.', label: 'UIMenu', to: '/menu' },
			{ description: 'Una tarjeta sobre un diálogo nativo.', label: 'UIModal', to: '/modal' },
			{ description: 'La campana con cuántas quedan sin leer, y los avisos de la aplicación.', label: 'UINotifications', to: '/notifications' },
			{ description: 'Una tarjeta junto al botón que la abre.', label: 'UIPopover', to: '/popover' },
			{ description: 'El nombre de un botón de icono, al pasar o llegar con Tab.', label: 'UITooltip', to: '/tooltip' },
		],
		title: 'Sobre la página',
	},
	{
		items: [
			{ description: 'Donde se escribe: crece, lleva archivos y se envía con Intro.', label: 'UIComposer', to: '/composer' },
			{ description: 'Lo que dice alguien, y si ya llegó.', label: 'UIMessage', to: '/message' },
			{ description: 'Una conversación, que sigue a lo último sin quitarte de donde lees.', label: 'UIMessageList', to: '/message-list' },
			{ description: 'El mensaje al que responde otro, en una línea.', label: 'UIMessageQuote', to: '/message-quote' },
		],
		title: 'Conversación',
	},
	{
		items: [
			{ description: 'Dónde está esta página, y cómo volver arriba.', label: 'UIBreadcrumb', to: '/breadcrumb' },
			{ description: 'Lo que cierra un sitio: adónde ir y lo que pide la ley.', label: 'UIFooter', to: '/footer' },
			{ description: 'La barra de arriba: el nombre, los enlaces y las acciones.', label: 'UINavbar', to: '/navbar' },
			{ description: 'Pestañas que son páginas, cada una con su dirección.', label: 'UINavTabs', to: '/nav-tabs' },
			{ description: 'Dónde estás de una lista larga, y cómo ir al resto.', label: 'UIPagination', to: '/pagination' },
			{ description: 'El menú de la izquierda, y del cajón en el móvil.', label: 'UISidebar', to: '/sidebar' },
			{ description: 'Partes de lo mismo, de las que se ve una.', label: 'UITabs', to: '/tabs' },
		],
		title: 'Navegación',
	},
	{
		items: [
			{ description: 'Pregunta antes de algo que no se puede deshacer.', label: 'useConfirm', to: '/use-confirm' },
			{ description: 'Para que un control tuyo valga igual en un formulario y suelto.', label: 'useFieldValue', to: '/use-field-value' },
			{ description: 'Qué hace cada tecla en un elemento, en una lista.', label: 'useKeydown', to: '/use-keydown' },
			{ description: 'La zona horaria de quien mira la página.', label: 'useLocalZone', to: '/use-local-zone' },
			{ description: 'Abre un modal desde el código y espera su respuesta.', label: 'useModal', to: '/use-modal' },
			{ description: 'Ordenar a mano las filas de una lista tuya: arrastrando, con un menú o con las flechas.', label: 'useReorder', to: '/use-reorder' },
			{ description: 'El foco sigue en la lista cuando se quita la fila en la que estaba.', label: 'useRowFocus', to: '/use-row-focus' },
			{ description: 'Los filtros y la página de una lista, en la dirección.', label: 'useSearchFilters', to: '/use-search-filters' },
			{ description: 'Un aviso breve de lo que acaba de pasar.', label: 'useToast', to: '/use-toast' },
			{ description: 'Lo que dicen las piezas por su cuenta, en el idioma de la página.', label: 'useUIMessages', to: '/use-ui-messages' },
		],
		title: 'Composables',
	},
	{
		items: [
			{ description: 'Las pantallas para entrar, hechas con lo que hay aquí, para copiar y pegar.', label: 'Acceso', to: '/access' },
			{ description: 'Una aplicación: el menú a un lado, la barra arriba y sus páginas, para copiar y pegar.', label: 'Panel', to: '/dashboard' },
			{ description: 'Un sitio para todo el mundo: la barra con sus enlaces, la página y el pie, para copiar y pegar.', label: 'Web', to: '/site' },
			{ description: 'Las conversaciones con los clientes: la lista a un lado, los mensajes al otro y sus pedidos a mano, para copiar y pegar.', label: 'WhatsApp', to: '/whatsapp' },
		],
		title: 'Pantallas',
	},
]
