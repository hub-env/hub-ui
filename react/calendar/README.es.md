# react-hub-ui-calendar

**Español** | [English](./README.md)

[![npm version](https://img.shields.io/npm/v/react-hub-ui-calendar.svg)](https://www.npmjs.com/package/react-hub-ui-calendar)
[![license](https://img.shields.io/npm/l/react-hub-ui-calendar.svg)](LICENSE)

Un componente de calendario para React con vistas de mes, semana, día y año, reprogramación nativa arrastrando y soltando, renderizado a medida e internacionalización.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/en/calendar/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/calendar/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y cómo contribuir): https://github.com/hub-env/hub-ui

## 🧩 Familia de librerías `react-hub-ui`

Esta biblioteca forma parte del ecosistema **react-hub-ui**:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons)
- [**react-hub-ui-calendar**](https://www.npmjs.com/package/react-hub-ui-calendar) ← Estás aquí
- [**react-hub-ui-forms**](https://www.npmjs.com/package/react-hub-ui-forms)
- [**react-hub-ui-history**](https://www.npmjs.com/package/react-hub-ui-history)
- [**react-hub-ui-icons**](https://www.npmjs.com/package/react-hub-ui-icons)
- [**react-hub-ui-loading**](https://www.npmjs.com/package/react-hub-ui-loading)
- [**react-hub-ui-metrics**](https://www.npmjs.com/package/react-hub-ui-metrics)
- [**react-hub-ui-milestones**](https://www.npmjs.com/package/react-hub-ui-milestones)
- [**react-hub-ui-modal**](https://www.npmjs.com/package/react-hub-ui-modal)
- [**react-hub-ui-nav**](https://www.npmjs.com/package/react-hub-ui-nav)
- [**react-hub-ui-paginable**](https://www.npmjs.com/package/react-hub-ui-paginable)
- [**react-hub-ui-panels**](https://www.npmjs.com/package/react-hub-ui-panels)
- [**react-hub-ui-portal**](https://www.npmjs.com/package/react-hub-ui-portal)
- [**react-hub-ui-signature**](https://www.npmjs.com/package/react-hub-ui-signature)
- [**react-hub-ui-skeleton**](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [**react-hub-ui-sortable**](https://www.npmjs.com/package/react-hub-ui-sortable)
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## 📑 Tabla de Contenidos

- [Características](#-características)
- [Instalación](#-instalación)
- [Inicio Rápido](#-inicio-rápido)
- [Ejemplos](#-ejemplos)
- [Referencia de la API](#-referencia-de-la-api)
- [Accesibilidad](#-accesibilidad)
- [Estilos](#-estilos)
- [Soporte y Licencia](#-soporte-y-licencia)

## ✨ Características

- **Múltiples Tipos de Vista**: Vistas de Mes, Semana, Día y Año
- **Mini-mes compacto**: `compact` dibuja un mes entero en unos 250px — sin barra de herramientas, con las iniciales de los días según el idioma y un punto en cada día con eventos
- **Números de Semana**: columna opcional al inicio de la vista de mes (`config.showWeekNumbers`), numerada desde el primer día de semana configurado
- **Eventos de Todo el Día**: los eventos con `allDay` tienen una franja propia y rotulada encima de la rejilla de horas en las vistas de semana y día; en la vista de mes el contraste se invierte — los eventos con hora la muestran detrás de un punto de color y los de todo el día conservan la barra rellena
- **Eventos con Hora sobre la Rejilla**: en las vistas de semana y día un evento con hora ocupa la banda que le marca su propio reloj — el borde superior sigue a `start` y la altura a la duración — y los que se solapan se reparten el ancho de la columna en bandas iguales una al lado de otra
- **Arrastrar y Soltar Nativo**: Reprograma eventos arrastrándolos a diferentes días
- **Renderizado a medida**: `renderEvent`, `renderDayCell` y `renderEmptyState`
- **Internacionalización**: Inglés y Español integrados, extensible para cualquier idioma
- **Variables CSS**: Personalización completa de estilos a través de propiedades personalizadas CSS
- **TypeScript**: Definiciones de tipos completas con CalendarViewType enum
- **Accesible**: Cuadrícula de mes WAI-ARIA con navegación completa por teclado y controles etiquetados
- **Ligero**: Sin dependencias externas (arrastrar y soltar nativo de HTML5)

## 📦 Instalación

```bash
npm install react-hub-ui-calendar react-hub-ui-utils
```

```tsx
import 'react-hub-ui-calendar/styles.css';
```

También hacen falta `react` y `react-dom` 18 o posteriores. `ng-hub-ui-ds` es una dependencia **opcional** (`>=22.14.1`): instálala para que el calendario use la paleta `--hub-sys-*` y el modo oscuro; sin ella cada token cae a su valor interno y el calendario se ve igual.

## 🚀 Inicio Rápido

```tsx
import { useState } from 'react';
import { HubCalendar, CalendarViewType, type CalendarEvent } from 'react-hub-ui-calendar';
import 'react-hub-ui-calendar/styles.css';

const events: CalendarEvent[] = [
	{ id: '1', title: 'Team Meeting', start: new Date(), end: new Date(Date.now() + 2 * 60 * 60 * 1000) }
];

export function CalendarDemo() {
	const [view, setView] = useState(CalendarViewType.MONTH);

	return (
		<HubCalendar
			events={events}
			view={view}
			onViewChange={setView}
			onEventClick={(event) => console.log('Event clicked:', event)}
			onDayClick={(day) => console.log('Day clicked:', day)}
		/>
	);
}
```

## 📚 Ejemplos

### Calendario Básico

```tsx
import { HubCalendar, type CalendarEvent } from 'react-hub-ui-calendar';

const events: CalendarEvent[] = [
	{ id: '1', title: 'Meeting', start: new Date() },
	{ id: '2', title: 'Lunch', start: new Date(), allDay: true }
];

export const BasicCalendar = () => <HubCalendar events={events} />;
```

### Tipos de Vista

`view` con `onViewChange` guarda la vista en tu estado; `defaultView` solo fija la primera.

```tsx
const [view, setView] = useState(CalendarViewType.MONTH);

return (
	<>
		<HubCalendar events={events} view={view} onViewChange={setView} />
		<button onClick={() => setView(CalendarViewType.WEEK)}>Week</button>
		<button onClick={() => setView(CalendarViewType.YEAR)}>Year</button>
	</>
);
```

### Plantillas Personalizadas

```tsx
<HubCalendar
	events={events}
	renderEvent={({ event }) => (
		<div className={event.data?.important ? 'custom-event important' : 'custom-event'}>{event.title}</div>
	)}
	renderDayCell={({ day }) => (
		<div className="custom-day">
			<span className="day-number">{day.date.getDate()}</span>
			{day.events.length > 0 && <span className="badge">{day.events.length}</span>}
		</div>
	)}
/>
```

### Arrastrar y Soltar

```tsx
const [events, setEvents] = useState<CalendarEvent[]>([{ id: '1', title: 'Movable Event', start: new Date() }]);

return (
	<HubCalendar
		events={events}
		config={{ dragAndDropEnabled: true }}
		onEventDrop={({ event, newDate }) =>
			setEvents((current) => current.map((e) => (e.id === event.id ? { ...e, start: newDate } : e)))
		}
	/>
);
```

### Configuración

```tsx
const config: CalendarConfig = {
	weekStartsOn: 1, // Monday
	showWeekNumbers: true,
	dayStartHour: 8,
	dayEndHour: 18,
	availableViews: [CalendarViewType.MONTH, CalendarViewType.WEEK, CalendarViewType.DAY],
	dragAndDropEnabled: true
};

return <HubCalendar events={events} config={config} />;
```

### Internacionalización

```tsx
// Con las traducciones integradas
<HubCalendar events={events} locale="es" />
```

Tu propio diccionario va en `HubTranslationProvider`, de `react-hub-ui-utils`, bajo `HUBUI.CALENDAR`:

```tsx
import { HubTranslationProvider } from 'react-hub-ui-utils';

const dictionaries = {
	es: {
		HUBUI: {
			CALENDAR: {
				weekdays: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
				today: 'Hoy',
				month: 'Mes',
				allDay: 'Todo el día',
				moreEvents: '+{count} más',
				eventCount: '{count} eventos'
			}
		}
	}
};

<HubTranslationProvider dictionaries={dictionaries} language="es">
	<HubCalendar events={events} locale="es" />
</HubTranslationProvider>;
```

Las demás claves son `weekdaysFull`, `months`, `monthsShort`, `previous`, `next`, `week`, `day`, `year`, `weekAbbr` y `weekNumberLabel`.

#### Bibliotecas de traducción externas

El calendario busca primero bajo `HUBUI.CALENDAR.*` y recurre a la rama `calendar.*` de nivel superior. Pasa el diccionario de tu biblioteca de traducción a `HubTranslationProvider` y el idioma activo a `locale`; el calendario se vuelve a pintar cuando cambia el diccionario.

### Manejo de Eventos

```tsx
const [view, setView] = useState(CalendarViewType.MONTH);
const [selectedDate, setSelectedDate] = useState(new Date());

return (
	<HubCalendar
		events={events}
		view={view}
		onViewChange={setView}
		selectedDate={selectedDate}
		onSelectedDateChange={setSelectedDate}
		onEventClick={(event) => openDetails(event)}
		onDayClick={(day) => createEvent(day)}
		onEventDrop={({ event, newDate }) => save(event, newDate)}
		onDateChange={(date) => loadEvents(date)}
	/>
);
```

## 📖 Referencia de la API

### Props

| Prop                                   | Tipo                                                               | Por defecto                              | Descripción                                                                                                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `events`                               | `CalendarEvent[]`                                                  | `[]`                                     | Eventos que se muestran                                                                                                                                                                                                                |
| `view` / `defaultView`                 | `CalendarViewType`                                                 | `MONTH`                                  | Vista actual, guardada por ti o solo la primera                                                                                                                                                                                        |
| `selectedDate` / `defaultSelectedDate` | `Date`                                                             | `new Date()`                             | Fecha seleccionada, guardada por ti o solo la primera                                                                                                                                                                                  |
| `config`                               | `CalendarConfig`                                                   | `{}`                                     | Opciones de configuración                                                                                                                                                                                                              |
| `eventClass`                           | `string \| Function`                                               | -                                        | Clases CSS de los eventos                                                                                                                                                                                                              |
| `weekStartsOn`                         | `0-6`                                                              | `config.weekStartsOn`                    | Día en que empieza la semana (0 = domingo); manda sobre `config.weekStartsOn`                                                                                                                                                          |
| `locale`                               | `string`                                                           | `'en'`                                   | Código de idioma                                                                                                                                                                                                                       |
| `headingLevel`                         | `1 \| 2 \| 3 \| 4 \| 5 \| 6`                                       | -                                        | Nivel de título anunciado; los de dentro de las vistas usan el siguiente. Sin él, el título es un `h2`                                                                                                                                 |
| `variant`                              | `string`                                                           | `'primary'`                              | Acento semántico: `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light`, `dark` o cualquier `--hub-sys-color-*`                                                                                           |
| `height`                               | `number \| string`                                                 | -                                        | Número en píxeles, cualquier longitud CSS o `auto` para crecer sin desplazamiento                                                                                                                                                      |
| `compact`                              | `boolean`                                                          | `false`                                  | Mini-mes: sin barra, iniciales en las cabeceras, un punto en lugar de chips                                                                                                                                                            |
| `displayFormat`                        | `Intl.DateTimeFormatOptions \| string \| ((date: Date) => string)` | -                                        | Cómo escribe el título el mes y el año                                                                                                                                                                                                 |
| `timeDisplayFormat`                    | `Intl.DateTimeFormatOptions`                                       | `{ hour: 'numeric', minute: '2-digit' }` | Reloj de los tooltips                                                                                                                                                                                                                  |
| `eventTimeFormat`                      | `Intl.DateTimeFormatOptions \| string \| ((date: Date) => string)` | -                                        | Hora que imprime un chip del mes; sin él, abreviada (`9 AM`)                                                                                                                                                                           |
| `slotLabelFormat`                      | `Intl.DateTimeFormatOptions \| string \| ((date: Date) => string)` | -                                        | Etiquetas de la regla de horas                                                                                                                                                                                                         |
| `hourFormat`                           | `'12' \| '24'`                                                     | -                                        | Fuerza el reloj; sin él decide el idioma                                                                                                                                                                                               |
| `weekdayFormat`                        | `'short' \| 'narrow' \| 'long'`                                    | `'short'`                                | Anchura de las cabeceras de los días                                                                                                                                                                                                   |
| `monthFormat`                          | `'short' \| 'long'`                                                | `'long'`                                 | Cómo se escribe el mes en la cabecera y en las tarjetas del año                                                                                                                                                                        |
| `yearLayout`                           | `'cards' \| 'days'`                                                | `'cards'`                                | Tarjetas de mes con recuento, o mini-meses con todos los días                                                                                                                                                                          |
| `rangeStart` / `rangeEnd`              | `Date \| null`                                                     | `null`                                   | Los días fuera de la ventana se desactivan en la vista por días, y la vista de año dibuja del mes de `rangeStart` al de `rangeEnd` (máximo 24). Con un solo límite, doce meses desde o hasta él; sin ninguno, el año de `selectedDate` |
| `navigation`                           | `boolean`                                                          | `true`                                   | Dibuja los botones anterior, hoy y siguiente                                                                                                                                                                                           |
| `yearDayClass`                         | `(day: CalendarDay) => string \| null`                             | -                                        | Clases extra por día en la vista por días; la celda lee `--hub-calendar-year-day-bg` y `-fg`                                                                                                                                           |

También se admiten los atributos HTML del elemento raíz (`className`, `style`, `id`, `data-*`).

### Ref

Una `ref` recibe un `HubCalendarHandle`: `element`, `goToToday()`, `previous()`, `next()`, `setView(view)`, `onEventClick(event, e)`, `onDayClick(day)`, `getTimedEventPlacements(day)`, `weeks`, `months`, `getEventTime(event, date)` y `getDayEventsTooltip(day)`.

### Vista de año por días

`yearLayout="days"` convierte la vista de año en una rejilla de mini-meses. Cada día muestra hasta tres puntos, uno por evento que lo cubre (los de varios días cuentan en todos). El punto toma el `cssClass` o `eventClass` del evento y se pinta con `--hub-calendar-event-bg`. Los días llevan etiqueta accesible y un tooltip nativo con los títulos. Un clic, `Enter` o `Space` llaman a `onDayClick` y `onDayActivate`; la vista no entra en el mes. `rangeStart` y `rangeEnd` fijan el tramo, así que un curso son dos fechas; la cabecera lo nombra (`2026–2027`) cuando cruza años.

Dos propiedades dan forma a un punto desde una clase tuya: `--hub-calendar-year-dot-bg` (relleno) y `--hub-calendar-year-dot-ring` (un `box-shadow`). Con relleno transparente y anillo sale un punto hueco.

```tsx
<HubCalendar
	view={CalendarViewType.YEAR}
	yearLayout="days"
	selectedDate={schoolYearStart}
	events={closures}
	rangeStart={schoolYear.start}
	rangeEnd={schoolYear.end}
	onDayActivate={({ day, element }) => openMenu(day, element)}
/>
```

```css
.closure {
	--hub-calendar-event-bg: #dc3545;
}
.holiday {
	--hub-calendar-event-bg: #198754;
}
```

### Cómo fijar el alto del calendario

`height` es la forma prevista de dar tamaño a un calendario. Hacerlo desde una hoja de estilos exige un selector sobre `hub-calendar`, y un `display: block` junto al alto deshace la columna flex en la que se apoya el desplazamiento interno.

```tsx
<HubCalendar events={events} height={600} />
<HubCalendar events={events} height="auto" />
<HubCalendar events={events} height="60vh" />
```

Con un alto fijado, en semana y día se desplaza la rejilla de horas y en el mes la rejilla, bajo la fila de días fija. Para dar tamaño a todos los calendarios, define `--hub-calendar-height` en `:root`; una prop `height` sigue mandando.

### El mini-mes compacto

Fijar el alto no basta para que un calendario quepa: una celda pide 80px y una fila 100px, así que seis filas cuestan seiscientos píxeles. `compact` es la variante que cabe: quita la barra, elimina los dos mínimos, reduce las cabeceras a las iniciales del idioma y cambia los chips por un punto. El rótulo del mes se queda.

```tsx
<HubCalendar compact events={deadlines} height={250} />
```

La rejilla son seis filas en todos los meses. La navegación sigue siendo tuya, con la `ref`:

```tsx
const calendar = useRef<HubCalendarHandle>(null);

return (
	<>
		<button type="button" onClick={() => calendar.current?.previous()}>
			‹
		</button>
		<HubCalendar ref={calendar} compact events={deadlines} />
		<button type="button" onClick={() => calendar.current?.next()}>
			›
		</button>
	</>
);
```

Las iniciales salen de `Intl`: en español, **M** para martes y **X** para miércoles. Un `weekdayFormat` explícito sigue mandando. Un día con eventos lleva un punto, oculto para los lectores de pantalla; el recuento se añade al nombre accesible de la celda.

### Un calendario estrecho apila su cabecera

La cabecera se reparte en tres pistas —navegación, título y conmutador de vistas— con los dos extremos
compartiendo por igual el hueco libre, así que el mes queda centrado respecto al calendario y no
respecto al hueco que le dejan sus vecinos. Por debajo de **48rem de ancho de calendario** los tres ya
no caben en una fila y la cabecera se apila: el título ocupa una fila propia, centrado igual, y los dos
grupos de botones ocupan la siguiente. Esa fila envuelve a su vez, de modo que un conmutador de cuatro
vistas que no quepa junto a la navegación baja por debajo en lugar de salirse por el borde del
calendario, y un botón acorta su propia etiqueta antes de que nada quede cortado. El mes y el año no se
recortan ni se parten nunca.

El punto de cambio lo decide el ancho del **calendario**, no el de la ventana: se consulta con una
container query, porque este componente vive a menudo en una columna mucho más estrecha que el viewport.
Por eso el calendario se declara contenedor de tamaño en línea: toma su ancho del contenedor igual que
siempre, así que si lo colocas donde el ancho lo decide el contenido, dale uno.

### Formatos de fecha y hora

Todo lo que el calendario escribe —fechas y horas— es una opción, y **cada valor por defecto es lo
que el calendario ha dibujado siempre**: no cambia nada hasta que lo pides.

El vocabulario es deliberadamente el de `HubDatepicker`: los mismos nombres, los mismos tipos y
el mismo orden de resolución (prop → `HubCalendarProvider` → valor
interno), para que quien use los dos no tenga que aprender dos nombres para una misma idea. Cada
formato se expresa de las tres maneras que admite el datepicker: opciones de `Intl`, un patrón de
fecha como `'MMMM yyyy'` (escrito en el `locale` del calendario) o una función.

| Eje                 | Qué escribe                                                                          |
| ------------------- | ------------------------------------------------------------------------------------ |
| `displayFormat`     | el título de la cabecera; la vista de año, cuyo título nombra un año, se queda igual |
| `timeDisplayFormat` | el reloj de los tooltips del chip y del día                                          |
| `eventTimeFormat`   | la hora que un chip de la vista de mes imprime delante de un evento con hora         |
| `slotLabelFormat`   | las etiquetas de la regla de horas de las vistas de semana y día                     |
| `weekdayFormat`     | las cabeceras de los días de la semana                                               |
| `monthFormat`       | el mes en el título de la cabecera y en las tarjetas de la vista de año              |
| `hourFormat`        | 12 o 24 horas, para **todos** los relojes anteriores a la vez                        |

```tsx
<HubCalendar
	events={events}
	hourFormat="24"
	slotLabelFormat="HH:mm"
	displayFormat={{ year: 'numeric', month: 'long' }}
	weekdayFormat="narrow"
/>
```

Dejar `hourFormat` sin valor significa _lo que diga el idioma del lector_ —el mismo significado que
tiene en el datepicker, y la respuesta a si un tooltip debe decir `9:00` o `9:00 AM`—.

Dos de los ejes del datepicker faltan a propósito. `parse` y `valueFormat` describen texto que entra
y texto que sale, y este componente habla `Date` en todos sus bordes: `CalendarEvent.start` y `end`
son `Date`, y `onEventClick`, `onDayClick`, `onEventDrop`, `onDateChange`, `view` y `selectedDate` llevan
`Date` u objetos que lo llevan. No hay nada que parsear ni nada que serializar. `rangeSeparator`
falta por lo mismo: el calendario nunca escribe un rango como texto.

Un chip de mes abrevia la hora en punto a `9 AM` por defecto y los tooltips la escriben entera. No
es una incoherencia que haya que zanjar: la celda mide poco más de cien píxeles y la hora la comparte
con una bolita y un título, mientras que una línea de tooltip tiene todo el sitio que necesita.
`eventTimeFormat` cambia lo primero sin tocar lo segundo.

Los nombres accesibles se quedan fuera de todo esto: la etiqueta de la rejilla del mes y los nombres
de las columnas de días se escriben enteros diga lo que diga `monthFormat` o `weekdayFormat`, porque
una abreviatura sirve para ahorrar sitio en pantalla y un nombre que se lee en voz alta no tiene
sitio que ahorrar.

### Configuración global

Declara los formatos una vez y todos los calendarios bajo el proveedor los heredan.

```tsx
import { HubCalendarProvider } from 'react-hub-ui-calendar';

<HubCalendarProvider formats={{ hourFormat: '24', weekdayFormat: 'narrow' }} headingLevel={3}>
	<App />
</HubCalendarProvider>;
```

Una prop en un calendario sigue prevaleciendo y lo que no nombres conserva su valor interno. El calendario funciona sin el proveedor: el contexto, `HUB_CALENDAR_CONFIG`, empieza con esos valores.

`headingLevel` fija el nivel de título de todos los calendarios. Usa uno más que el del título bajo el que van. Cambia lo que anuncia el lector de pantalla, nunca el aspecto, y el mes de un calendario `compact` no es un encabezado.

> `HubCalendarProvider` es **presentación** para toda la aplicación; la prop `config` es el **comportamiento** de un calendario.

### Eventos

| Prop                   | Recibe                                       | Descripción                                                                 |
| ---------------------- | -------------------------------------------- | --------------------------------------------------------------------------- |
| `onEventClick`         | `CalendarEvent`                              | Se hace clic en un evento o se activa con el teclado                        |
| `onDayClick`           | `CalendarDay`                                | Se hace clic en un día o se activa con el teclado                           |
| `onDayActivate`        | `{ day: CalendarDay, element: HTMLElement }` | Se activa un día de la vista por días; incluye la celda para anclar un menú |
| `onEventDrop`          | `{ event, newDate, previousDate }`           | Se suelta un evento en otro día                                             |
| `onViewChange`         | `CalendarViewType`                           | Cambia la vista                                                             |
| `onSelectedDateChange` | `Date`                                       | Cambia el día seleccionado                                                  |
| `onDateChange`         | `Date`                                       | La navegación cambia el periodo mostrado                                    |

### Props de renderizado

| Prop               | Contexto          | Sustituye                                                                                                                              |
| ------------------ | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `renderEvent`      | `{ event }`       | El chip del evento                                                                                                                     |
| `renderDayCell`    | `{ day }`         | La celda entera del día en la vista de mes                                                                                             |
| `renderEmptyState` | `{ range, view }` | Nada: se dibuja centrado sobre la vista cuando el periodo no tiene eventos, y los días siguen admitiendo clics. `compact` no lo dibuja |

### Interfaces

```typescript
interface CalendarEvent<T = any> {
	id?: number | string;
	title: string;
	description?: string;
	start: Date;
	end?: Date;
	allDay?: boolean;
	cssClass?: string | ((event: CalendarEvent<T>) => string);
	data?: T;
}

interface CalendarDay<T = any> {
	date: Date;
	events: CalendarEvent<T>[];
	isToday: boolean;
	isCurrentMonth: boolean;
	isWeekend: boolean;
	isSelected?: boolean;
}

// Geometría de un evento con hora sobre la rejilla de semana/día, tal como la devuelve
// getTimedEventPlacements(day). offset/span van en horas desde el inicio de la regla,
// left/right en porcentaje de la columna del día.
interface CalendarEventPlacement<T = any> {
	event: CalendarEvent<T>;
	offset: number;
	span: number;
	left: number;
	right: number;
}

interface CalendarWeek<T = any> {
	days: CalendarDay<T>[];
	weekNumber?: number; // siempre relleno; config.showWeekNumbers solo decide si se dibuja
}

// Forma de cada entrada de la señal pública `months` del calendario (vista de año).
interface CalendarMonth {
	date: Date;
	name: string;
	shortName: string; // sale de la entrada monthsShort del diccionario
	eventCount: number;
}

enum CalendarViewType {
	MONTH = 'month',
	WEEK = 'week',
	DAY = 'day',
	YEAR = 'year'
}

interface CalendarConfig {
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
	showWeekNumbers?: boolean;
	dayStartHour?: number;
	dayEndHour?: number;
	availableViews?: CalendarViewType[];
	dragAndDropEnabled?: boolean;
}
```

## ♿ Accesibilidad

- **Cuadrícula de mes ARIA**: la vista de mes es un `role="grid"` etiquetado (nombre accesible = el mes/año visible, localizado) con semántica `role="row"` / `role="columnheader"` / `role="gridcell"`, `aria-selected` en el día seleccionado, `aria-current="date"` en el día de hoy y un `aria-label` de fecha completa localizado por celda.
- **Las celdas compactas dicen lo que muestra el punto**: el marcador de eventos es `aria-hidden`, así que un día compacto añade su recuento de eventos localizado al nombre accesible de la celda — la única vía que sobrevive a la linealización.
- **Tabindex itinerante — la selección sigue al foco**: el día seleccionado es la única celda tabulable, de modo que mover el foco con el teclado también mueve la selección, en línea con el modelo de navegación anterior/siguiente de la cabecera.
- **Navegación por teclado**: las flechas mueven por día/semana, `Home`/`End` saltan al inicio/fin de la semana, `PageUp`/`PageDown` van al mismo día del mes anterior/siguiente (ajustado al mes destino, emitiendo `dateChange`) y `Enter`/`Space` activan el día exactamente como un clic (`dayClick`).
- **Controles reales**: los chips de evento (vistas de mes/semana/día) y las tarjetas de mes de la vista de año son botones activables por teclado (`role="button"`, `tabindex="0"`, `Enter`/`Space`); los botones anterior/siguiente de la cabecera, que solo muestran un icono, llevan `aria-label`s localizados y el conmutador de vistas expone `aria-pressed`.
- **Números de semana**: cada celda de número de semana es un `role="rowheader"` anunciado como «Semana 27» (localizado), porque el número a secas no dice qué está contando; la cabecera de la columna lleva la palabra completa en su `aria-label`.
- **Eventos de todo el día**: el chip de un evento de todo el día añade la etiqueta «todo el día» localizada a su nombre accesible. Quien ve la pantalla distingue el evento por la franja en la que está, o por la hora que no lleva delante, y ninguna de las dos cosas sobrevive a la linealización.
- **Arrastrar y soltar solo con puntero**: reprogramar eventos mediante arrastrar y soltar todavía no tiene equivalente de teclado.

## 🎨 Estilos

Catálogo completo de variables CSS:

- [`./docs/css-variables-reference.md`](./docs/css-variables-reference.md)

### Dónde escribir la sobrescritura

**En cualquier sitio por encima del calendario.** Cada token `--hub-calendar-*` se lee donde se pinta,
como `var(--token, <por defecto>)`, y ninguno se declara sobre el elemento `hub-calendar`: un valor
puesto en `:root`, en un contenedor, en `hub-calendar` o en `.hub-calendar` llega a la rejilla, y gana
el más cercano, como decide CSS de ordinario. Antes de la 22.7.0 la familia se declaraba en el propio
host, y una declaración sobre un elemento gana a cualquier valor heredado de un ancestro: las reglas
que aparecen aquí abajo estaban escritas y no hacían nada. Véase `BREAKING_CHANGES.md`.

La excepción es `variant`, que declara `--hub-calendar-accent` sobre el elemento a propósito — pedir
una variante es una instrucción sobre ese calendario en concreto. Va envuelta en `:where()`, así que
una regla tuya que apunte al calendario con más precisión sigue ganando.

### Acento Semántico

La prop `variant` cambia un único token, `--hub-calendar-accent`, que pinta el día de hoy y el seleccionado, el botón de vista activo y los chips. Los nueve valores integrados se asignan a las familias de color desde la hoja de estilos; cualquier otra cadena se lee como `--hub-sys-color-<variant>`.

```tsx
<HubCalendar variant="success" events={events} />
```

Dos tokens de acento respaldan este comportamiento:

| Variable                       | Por defecto                                                                              | Descripción                               |
| ------------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------- |
| `--hub-calendar-accent`        | `var(--hub-sys-color-primary, #0d6efd)`                                                  | Acento base (botón activo, chips)         |
| `--hub-calendar-accent-subtle` | `color-mix(in oklch, var(--hub-calendar-accent) 12%, var(--hub-sys-surface-page, #fff))` | Acento suave (fondo del día seleccionado) |

### Mixin Sass `hub-calendar-theme()`

Tematiza un calendario en una sola llamada. Todos los parámetros son opcionales y por defecto valen `null`, por lo que solo se emiten como overrides `--hub-calendar-*` los que pases. Basado en tokens, sin dependencia de Bootstrap.

```scss
@use 'react-hub-ui-calendar/styles/mixins/calendar-theme' as *;

.planner {
	@include hub-calendar-theme($accent: var(--hub-sys-color-info), $day-min-height: 110px, $event-border-radius: 999px);
}
```

Ejemplo agnóstico de framework:

```scss
hub-calendar {
	--hub-calendar-bg: #ffffff;
	--hub-calendar-border-color: #d0d7de;
	--hub-calendar-btn-active-bg: #0d6efd;
	--hub-calendar-event-bg: #2563eb;
}
```

Ejemplo de integración Bootstrap (opcional):

```scss
hub-calendar {
	--hub-calendar-bg: var(--bs-body-bg);
	--hub-calendar-color: var(--bs-body-color);
	--hub-calendar-border-color: var(--bs-border-color);
	--hub-calendar-btn-active-bg: var(--bs-primary);
}
```

## 💼 Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📞 Soporte y Licencia

- **Issues**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Autor**: [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
- **Licencia**: MIT

---

Hecho con ❤️ por el equipo de Hub UI
