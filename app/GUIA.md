# La raíz · guía rápida

## Abrir en el PC (hoy)
1. Doble clic en `abrir.bat` (necesita Python instalado). Se abre el navegador en `http://localhost:8000/app/`.
2. La primera vez pulsa **Vincular raiz.json** y elige `Dropbox/00_APP TD/raiz.json`. A partir de ahí, cada cambio se escribe en ese archivo (Chrome o Edge).
   - Si no vinculas nada, la app lee `../raiz.json` y guarda los cambios solo en el navegador. **Descargar copia** te da el JSON para sustituirlo a mano.

## Reglas del árbol
- Estados: bloqueado (rayado) → disponible (blanco) → activo (amarillo) → hecho (verde).
- Solo un cuadro activo por raíz; solo un paso activo por cuadro.
- Al marcar hecho, el siguiente del mismo padre se desbloquea.
- Solo un nodo activo se puede desglosar (+ paso).

## Sincronizar con móvil y tablet (Dropbox)
1. Entra en https://www.dropbox.com/developers/apps → **Create app** → Scoped access → **Full Dropbox** → nombre `laraiz`.
2. En *Permissions* marca `files.content.read` y `files.content.write`. Guarda.
3. En *Settings* → *Redirect URIs* añade `http://localhost:8000/app/` y, cuando publiques la app, también su URL.
4. Copia la **App key** y pégala en `config.js` (`appKey: "..."`).
5. En la app pulsa **Conectar Dropbox** y acepta. Cada dispositivo se conecta una vez.

## Publicar (para instalarla en el móvil)
- Netlify Drop (https://app.netlify.com/drop): arrastra la carpeta `app`. Te da una URL; añádela a los Redirect URIs de Dropbox.
- En el móvil, abre la URL y "Añadir a pantalla de inicio".

## Archivo
Todo vive en `raiz.json`. Claude puede leerlo y reescribirlo desde el chat con Dropbox conectado para desglosar nodos.

## Claude dentro (v2.0)
1. Crea una clave en https://platform.claude.com/settings/keys y carga saldo en Billing.
2. En la app: Ajustes → Claude → pega la clave → Guardar. Queda solo en ese dispositivo.
3. Botón "Claude" (arriba a la derecha, o en la barra del móvil). Escribe, adjunta PDF/imagen si hace falta, Enviar (Ctrl+Enter).
4. Si propone cambios, los ves en una lista y pulsas Aplicar o Descartar. Nada se escribe sin tu ok.

## Novedades 2.1
- **Espacios**: cada frente de trabajo (un empleo, la sociedad, lo personal…) es un espacio con su nombre, su color y su propio árbol. Se crean desde el Árbol (+ espacio) o en Ajustes → Espacios. Tu árbol de siempre es el primer espacio.
- **Hoy**: pizarra del día con Por hacer · Mañana · Tarde · Hecho. Arrastra las tarjetas (en el móvil, tócalas y elige). Las citas con hora salen fijas en su franja. "+ tarea suelta" para lo que no cuelga del árbol. Si ayer quedó algo sin hacer, aparece un aviso para pasarlo a hoy.
- **Semana**: Por hacer + los 7 días. Arrastra a un día y luego toca la tarjeta para elegir mañana o tarde. **Mes**: resumen de lo hecho, con un punto por tarea en el color de su espacio.
- **Histórico**: todo queda guardado por días. Con ◀ ▶ vuelves a cualquier día, semana o mes pasado.
- **Planifícame el día / la semana**: Claude reparte lo pendiente y te enseña la propuesta antes de aplicarla.
- **Archivar**: en el menú ··· de una raíz o en el panel de un cuadro. Desaparece del árbol, de Hoy y de Claude, pero se conserva en **Archivo** con todos sus pasos y notas, y se puede restaurar.
- **Bandeja**: ✕ para borrar sin abrir (con Deshacer). Algún día y Archivadas van agrupadas por meses, con "Vaciar mes".
- **Aviso de Dropbox**: si un dispositivo no está conectado, sale una franja roja arriba. Al conectar, si ese dispositivo tenía cambios más nuevos que Dropbox, te pregunta cuál conservar.

## Novedades 2.2
- **Ficha de cuadro** tipo Trello, centrada y grande (en el móvil, a pantalla completa). Pasos con casilla para marcar hecho, barra de progreso, título editable con doble clic en la cabecera, nuevo paso y notas con Enter, pasos ordenables arrastrando. Archivar, mover y eliminar están en el menú ···. Esc o clic fuera la cierra.
- **Chat de Claude** rediseñado: empieza en limpio cada vez que abres la app, con cuatro arranques rápidos (planificar el día, procesar la bandeja, qué toca, revisión semanal). Respuestas sin caja, tus mensajes en gris, caja de escribir grande con clip y flecha. El modelo se elige en Ajustes.
- **Pegar y arrastrar**: Ctrl+V pega una captura o imagen en el chat; también puedes soltar imágenes o PDF sobre el panel.

## Novedades 2.3
- **Diseño "Bloques"**: fondo blanco, las tres columnas de la portada (Importante, Vencido, Próximos 7 días) como bloques de color, fichas con cabecera de color, columnas de Hoy y Semana con cabecera de color y cada cuadro del árbol con una banda del color de su espacio.
- **Ficha**: la ruta de arriba (espacio › raíz › cuadro) es pulsable y hay una flecha ← para subir un nivel.
- **Fondo fijo**: mientras la ficha o el chat están abiertos, la página de detrás no se mueve.

## Novedades 2.4
- **Colores crema**: fondo blanco, y los bloques de color (amarillo, rojo, azul, naranja, verde) pasan a tonos más suaves, tipo pastel cálido.
- **Revisión**: cada sección va en una tarjeta crema más oscura con borde de color arriba, y las filas con borde más marcado.

## Novedades 3.0 · ahora se llama Tramo
- **Nombre y logo**: la app pasa a llamarse Tramo, con la escalera de tres bloques. En el iPhone, borra el icono antiguo y vuelve a "Añadir a pantalla de inicio" para ver el nuevo. Tus datos, Dropbox y la clave de Claude no cambian.
- **Notas**: sección nueva con páginas en Markdown (títulos con #, listas con -, casillas con - [ ], **negrita**). Además, cada cuadro tiene su propia "Página" dentro de la ficha.
- **Enlaces**: escribe [[Título]] dentro de cualquier nota o página para enlazar con otra nota, un cuadro, una raíz o un espacio. Si no existe, el enlace sale en naranja y al pulsarlo se crea la nota. Debajo de cada página verás "Enlazado desde".
- **Buscador**: Ctrl+K (o la lupa) busca en cuadros, pasos, notas, tareas, bandeja y citas.
- **Árbol → Cronograma**: barras por fechas de los cuadros del espacio, con la línea de hoy.
- **Árbol → Mapa**: todos los espacios, raíces, cuadros y notas como nodos; las líneas azules discontinuas son tus enlaces [[ ]]. Arrastra, acerca con la rueda, clic para abrir.
- **Tareas repetidas**: en Ajustes. "Revisar facturas cada lunes" aparece sola en la pizarra del día que toca.
- **Claude** puede crear notas, escribir la página de un cuadro y crear tareas repetidas.

## 3.0.2 · En paralelo
- En el menú ··· de una raíz: "Poner en paralelo". Sus cuadros dejan de bloquearse y puedes tener varios activos a la vez. Sale el símbolo ∥ junto al contador. Para proyectos que avanzan por varios frentes.
- En el menú ··· de la ficha de un cuadro: "Pasos en paralelo", para marcarlos en cualquier orden.
- "Volver a cadena" recupera el modo uno tras otro para lo nuevo que añadas.

## 3.0.3 · Notas rápidas editables
- Cada nota rápida de un cuadro tiene ✎ para editarla (Enter guarda, Esc cancela) y ✕ para borrarla, con Deshacer.

## Novedades 3.1
- **Etiquetas** en todo: bandeja, notas, tareas sueltas y cuadros. Al capturar, escribe `#facturas` dentro del texto y se convierte en etiqueta. O pulsa «+ etiqueta» en cualquier elemento y elige o crea una. Cada etiqueta tiene su color; se cambian el nombre y el color en Ajustes → Etiquetas.
- **Filtrar**: en Bandeja y en Notas, toca una etiqueta de la fila de arriba. En el buscador, escribe `#facturas`.
- Al procesar una entrada de la bandeja, sus etiquetas pasan a la tarea, el paso o el cuadro.
- **Subpasos dentro de la tarjeta**: al planificar una tarea principal en Hoy o Semana, sus subpasos salen dentro como casillas y ya no aparecen sueltos en «Por hacer».
- **Renombrar un espacio**: doble clic sobre su pastilla en el Árbol.

## 3.1.1 · Color por raíz
- Menú ··· de la raíz → Color…: eliges uno de la paleta u otro cualquiera. Lo usan la línea de la raíz, la banda de sus cuadros y sus tarjetas en Hoy, Semana, Mapa y Cronograma. «Como el espacio» lo quita.

## 3.1.2
- Los bloques Importante, Vencido y Próximos 7 días de la portada se pueden pulsar: abren la lista completa (en el móvil antes solo mostraban el número).

## 3.1.3 · Revisión con contexto
- «Hecho esta semana» va agrupado por raíz, con su color, una barra de avance y «N de M cuadros · quedan X». Cada paso indica de qué cuadro es.
- En «Pasos parados» y «Plazos en 15 días», cada fila muestra su ruta (raíz › cuadro) y el color de su raíz.

## 3.1.4 · Etiquetas en uso
- Al etiquetar solo se sugieren las etiquetas que están en uso en algo activo (bandeja sin archivar, tareas pendientes, cuadros sin terminar, notas). Las antiguas reaparecen si escribes su nombre.
- En Ajustes → Etiquetas, botón «Eliminar las que no se usan».

## 3.1.5 · Cierre automático
- Al marcar el último subpaso de una tarea, la tarea principal se marca hecha sola. Si estaba en la pizarra, pasa a la columna Hecho de hoy. Con Deshacer vuelve atrás.


### Novedades 3.1.6

- Arreglado: el menú ··· de la ficha se abría detrás de la ventana y no se veía. Ahora aparece encima.
- **Paralelo para toda la rama.** «Todo en paralelo» (menú ··· de una raíz, un cuadro o un paso con subpasos) abre de una vez todo lo que cuelga de él: ramas y tareas, sin bloqueos. Lo nuevo que añadas dentro nace ya abierto. «Volver a cadena» lo deshace para esa rama.
- **Convertir en raíz.** En el menú ··· de un cuadro. Lo sube de nivel con todo lo que lleva dentro: sus pasos pasan a ser cuadros (tarjetas en su columna) y lo demás se queda igual.


### Novedades 3.2

- **La pestaña «Hoy» ahora es «Agenda»** y abre en **Semana** (en el móvil, en Día). Recuerda la última vista que usaste. Los botones Día / Semana / Mes son grandes y están junto al título.
- **Fechas límite que se ven solas.** Una tarea con fecha límite aparece cada día de la semana anterior a ese día, sin arrastrarla: en Día, en una franja «Con fecha límite» arriba; en Semana y Mes, como una barra de color que cruza los días hasta el límite. Si quieres que salga desde antes, ponle «Inicio» en su ficha. Al marcarla hecha desaparece; si se pasa, sale hoy en rojo como vencida.
- **Poner el límite al escribir**: `entregar planos >sábado`, `>mañana`, `>12/12`, `>15`. Vale en pasos, cuadros y tareas sueltas. También desde el menú de la tarea («Poner fecha límite…») y, en las tareas sueltas, en su ficha.
- **Mes con las tareas escritas y en color** (el de su raíz). Hechas, tachadas. Hasta cinco por día y «+N más». Puedes arrastrar una tarea a otro día.
- **Sin sugerencias del navegador** al escribir en los campos de la app.


### Novedades 3.2.2

- Se retira lo de las carpetas de la 3.2.1: «Por hacer» vuelve a funcionar como en la 3.2.0.


### Novedades 3.3

- **Tú decides qué sale en «Por hacer»: el clip 📎.** Del árbol ya no aparece nada por su cuenta. Marca con el clip la tarea que quieras tener a la vista y sale en Por hacer, tenga o no fecha, con su ruta debajo (MCPC › Waterfall › Instalaciones). Solo sale la que marcas: ni su carpeta ni las demás tareas de al lado.
- El clip está en cada paso de la lista de una ficha, en el botón «Agendar» de la ficha, en las tarjetas del Árbol y en el menú de una tarea de la agenda.
- Al marcar una tarea como hecha, el clip se quita solo. Para quitarlo a mano, vuelve a pulsarlo (o «Quitar de Por hacer» en su menú).
- Las tareas sueltas y la bandeja siguen saliendo siempre. Lo que ya tenías puesto en un día no se toca.


### Novedades 3.3.1

- En las tarjetas de la agenda, debajo del título sale primero **el proyecto** en negrita y luego la carpeta: «CLUB DE PÁDEL FUENGIROLA › INICIAL», para ver de un vistazo de qué proyecto es cada tarea.


### Novedades 3.4

- **El Día es ahora un horario**, de 7:00 a 22:00. Arrastra una tarea desde «Por hacer» (o desde «Para este día») a la hora que quieras y queda como un bloque de 1 hora.
- **Mover**: arrastra el bloque arriba o abajo. **Dar más o menos tiempo**: estira su borde de abajo. Va de 10 en 10 minutos.
- **Hora exacta**: pulsa la tarea → «Poner hora…» y escribe `9-10:20`, `9:00 1h20` o `16:30 45`. Así puedes poner 1 h 20 y dejar los 40 minutos siguientes vacíos como descanso. Es también la forma de hacerlo en el móvil.
- Arriba ves el total planificado. Si dos tareas coinciden en hora, salen una al lado de la otra. Las citas del calendario con hora salen como bloque negro. Una línea roja marca la hora actual.
- Lo que tengas en el día sin hora queda a la izquierda, en «Para este día». Al marcar una tarea hecha conserva su hora; si la llevas a otro día, la pierde.
- En la Semana, cada tarjeta muestra su hora y van ordenadas por hora.


### Novedades 3.5

- **Actividades**: bloques que ocupan una hora del día con su color (correr, gimnasio, comer, descanso…). No son tareas: no tienen casilla de hecho, no salen en «Por hacer» y no cuentan en las hechas.
- **Crear**: en Agenda → Día, arrastra sobre un hueco vacío del horario desde la hora de inicio hasta la de fin y elige la actividad. O pulsa «+ actividad» y escribe la hora (`7:30 45`, `19-20`).
- **Tus actividades**: la primera vez, «+ Nueva actividad…», le pones nombre y eliges el color. Queda guardada para reutilizarla.
- **Mover y estirar**: igual que las tareas. Un clic sobre el bloque abre su menú: cambiar hora, color, nombre o quitarla. El color y el nombre cambian en todos los días.
- En Semana y Mes salen como una tira de su color con la hora. Arriba del horario, el total separa tareas y actividades.


### Novedades 3.5.1

- **Ruleta para la hora.** «Poner hora…» en una tarea, «+ actividad» y «Cambiar hora…» ya no piden escribir: abren dos ruletas, **Empieza** (hora y minutos) y **Dura** (horas y minutos), de 5 en 5 minutos. Debajo ves cómo queda («10:00 – 11:20 · 1 h 20») y hay botones rápidos de 30 min, 45 min, 1 h, 1 h 30 y 2 h.
- **En el móvil, deslizar por el horario ya solo desplaza la pantalla**: no intenta crear nada.
- **Doble toque (o doble clic) en una hora vacía**: eliges «+ Tarea suelta…» o una actividad, y se abre la ruleta con esa hora ya puesta.
- En el móvil, un toque sobre una actividad abre su menú (cambiar hora, color, nombre o quitarla). Arrastrar y estirar bloques queda para el ratón.
- **Inicio en el móvil**: lo primero son dos botones grandes, **Día** (hoy) y **Semana**, y debajo el calendario.
- **Pulsar un día en el calendario de Inicio** lleva a la planificación de ese día (antes abría la ficha de citas).


### Novedades 3.5.2

- **El Día ya no tiene columna «Hecho».** Cada tarea lleva una casilla redonda: púlsala y se queda en su sitio, en verde y tachada; vuelve a pulsarla para desmarcarla. Lo que no está hecho sigue en su color normal.
- Las tareas del día sin hora (a la izquierda, «Para este día») llevan la misma casilla. Ahí arriba ves el total: «2/6 hechas».
- **Lo pendiente se arrastra solo.** Al abrir la app un día nuevo, lo que quedó sin hacer aparece en «Para este día», sin hora y con la etiqueta «de ayer» (o «del sá 28»), para que lo recoloques. En el día anterior queda marcado como movida. Ya no sale el aviso de «Pasarlas a hoy».
- No se arrastran las actividades ni las tareas repetidas.


### Novedades 3.5.3

- **Semana ordenada por hora.** En cada día, citas, actividades y tareas salen en un solo orden, de la más temprana a la más tarde. Debajo van las tareas sin hora y, al final, las barras de fecha límite.


### Novedades 3.5.4

- **Zona «⚑ Límites» arriba de cada día** (Semana, Día y Mes), separada del horario.
- **Un límite solo avisa si queda algo sin colocar.** Una tarea matriz con fecha límite sale ahí solo si le quedan tareas sin planificar, con su proyecto delante y el número: «Centro de Pádel › Inicial · 2 sin plan.». Si todas sus tareas pendientes están ya puestas en algún día, no sale. Una tarea con límite que ya has puesto en un día tampoco sale.
- **El límite, a la vista en cada tarea.** Las tareas de una matriz con fecha muestran «límite mi 2» en su tarjeta; sale en rojo si la has puesto en un día posterior a ese límite.


### Novedades 3.5.5

- **Se quita la pestaña Calendario.** Su sitio es la Agenda (Día, Semana y Mes). El calendario pequeño de Inicio se queda: pulsar un día abre su planificación, y pulsar la cabecera abre el Mes.
- **Las citas se crean en la Agenda**: «+ cita» encima del horario del Día, o doble toque en una hora → «+ Cita…». Escribes el nombre y eliges hora y duración con la ruleta; una reunión ya puede durar hora y media.
- **Tocar una cita** (en Día o Semana) abre su menú: cambiar hora, cambiar nombre o borrarla.
- En la Bandeja, «→ cita en la agenda» sustituye a «→ calendario».


### Novedades 3.5.6

- **Tira de la semana en el Día.** En lugar de las flechas, arriba salen L M X J V S D con su número; el día que estás viendo va en negro y hoy lleva un recuadro. Pulsa un día para ir a él.
- Las flechitas ‹ › de los extremos cambian de semana, y «Hoy» aparece cuando no estás en el día de hoy.


### Novedades 3.5.7

- El título del Día tiene ahora un ancho fijo: al cambiar de día (Hoy, Miércoles, Jueves…) los botones y la tira de la semana ya no se mueven.
- La tira de la semana queda solo con la letra del día y el número, sin puntos.
