# Especificación de las pantallas · Portada y ficha

- **Estado:** decidida, salvo lo que figura en «Pendiente».
- **Versión:** 8 (ficha E: la cifra antes que el gráfico, y la distancia entre hoy y cada crisis)
- **Fecha:** 2026-12-28 · **Decide:** Pablo
- **Se apoya en:** [especificación del cuadro](../datos/especificacion-cuadro.md) (reglas R1 a R12, §6, §7 y §9) y [contrato de la API](../api/contrato-indicadores.md).
- **Boceto de referencia:** portada A4 y ficha E (lienzo de diseño de Pablo). Si el boceto y este documento no coinciden, manda este documento.

## 1. Para quién y para qué

- La lee cualquiera, aunque la buscarán sobre todo aficionados a la economía. Todo se entiende sin formación económica.
- En diez segundos: cómo está hoy la economía y cómo se compara con las crisis.
- Debe transmitir formalidad y criterio, y ser amigable. Nunca debe parecer un juguete.
- Se diseña primero para ordenador. Es una sola web que se recoloca según el ancho, también en móvil.
- **La web compara, no juzga.** No dice si un dato es bueno o malo hasta que exista el semáforo (bloque 7).

## 2. Reglas comunes

| # | Regla |
|---|---|
| P1 | El frontend no calcula: dibuja lo que manda la API. Escalar un gráfico no es calcular |
| P2 | Cada dato lleva su periodo y su fuente. En las tarjetas basta el nombre: «Octubre de 2026, Eurostat» |
| P3 | `*` = variación o diferencia calculada por nosotros (R8). Nota al pie: «Calculado por nosotros a partir de los datos de la fuente». El titular de la cabecera no lleva asterisco; la cifra que lo acompaña, sí. 2026-12-28. **Decide: Pablo.** |
| P4 | `(p)` = dato provisional según la fuente. Va junto a la cifra afectada del último periodo, nunca en cada punto del gráfico: la bandera del nivel, junto al nivel y a las variaciones que calculamos con él; la de una variación publicada, junto a esa variación. Nota al pie: «(p) Dato provisional: la fuente puede revisarlo». Se aplica a la bandera `p` de Eurostat y a `Provisional` del INE. No se usa el asterisco, porque ya significa otra cosa |
| P5 | Las demás banderas no llevan marca en las tarjetas. En la ficha, «Cómo leer este dato» explica solo la bandera del último dato, con el significado de la tabla del contrato. Las demás siguen en los avisos y la tabla. 2026-12-28. **Decide: Pablo.** |
| P6 | Las marcas `*` y `(p)` se leen con lector de pantalla, no solo se ven |
| P7 | Naranja oscuro: solo para el dato de hoy. Franjas salmón: solo para las crisis. No hay rojo ni verde de alarma. Sobre la cabecera, el naranja oscuro no se usa como texto (contraste de 3,1:1 en la zona más oscura): marca el punto del gráfico, y la cifra va en el color de texto principal. Dentro de la cabecera tampoco hay texto secundario sobre una franja de crisis (3,9:1) |
| P8 | Nada se mueve solo |
| P9 | Contraste mínimo de texto 4,5:1, también en la zona más oscura del degradado. Todo se puede usar con teclado |
| P10 | Si falla un indicador, los demás se siguen viendo. Cada pieza tiene su estado de carga, de error y «sin dato» |
| P11 | «Sin dato» no es cero: se escribe «sin dato» |
| P12 | **Los textos los manda la API**, ya escritos: titular (4.4), frase de rareza (4.3) y «Qué mide» (4.5). La pantalla solo los muestra. Las frases viven en un único sitio del backend, separadas de la regla que elige el indicador: así se podrá cambiar cómo se redactan sin tocar la regla ni la pantalla |
| P13 | En pantalla, los puntos porcentuales se escriben «puntos». Metodología explica que son puntos porcentuales. La API sigue enviando `p. p.`, y el contrato ya no pide mostrarlo tal cual. 2026-12-28. **Decide: Pablo.** |
| P14 | Si la historia empieza después de 2000, se indica junto al gráfico, en la tarjeta y en la ficha: «Datos desde 2007» |

### Nombres públicos

Un solo nombre por indicador en toda la web. Siete cambian respecto a la especificación del cuadro y a la API, que se actualizan:

| Antes | Ahora |
|---|---|
| Producción de bienes de equipo | Bienes de equipo |
| Expectativas de empleo en la construcción | Empleo previsto en la construcción |
| Utilización de la capacidad productiva | Uso de la capacidad productiva |
| Crecimiento de la financiación a los hogares | Financiación a los hogares |
| Tasa de ahorro de los hogares | Tasa de ahorro |
| Ratio de créditos dudosos | Créditos dudosos |
| Inflación (IPCA) | Inflación |

La ficha dice, en «Cómo leer este dato», el nombre técnico: el que había antes.

## 3. Navegación

Cinco pestañas: **Portada**, **Indicadores**, **Hoy frente a las crisis**, **Radiografía** y **Metodología**. Cada pantalla tiene su propia dirección, para poder enlazarla y volver atrás. Una pestaña no se publica hasta que tiene contenido.

**Barra de navegación, la misma en todas las páginas.** 2026-12-28. **Decide: Pablo.**

- La marca (§8) a la izquierda y las páginas a la derecha, a 15 px, con una línea fina debajo de lado a lado. En móvil, las páginas van debajo de la marca.
- La página actual va en negrita y subrayada en azul, y también se marca para el lector de pantalla (`aria-current`). En una ficha se marca «Indicadores», la sección en la que está. La ficha ya usa el ancho, los títulos y el recuadro del estilo común (§8).

### Direcciones

2026-12-28. **Decide: Pablo.**

| Ficha | Dirección |
|---|---|
| PIB | `/indicadores/pib` |
| Producción industrial | `/indicadores/produccion-industrial` |
| Bienes de equipo | `/indicadores/bienes-de-equipo` |
| Consumo de los hogares | `/indicadores/consumo-de-los-hogares` |
| Tasa de paro | `/indicadores/tasa-de-paro` |
| Empleo previsto en la construcción | `/indicadores/empleo-previsto-en-la-construccion` |
| Confianza del consumidor | `/indicadores/confianza-del-consumidor` |
| Uso de la capacidad productiva | `/indicadores/uso-de-la-capacidad-productiva` |
| Deuda de los hogares | `/indicadores/deuda-de-los-hogares` |
| Financiación a los hogares | `/indicadores/financiacion-a-los-hogares` |
| Tasa de ahorro | `/indicadores/tasa-de-ahorro` |
| Créditos dudosos | `/indicadores/creditos-dudosos` |
| Compraventa de viviendas | `/indicadores/compraventa-de-viviendas` |
| Bono a 10 años | `/indicadores/bono-del-estado` |
| Inflación | `/indicadores/inflacion` |

- `/` es la portada, y «Portada» va en la navegación. La ficha del paro sigue en `/indicadores/tasa-de-paro`. 2026-12-28. **Decide: Pablo.**
- `/indicadores` es el índice, por bloques.
- Los grupos del paro van en `?grupo=`: `hombres`, `mujeres` o `menores-de-25`. Total no lleva parámetro, y un grupo desconocido muestra Total.
- Una dirección que no existe muestra «Página no encontrada», con un enlace a los indicadores.
- Cada página cambia el título de la pestaña del navegador. Al pasar a otra página, el foco va a su título, para que lo lea un lector de pantalla. Al cambiar de grupo no se pierden ni el foco ni la posición.

## 4. Portada

De arriba abajo:

1. **Cabecera** (salmón con degradado suave): el indicador que abre.
2. **Cuatro cifras fijas:** crecimiento anual del PIB, tasa de paro, inflación y deuda de los hogares.
3. **Lo que se sale de lo normal:** tres indicadores.
4. **Últimas actualizaciones:** los cinco datos más recientes.
5. **Los 15 indicadores**, agrupados en los seis bloques.

Al final, sobre gris, el contexto: qué significan `*` y `(p)`, qué son las franjas y los puntos, el aviso sobre la referencia de 2011 y las fuentes. 2026-12-28. **Decide: Pablo.**

**Cómo se presenta.** 2026-12-28. **Decide: Pablo.**

- **Título fijo de la página:** «La economía española, hoy», pequeño, encima del titular. Está aunque falle `GET /front-page`.
- **Primero se lee el dato y después el gráfico.** Es el criterio de toda la web. 2026-12-28. **Decide: Pablo.**
- **Jerarquía de la cabecera**, de arriba abajo: título fijo, en azul y negrita; periodo en negrita, con un punto naranja delante, el mismo que marca «hoy» en el gráfico; titular muy grande (60 px en ordenador y 36 px en móvil); la variación que lo acompaña, en su recuadro (§8); y las tres comparaciones. La cabecera reserva el sitio del titular más largo de los 15, para que nada se mueva al cargar. 2026-12-28. **Decide: Pablo.**
- **Comparaciones de la cabecera:** solo punto contra punto, sin barra ni media, que quedan en la ficha: «0,5 puntos menos* que justo antes de la crisis de 2008». En ordenador, la cifra a 18 px y el texto a 16 px, en color secundario.
- **Cuatro cifras fijas:** cajas de 2 × 2 separadas por líneas finas. 2026-12-28. **Decide: Pablo.**
  - De arriba abajo: nombre, cifra con su «%» del mismo tamaño, unidad como llega de la API, variación en azul con su símbolo, y periodo y fuente. La variación sigue la regla de las tarjetas (4.5).
  - En ordenador, la cifra a 60 px y, a la derecha, el gráfico pequeño, más bajo que el texto para que no compita con ella. Si la ventana no llega a 1.120 px de ancho, sin gráfico.
  - En móvil, sin gráfico, la cifra a 42 px y una línea fina entre columnas. En los más estrechos (menos de 360 px), en una columna.
  - El nombre es el enlace a la ficha, en el color del texto; se subraya al señalarlo.
- **Últimas actualizaciones:** la fecha, una sola vez por día, encima de los titulares de ese día. El orden sigue siendo el de la API.
- **Textos cortos:** «Frente a hace un año», no «Frente al mismo mes del año anterior».
- Se guía con tamaño, peso y espacio, no con más colores.

**Si el titular y las cifras vienen de lecturas distintas.** Cuando han llegado los 15 indicadores se vuelve a pedir `GET /front-page`. Si ha cambiado, se piden los datos una sola vez más y la portada se actualiza en su sitio, sin avisar. Si aun así no cuadran, se corrige al recargar, como dice el [contrato](../api/contrato-indicadores.md#respuesta-de-get-front-page). 2026-12-28. **Decide: Pablo.**

### 4.1 Qué indicador abre

1. Abre el **último dato nuevo**. Dato nuevo es un periodo que no teníamos; una revisión no cuenta. La fecha es la de nuestra primera captura de ese periodo.
2. Si varios coinciden en el mismo día, van delante **PIB, paro e inflación**.
3. Si aún hay empate, abre el **más raro** (4.2).
4. Si persiste, el orden del contrato.

**Últimas actualizaciones** sigue el mismo orden. Los desgloses del paro no tienen línea propia: van con la tasa de paro.

**Precisiones.** 2026-12-28. **Decide: Pablo.**

- La fecha es la de la **serie del nivel**, no la de la variación publicada, en día natural de Madrid. Si el nivel llega antes que su variación, sale el titular sin variación (4.4).
- Si llegan varios periodos a la vez, cuenta el último.
- Si no se puede calcular un indicador (falta alguna de sus series, o una variación en % tiene base cero o negativa), se omite y salen los demás. Un error inesperado no se tapa.

**Casos aceptados:**

- Si la fuente retira un periodo y luego lo repone, se pierde su primera captura (R9) y cuenta como nuevo.
- Si un periodo llega vacío y la fuente lo rellena días después, conserva la fecha del día en que llegó vacío. Puede que nunca abra la portada. 2026-12-28. **Decide: Pablo.**

Los tres desgloses del paro no compiten. Un indicador sin último dato tampoco.

### 4.2 Rareza

- Se mide con el percentil de las variaciones del último periodo, la corta y la anual: cuánto se aleja de 50. Cuenta la que más se aleja.
- El percentil del **nivel** no se usa: el PIB está casi siempre en máximos y saldría siempre.
- Una variación sin percentil no cuenta.
- Si la corta y la anual se alejan lo mismo, decide la corta. Los percentiles se comparan sin redondear; solo se redondean al mostrarlos. 2026-12-28. **Decide: Pablo.**
- **Lo que se sale de lo normal:** los tres más raros, sin contar el que abre la portada; si empatan, el orden del contrato. Si solo hay dos con percentil, sin contar el que abre, se muestran dos. Con el aviso: «No significa que sean buenos ni malos».

### 4.3 Frase de rareza

La frase acompaña siempre a la variación que decide, que se muestra delante con su plazo: «−0,8 puntos en un mes*». Así se sabe si habla de la corta o de la anual. El percentil dice en qué parte de los periodos esa variación fue menor.

| Variación | Percentil | Frase |
|---|---|---|
| Positiva | 50 o más | Subió más que en el {p} % de los {meses/trimestres} desde {año} |
| Negativa | Menos de 50 | Desde {año}, solo en el {p} % de los {meses/trimestres} bajó más |
| Cualquier otro caso | | La variación fue mayor que en el {p} % de los {meses/trimestres} desde {año} |
| Positiva | Exactamente 100 | Ninguna subida mayor desde {año} |
| Negativa | Exactamente 0 | Ninguna bajada mayor desde {año} |
| Cualquier otro caso | Exactamente 100 | Ninguna variación mayor desde {año} |
| Cualquier otro caso | Exactamente 0 | Ninguna variación menor desde {año} |

- Las cuatro últimas filas, los extremos, mandan sobre las tres primeras. 2026-12-28. **Decide: Pablo.**
- {p} lleva siempre un decimal: «5,0 %». Que la variación sea positiva o negativa lo decide el valor redondeado que se muestra, como en 4.4. Los límites (0, 50 y 100) se miran sin redondear. 2026-12-28. **Decide: Pablo.**

{año} es el primero en el que existe **esa variación** desde 2000. En las compraventas, la anual empieza en 2008, aunque los datos empiecen en 2007.

### 4.4 Titular de la cabecera

{X} es la variación sin signo; {N}, el nivel; {P}, el periodo. El verbo lo decide el valor redondeado que se muestra: si es 0,0, se usa «Igual».

| Indicador | Variación | Sube | Baja | Igual |
|---|---|---|---|---|
| PIB | corta | El PIB crece un {X} % en el {P} | El PIB cae un {X} % en el {P} | El PIB no varía en el {P} |
| Producción industrial | corta | La producción industrial sube un {X} % en {P} | …baja un {X} % en {P} | …no varía en {P} |
| Bienes de equipo | corta | La producción de bienes de equipo sube un {X} % en {P} | …baja un {X} % en {P} | …no varía en {P} |
| Consumo de los hogares | corta | El consumo de los hogares crece un {X} % en el {P} | …cae un {X} % en el {P} | …no varía en el {P} |
| Tasa de paro | corta | El paro sube al {N} % en {P} | El paro baja al {N} % en {P} | El paro se mantiene en el {N} % en {P} |
| Empleo previsto en la construcción | corta | Mejoran las expectativas de empleo en la construcción en {P} | Empeoran las… | No cambian las… |
| Confianza del consumidor | corta | La confianza del consumidor mejora en {P} | …empeora en {P} | …no cambia en {P} |
| Uso de la capacidad productiva | corta | La industria usa el {N} % de su capacidad, más que el trimestre anterior | …menos que el trimestre anterior | …igual que el trimestre anterior |
| Deuda de los hogares | anual | La deuda de los hogares sube en un año, hasta el {N} % del PIB | …baja en un año, hasta el {N} % del PIB | …se mantiene en el {N} % del PIB |
| Financiación a los hogares | corta | La financiación a los hogares crece más que el mes anterior: {N} % anual | …crece menos que el mes anterior: {N} % anual | …crece igual que el mes anterior: {N} % anual |
| Tasa de ahorro | corta | El ahorro de los hogares sube al {N} % de su renta | …baja al {N} % de su renta | …se mantiene en el {N} % de su renta |
| Créditos dudosos | anual | Los créditos dudosos suben en un año, hasta el {N} % | …bajan en un año, hasta el {N} % | …se mantienen en el {N} % |
| Compraventa de viviendas | anual | Las ventas de viviendas suben un {X} % en un año | …caen un {X} % en un año | …no varían en un año |
| Bono a 10 años | anual | El interés del bono a 10 años sube en un año, hasta el {N} % | …baja en un año, hasta el {N} % | …se mantiene en el {N} % |
| Inflación | corta | La inflación sube al {N} % en {P} | …baja al {N} % en {P} | …se mantiene en el {N} % en {P} |

- Si el nivel de la financiación es negativo, se dice «cae un {N} % anual», sin comparar con el mes anterior.
- Si la inflación es negativa: «Los precios bajan un {N} % anual en {P}». Si es 0,0: «Los precios no varían en un año, en {P}».
- Estas frases de nivel negativo o 0,0 no necesitan la variación: se usan aunque falte. 2026-12-28. **Decide: Pablo.**
- {P} lleva siempre el año: «octubre de 2026», «tercer trimestre de 2026». 2026-12-28. **Decide: Pablo.**
- Sin la variación que toca: «{Nombre}: {N}, {P}», con la unidad de la tabla siguiente. 2026-12-28. **Decide: Pablo.**
- El titular no lleva asterisco (P3).
- Son frases fijas con huecos. No se redactan noticias ni se explican causas.

| Sin variación | {N} con su unidad |
|---|---|
| PIB | {N} millones de euros |
| Producción industrial | índice {N} (2021 = 100) |
| Bienes de equipo | índice {N} (2021 = 100) |
| Consumo de los hogares | {N} millones de euros |
| Tasa de paro | {N} % |
| Empleo previsto en la construcción | {N} puntos |
| Confianza del consumidor | {N} puntos |
| Uso de la capacidad productiva | {N} % |
| Deuda de los hogares | {N} % del PIB |
| Financiación a los hogares | {N} % anual |
| Tasa de ahorro | {N} % de la renta |
| Créditos dudosos | {N} % |
| Compraventa de viviendas | {N} ventas |
| Bono a 10 años | {N} % |
| Inflación | {N} % anual |

Debajo del titular, la variación y las tres comparaciones con antes de cada crisis (solo punto contra punto), y a la derecha el gráfico del **nivel** con las crisis marcadas.

### 4.5 Tarjetas de los 15 indicadores

Nombre, frase explicativa, cifra, variación, periodo y gráfico pequeño del nivel desde 2000. Las fechas de actualización y de descarga no van en las tarjetas, sino en la ficha (§5). 2026-12-28. **Decide: Pablo.**

**En móvil, formato compacto:** nombre, cifra, variación y periodo, con el gráfico al lado y sin «Qué mide». En ordenador se mantiene. 2026-12-28. **Decide: Pablo.**

| Indicador en pantalla | Cifra principal | Qué mide |
|---|---|---|
| PIB | Variación anual | Lo que produce el país, descontada la subida de precios |
| Producción industrial | Variación anual | Lo que producen las fábricas, las minas y la energía |
| Bienes de equipo | Variación anual | Fabricación de maquinaria y equipos para empresas |
| Consumo de los hogares | Variación anual | Lo que gastan las familias, descontada la subida de precios |
| Tasa de paro | Nivel | Qué parte de quienes trabajan o buscan trabajo no lo encuentra |
| Empleo previsto en la construcción | Nivel | Por encima de cero, más empresas piensan contratar que despedir |
| Confianza del consumidor | Nivel | Por debajo de cero, pesan más las respuestas pesimistas |
| Uso de la capacidad productiva | Nivel | Qué parte de lo que podría producir la industria se usa |
| Deuda de los hogares | Nivel | Lo que deben las familias, comparado con el PIB |
| Financiación a los hogares | Nivel | Cuánto crece en un año la financiación que reciben |
| Tasa de ahorro | Nivel | Qué parte de su renta guardan las familias |
| Créditos dudosos | Nivel | Qué parte de los créditos corre riesgo de no pagarse |
| Compraventa de viviendas | Nivel | Viviendas vendidas en el mes |
| Bono a 10 años | Nivel | El interés que paga el Estado por endeudarse a diez años |
| Inflación | Nivel | Cuánto han subido los precios en un año |

Qué variación acompaña a la cifra principal: si es el nivel, la anual, o la corta si el indicador no lleva anual; si es la variación anual, la corta.

## 5. Ficha de un indicador

La misma para los 15, en tres bloques de color. Primero se lee el dato y después el gráfico. 2026-12-28. **Decide: Pablo.**

1. **Salmón, el dato.** Bloque, nombre y selector, a todo el ancho. Debajo, a la izquierda: punto naranja y periodo en negrita, cifra muy grande (104 px en ordenador y 80 px en móvil), unidad en pequeño, variaciones que lleve en sus recuadros (§8) y posición en su historia («Ha sido más bajo en el {percentil} % de los {meses/trimestres} desde {año}»). A la derecha, el gráfico grande del nivel, con las crisis, un círculo en la referencia de cada una y el último dato junto a su punto. La variación anual se llama «Frente a hace un año». 2026-12-28. **Decide: Pablo.**
2. **Blanco, «Hoy frente a las crisis»** (§5.2). 2026-12-28. **Decide: Pablo.**
3. **Gris, cómo leerlo.** 2026-12-28. **Decide: Pablo.**
   - **«Cómo leer este dato»:** qué mide, con el nombre técnico si lo hay; ajuste; aviso propio, con su título (§5.3); y significado de la bandera del último dato (P5).
   - **«¿Y si comparamos medias?»** (§5.2).
   - **«Qué datos hemos usado»:** fuente con su enlace, serie, fecha de actualización de la fuente (si la publica) y fecha de descarga; «Ver los datos del gráfico», plegado, con las crisis señaladas, los avisos sobre los datos y la tabla; y las notas de `*` y de `(p)`, esta solo si toca. Una fecha no se parte entre dos líneas.

**En móvil:** la cifra va antes que el gráfico, las variaciones van en paralelo si caben, la fuente es una nota pequeña con todo seguido y las medias van plegadas. La ficha del paro no pasa de 3.000 px de alto a 390 px. 2026-12-28. **Decide: Pablo.**

**Nada se mueve al cargar:** la ficha reserva el sitio de la cifra, de los recuadros y del gráfico. 2026-12-28. **Decide: Pablo.**

### 5.1 Selector de grupo (solo la tasa de paro)

- Cuatro opciones: **Total**, **Hombres**, **Mujeres** y **Menores de 25**. Por defecto, Total.
- Cada botón lleva su último dato, para comparar sin cambiar de grupo. Van en 2 × 2 en móvil y mientras no quepan en una fila. 2026-12-28. **Decide: Pablo.**
- Al elegir, cambia toda la ficha: dato, variaciones, gráfico y comparaciones.
- El grupo elegido va en la dirección, para poder enlazarlo.
- La escala del gráfico de menores de 25 es distinta, y se avisa.
- Si falla un grupo, los otros siguen funcionando.

### 5.2 Comparación con las crisis

- **Una fila por crisis:** su nombre y la fecha de su referencia («Junio de 2008», «2.º trimestre de 2008»), la distancia y la diferencia en grande, «0,5 puntos menos*», con «que justo antes de la crisis» debajo. 2026-12-28. **Decide: Pablo.**
- **La distancia:** una línea del mínimo al máximo desde el inicio de la historia, la misma escala en las tres. Una marca naranja en «Hoy», un círculo azul en «Entonces» y una barra entre los dos, con degradado: naranja en el extremo de «Hoy» y azul en el de «Entonces». El texto de «Hoy» va encima de la línea y el de «Entonces», debajo, para que dos valores casi iguales no se pisen; en el mínimo y en el máximo, el texto no se sale. 2026-12-28. **Decide: Pablo.**
- **Es un dibujo:** se oculta al lector de pantalla, que oye en una sola frase la crisis, los dos valores y la diferencia. El frontend no calcula: solo coloca en la línea los valores que envía la API. 2026-12-28. **Decide: Pablo.**
- **Textos,** según la diferencia redondeada: «{diferencia} más*», «{diferencia} menos*» o «Igual*». Si falta: «Sin dato», sin barra, y con la marca del valor que sí haya. 2026-12-28. **Decide: Pablo.**
- **Al final,** el mínimo y el máximo de la escala, y el aviso fijo: la referencia de 2011 ya estaba afectada por la crisis de 2008. 2026-12-28. **Decide: Pablo.**
- **Media contra media,** aparte, en «¿Y si comparamos medias?»: la de los últimos 12 meses con la de los 12 meses hasta justo antes de cada crisis (4 trimestres si es trimestral, y el texto habla de trimestres). 2026-12-28. **Decide: Pablo.**
- Se muestran las dos porque pueden no coincidir: con el paro y 2008, el punto da menos y la media, más.
- Las comparaciones no llevan `(p)`, aunque el último dato sea provisional: la marca ya va junto a ese dato y a sus variaciones (P4). 2026-12-28. **Decide: Pablo.**

### 5.3 Avisos propios de cada indicador

Salen de la lista del §9 de la especificación del cuadro. Texto breve en la ficha y explicación completa en Metodología. Por ejemplo, la producción industrial: toda la serie es provisional porque se recalcula con cada actualización.

**Excepción a P12:** estos textos viven en un único fichero del frontend, [`notices.ts`](../../frontend/src/notices.ts), y no en la API, porque su explicación completa irá en Metodología, también en el frontend. Es la solución definitiva. 2026-12-28. **Decide: Pablo.**

Cada aviso lleva un título que dice qué hay que tener en cuenta. 2026-12-28. **Decide: Pablo.**

| Ficha | Título | Aviso |
|---|---|---|
| Tasa de paro y sus grupos | Los últimos meses pueden cambiar | Son estimaciones provisionales: Eurostat las calcula mientras no tiene la encuesta trimestral. No llevan (p) porque Eurostat no los marca en los datos. |
| Producción industrial y bienes de equipo | Toda la serie puede cambiar | Toda la serie es provisional, no solo el último dato: se recalcula entera con cada actualización del ajuste estacional. |
| Confianza del consumidor | Siete meses son estimaciones | De octubre de 2024 a abril de 2025, los datos son estimaciones de la Comisión Europea, por un cambio de proveedor de la encuesta. La Comisión también ajustó los datos anteriores para que la serie sea coherente. |
| Compraventa de viviendas | Datos desde 2007 | Los datos empiezan en 2007. La serie no está desestacionalizada, así que solo mostramos la variación frente al mismo mes del año anterior. |
| Bono a 10 años | El bono en 2011 y 2012 | En 2011 y 2012 reflejó la crisis de deuda (la prima de riesgo), más que adelantarse a ella. |
| Inflación | Qué dice la variación | Es la subida de los precios en un año. La variación compara esa cifra con la del mes anterior; no es lo que subieron los precios en el mes. |

Los otros ocho no llevan aviso propio: el §9 no recoge ninguno. Textos validados: 2026-12-28. **Decide: Pablo.**

## 6. Qué le falta a la API

Nada pendiente para la portada ni para la ficha. Todo han sido campos o respuestas nuevas: no rompe nada.

**Ya en el [contrato](../api/contrato-indicadores.md), para la ficha** (2026-12-28):

- Mínimo y máximo de la historia, para la barra.
- Periodo de cada punto de referencia de las comparaciones, para situar los círculos en el gráfico.
- «Qué mide» y nombre técnico (P12). Los desgloses del paro llevan el «Qué mide» de la tasa de paro. **Decide: Pablo.**

**Ya en el contrato, para la portada** (`GET /front-page`, 2026-12-28):

- Fecha de primera captura del último periodo, en las últimas actualizaciones.
- Qué indicador abre la portada, cuáles se salen de lo normal (con la variación que lo decide) y las últimas actualizaciones.
- Los textos: titular y frase de rareza (P12).
- Solo dice qué indicadores salen y con qué textos. Sus datos se piden a `GET /indicators/{id}`. 2026-12-28. **Decide: Pablo.**

## 7. Efecto conocido al empezar

La base se cargó el 2026-12-23, así que es de esperar que casi todos los datos tengan esa fecha de primera captura (sin comprobar en producción). Hasta que lleguen periodos nuevos, todos empatan y, por la regla 4.1, abriría la inflación, el más raro de los tres prioritarios. Se corrige solo con los siguientes datos.

## 8. Identidad visual

| Uso | Valor |
|---|---|
| Texto principal | `#1C1A1E` |
| Texto secundario | `#5C4B47` |
| Azul: líneas de los gráficos, títulos de bloque, enlaces y botones | `#1D3A66` |
| Dato de hoy | `#C2390E` |
| Extremo de «Hoy» en la barra de distancia | `#F0A27F` |
| Fondo de la página | `#FFFFFF` |
| Cabecera | Degradado a 105°: `#FFF1E6` (0 %), `#FCDDCA` (42 %), `#F5B795` (100 %) |
| Fondo del contexto (notas, lectura y fuentes) | `#ECEAE8` |
| Recuadros sobre la cabecera | `rgba(255, 255, 255, .62)` |
| Franjas del dibujo de la marca | `rgba(178, 58, 22, .2)` |
| Franjas de crisis | `#FBE7DB` sobre blanco; `rgba(178, 58, 22, .17)` sobre la cabecera |
| Líneas finas | `#E6DAD3` sobre blanco; `rgba(140, 62, 32, .28)` sobre la cabecera; `#C9C4C0` sobre el gris |

- **Letra:** STIX Two Text para nombre, titulares y cifras grandes; Libre Franklin para todo lo demás. La primera nació para publicaciones científicas; la segunda viene de la tradición de la prensa.
- **Las letras se sirven desde nuestra web**, no desde Google: ninguna visita se comunica a un tercero.
- Un solo modo, claro.

**Estilo común a todas las páginas.** Se define una sola vez. 2026-12-28. **Decide: Pablo.**

- **Marca:** una línea con dos franjas y un punto naranja, y «Observador de coyuntura» en una línea, a 30 px en ordenador y 25 px en móvil (21 px en los más estrechos). El naranja de la marca significa «hoy», igual que en los gráficos. El lector de pantalla solo oye el nombre.
- **Icono de la pestaña:** la misma línea y el punto, simplificados y sin franjas, sobre un cuadro salmón claro para que se vea igual en pestañas claras y oscuras.
- **Ancho del contenido:** 1.216 px, con 32 px de margen a cada lado; 16 px en móvil.
- **Títulos de sección:** 36 px, y 30 px en el bloque gris. En móvil, 28 px. En la ficha, «¿Y si comparamos medias?» y «Qué datos hemos usado» van a 24 px (22 px en móvil).
- **Variación sobre la cabecera:** recuadro blanco translúcido, plazo en pequeño y cifra en azul a 22 px (en la ficha, entre 17 y 22 px, para que quepan dos en paralelo), con ▲, ▼ o = según el valor redondeado que se muestra. El símbolo se oculta al lector de pantalla. Sin dato, no hay símbolo.
- **Gráfico grande:** el último dato, escrito a la derecha de su punto, con sitio reservado para cifras largas. Si los años del eje no caben, se escribe uno de cada dos o tres.

- **Portada y ficha, tres bloques de color:** salmón en degradado (el dato), blanco (cuerpo) y gris (contexto). 2026-12-28. **Decide: Pablo.**
- **Naranja, en toda la web:** solo para «hoy». Como marca, en cualquier fondo. Como texto, solo en el «Hoy» de la ficha, que va sobre blanco, con un contraste mínimo de 4,5; nunca sobre el salmón o el gris. Una prueba lo vigila. 2026-12-28. **Decide: Pablo.**
- **Portada y ficha, espacios:** en ordenador, 72 px arriba y abajo de cada sección (40 px entre las del bloque gris de la ficha) y 56 px entre columnas. 2026-12-28. **Decide: Pablo.** En móvil, 40 px y una sola columna, salvo las cuatro cifras fijas (§4). 2026-12-28. **Decide: Pablo.**
- Los colores, las letras y los espacios se definen una vez (*design tokens*) y las piezas los usan por su nombre.

## 9. Pendiente

- Diseño de Indicadores, Hoy frente a las crisis, Radiografía y Metodología.
- Comentarios de las personas que han visto el boceto.

**Fuera de este proyecto:** las noticias automáticas. No se reserva hueco ni pestaña.
