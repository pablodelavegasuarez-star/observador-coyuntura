# Especificación de las pantallas · Portada y ficha

- **Estado:** decidida, salvo lo que figura en «Pendiente».
- **Versión:** 19.0 («La economía, en seis preguntas», en la portada, §4 y §4.7)
- **Fecha:** 2027-01-02 · **Decide:** Pablo
- **Se apoya en:** [especificación del cuadro](../datos/especificacion-cuadro.md) (reglas R1 a R12, §6, §7 y §9) y [contrato de la API](../api/contrato-indicadores.md).
- **Boceto de referencia:** portada y página Indicadores de la «Ronda 2» y ficha E (lienzo de diseño de Pablo). Si el boceto y este documento no coinciden, manda este documento.

## 1. Para quién y para qué

- La lee cualquiera, aunque la buscarán sobre todo aficionados a la economía. Todo se entiende sin formación económica.
- En diez segundos: cómo está hoy la economía y cómo se compara con las crisis.
- Debe transmitir formalidad y criterio, y ser amigable. Nunca debe parecer un juguete.
- Se diseña primero para ordenador. Es una sola web que se recoloca según el ancho, también en móvil.
- **La web solo juzga en Dónde estamos y en Radiografía.** Ahí dice si un indicador está bien o mal y si va a mejor o a peor, con las reglas y la bibliografía de la [especificación del cuadro, §13](../datos/especificacion-cuadro.md#13-bien-o-mal-a-mejor-o-a-peor). El resto de la web compara sin juzgar. El semáforo sigue previsto para el bloque 7. 2027-01-01. **Decide: Pablo.**

## 2. Reglas comunes

| # | Regla |
|---|---|
| P1 | El frontend no calcula: dibuja lo que manda la API. Escalar un gráfico no es calcular |
| P2 | Cada dato lleva su periodo y su fuente. En las tarjetas basta el nombre: «Octubre de 2026, Eurostat» |
| P3 | `*` = variación, diferencia o media calculada por nosotros (R8). Las medias, desde el 2027-01-01. **Decide: Pablo.** Nota al pie: «Calculado por nosotros a partir de los datos de la fuente». El titular de la cabecera no lleva asterisco; la cifra que lo acompaña, sí. 2026-12-28. **Decide: Pablo.** |
| P4 | `(p)` = dato provisional según la fuente. Va junto a la cifra afectada del último periodo, nunca en cada punto del gráfico: la bandera del nivel, junto al nivel y a las variaciones que calculamos con él; la de una variación publicada, junto a esa variación. Nota al pie: «(p) Dato provisional: la fuente puede revisarlo». Se aplica a la bandera `p` de Eurostat y a `Provisional` del INE. No se usa el asterisco, porque ya significa otra cosa |
| P5 | Las demás banderas no llevan marca en las tarjetas. En la ficha, «Cómo leer este dato» explica solo la bandera del último dato, con el significado de la tabla del contrato. Las demás siguen en los avisos y la tabla. 2026-12-28. **Decide: Pablo.** |
| P6 | Las marcas `*` y `(p)` se leen con lector de pantalla, no solo se ven |
| P7 | Naranja oscuro: solo para el dato de hoy. Las franjas sobre los gráficos: solo para las crisis; su salmón es más intenso que el de los fondos. No hay rojo ni verde de alarma. Sobre la cabecera, el naranja oscuro no se usa como texto (contraste de 3,1:1 en la zona más oscura): marca el punto del gráfico, y la cifra va en el color de texto principal. Dentro de la cabecera tampoco hay texto secundario sobre una franja de crisis (3,9:1). El azul `#1D3A66` y el ocre `#8A5A0A` significan «bien» y «mal», o «mejoran» y «empeoran», solo en Dónde estamos y en Radiografía. En el gráfico de recuentos de Dónde estamos, los dos puntos de «Hoy» van en azul y ocre, sin naranja. 2027-01-02. **Decide: Pablo.** |
| P8 | Nada se mueve solo |
| P9 | Contraste mínimo de texto 4,5:1, también en la zona más oscura del degradado. Todo se puede usar con teclado |
| P10 | Si falla un indicador, los demás se siguen viendo. Cada pieza tiene su estado de carga, de error y «sin dato» |
| P11 | «Sin dato» no es cero: se escribe «sin dato» |
| P12 | **Los textos los manda la API**, ya escritos: titular (4.4), frase de rareza (4.3) y «Qué mide» (4.5). La pantalla solo los muestra. Las frases viven en un único sitio del backend, separadas de la regla que elige el indicador: así se podrá cambiar cómo se redactan sin tocar la regla ni la pantalla. Excepciones: los avisos de la ficha (§5.3), el texto de 2007 de Dónde estamos (§10.5) y el titular y el texto de la cabecera de Radiografía (§12.1) |
| P13 | En pantalla, los puntos porcentuales se escriben «puntos». Metodología explica que son puntos porcentuales. La API sigue enviando `p. p.`, y el contrato ya no pide mostrarlo tal cual. 2026-12-28. **Decide: Pablo.** |
| P14 | Si la historia empieza después de 2000, se indica junto al gráfico, en la tarjeta y en la ficha: «Datos desde 2007» |
| P15 | **Signos.** Toda diferencia lleva su signo, + o − (U+2212), sea una variación o una comparación con las crisis: «+0,1 puntos», «−0,8 puntos», «+2,7 %», «−1,0 puntos* frente a justo antes de la crisis de 2008». Junto a la cifra no se escribe «más» ni «menos». Si la diferencia redondeada es 0,0, se escribe «Igual» en lugar de la cifra, con las marcas de siempre: «Igual* que hace un año», «Igual* que justo antes de la crisis de 2008». La cifra principal de una tarjeta es siempre un número: si es una variación de 0,0 %, «0,0 %», sin signo. Los titulares y las frases que manda la API (4.3 y 4.4), y la frase de la ficha que solo oye el lector de pantalla (§5.2), dicen la dirección con palabras y sin signo. Un nivel solo lleva signo si es negativo: «−1,1». No hay triángulos ni otros símbolos de dirección. 2026-12-30. **Decide: Pablo.** |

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

**Las crisis** se nombran por un solo año: 2008, 2012 y 2020. El nombre llega de la API; sus fechas están en la [especificación del cuadro, §6](../datos/especificacion-cuadro.md#6-episodios-de-referencia), y «Ver los datos del gráfico» dice de cuándo a cuándo va cada una: «2012: de enero de 2011 a junio de 2013». 2026-12-30. **Decide: Pablo.**

## 3. Navegación

Seis pestañas, en este orden: **Portada**, **Indicadores**, **Dónde estamos**, **Radiografía**, **Cara a cara** y **Metodología**. «Dónde estamos» sustituye a «Hoy frente a las crisis», que sigue siendo el nombre de un bloque de la ficha (§5.2). 2027-01-01. **Decide: Pablo.** Cada pantalla tiene su propia dirección, para poder enlazarla y volver atrás. Una pestaña no se publica hasta que tiene contenido.

**Barra de navegación, la misma en todas las páginas.** 2026-12-28. **Decide: Pablo.**

- La marca (§8) va arriba, sola, en su franja. Las páginas van debajo, a la izquierda, a 15 px, sobre el degradado de la cabecera y con una línea fina debajo de lado a lado. Igual en móvil. 2026-12-30. **Decide: Pablo.**
- La página actual va en negrita y subrayada en azul, y también se marca para el lector de pantalla (`aria-current`). En una ficha se marca «Indicadores», la sección en la que está. La ficha ya usa el ancho, los títulos y el recuadro del estilo común (§8).

- **Si las pestañas no caben,** la barra se desplaza dentro de su franja, sin desbordar la página, y la pestaña actual queda a la vista. 2027-01-02. **Decide: Pablo.**
- **Borde difuminado, en todas las páginas.** Cuando quedan pestañas fuera de la vista por un lado, ese lado se desvanece hacia el fondo. Al llegar al final, ese lado deja de desvanecerse. Si caben todas, no hay difuminado. La pestaña actual, al llegar a la página, y la que recibe el foco del teclado se leen enteras. Si alguien desplaza la barra a mano, la actual puede quedar fuera. 2027-01-02. **Decide: Pablo.**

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
- `/cara-a-cara` enfrenta dos indicadores, que van en la dirección: `?arriba=tasa-de-paro&abajo=confianza-del-consumidor` (§11). 2027-01-02. **Decide: Pablo.**
- `/indicadores` reúne los 15 indicadores, por bloques (§4.6). 2026-12-30. **Decide: Pablo.**
- Los grupos del paro van en `?grupo=`: `hombres`, `mujeres` o `menores-de-25`. Total no lleva parámetro, y un grupo desconocido muestra Total.
- `/donde-estamos` es Dónde estamos (§10). El momento va en `?momento=`: `2008`, `2012` o `2020`. Hoy no lleva parámetro, y un momento desconocido muestra Hoy. Al cambiar de momento no se pierden ni el foco ni la posición. 2027-01-02. **Decide: Pablo.**
- `/radiografia` es Radiografía (§12). No lleva parámetros. 2027-01-02. **Decide: Pablo.**
- Una dirección que no existe muestra «Página no encontrada», con un enlace a los indicadores.
- Cada página cambia el título de la pestaña del navegador. Al pasar a otra página, el foco va a su título, para que lo lea un lector de pantalla. Al cambiar de grupo, o de pareja en Cara a cara, no se pierden ni el foco ni la posición.

## 4. Portada

De arriba abajo:

1. **Cabecera** (salmón con degradado suave): el indicador que abre.
2. **La economía, en seis preguntas** (4.7): si crece, y si hay más paro, inflación, ventas de casas, deuda y ánimo que hace un año. 2027-01-02. **Decide: Pablo.**
3. **Lo que se sale de lo normal:** tres indicadores.
4. **Últimas actualizaciones:** los datos más recientes, sin el que abre la portada. 2026-12-30. **Decide: Pablo.**
5. **Los 15 indicadores, por bloques:** un botón por bloque y, debajo, las tarjetas del elegido (4.5). 2026-12-30. **Decide: Pablo.**

Al final, sobre el fondo del contexto (§8), el contexto: qué significan `*` y `(p)`, qué son las franjas y los puntos, el aviso sobre la referencia de la crisis de 2012 y las fuentes. 2026-12-28. **Decide: Pablo.** En móvil (menos de 640 px) va plegado bajo su título, «Cómo leer estos datos»; en ordenador, abierto. 2026-12-30. **Decide: Pablo.**

**Alto en móvil:** la portada no pasa de 3.900 px a 390 px de ancho, con el bloque que más ocupa abierto y el contexto plegado. Se mide en el caso lleno: tres indicadores en «Lo que se sale de lo normal» y cuatro actualizaciones, cada una de un día distinto y con su titular en dos líneas. 2027-01-02. **Decide: Pablo.** Medido en Chrome el 2027-01-02, con las respuestas más largas de las seis preguntas: 3.864 px.

**Cómo se presenta.** 2026-12-28. **Decide: Pablo.**

- **Título fijo de la página:** «La economía española, hoy». Ya no se ve: lo oye el lector de pantalla y va en la pestaña del navegador. Está aunque falle `GET /front-page`. 2026-12-30. **Decide: Pablo.**
- **Primero se lee el dato y después el gráfico.** Es el criterio de toda la web. 2026-12-28. **Decide: Pablo.**
- **Jerarquía de la cabecera**, de arriba abajo: «Último dato: octubre de 2026, Banco de España», en letra normal y color secundario, con un punto naranja delante, el mismo que marca «hoy» en el gráfico; titular muy grande (60 px en ordenador y 38 px en móvil); la variación que lo acompaña, en una línea y sin recuadro («−0,4 puntos* frente a hace un año»; si es 0,0, «Igual* que hace un año», «que el mes anterior» o «que el trimestre anterior»); y las tres comparaciones. La cabecera reserva el sitio del titular más largo de los 15, para que nada se mueva al cargar. 2026-12-30. **Decide: Pablo.**
- **Comparaciones de la cabecera:** solo la principal de cada indicador, sin barra. Es punto contra punto, salvo en la compraventa de viviendas, que compara medias. Las barras y «¿Y si comparamos medias?» quedan en la ficha: «−0,5 puntos* frente a justo antes de la crisis de 2008» o, si es 0,0, «Igual* que justo antes de la crisis de 2008». «Crisis de 2008» no se parte entre dos líneas. Una fila por crisis, con una línea fina encima: la cifra en la letra de los titulares, a 24 px (19 px en móvil), y el texto a 15 px, en color secundario. 2026-12-30. **Decide: Pablo.**
- **Cuando abre la compraventa de viviendas,** las tres comparaciones son de medias de 12 meses (§5.2), y la variación de encima sigue siendo la del mes. Debajo de las tres, en pequeño y en color secundario: «Comparamos medias de 12 meses, porque las ventas varían mucho de un mes a otro». Con los demás indicadores, esa línea no sale. 2026-12-30. **Decide: Pablo.**
- **La economía, en seis preguntas.** 2027-01-02. **Decide: Pablo.**
  - **Ordenador:** tres por fila, cada una con una línea azul encima. De arriba abajo: la pregunta, a 17 px; la respuesta, en la letra de los titulares, a 46 px; la cifra con su cambio, a 19 px; y el indicador, su periodo y su fuente, a 15 px y en color secundario. Por debajo de 1.120 px de ancho, dos por fila. Entre 640 y 895 px, la respuesta va a 36 px, para que la más larga quepa en una línea. **Propone: Claude. Decide: Pablo, al aprobar el PR.**
  - **Móvil** (menos de 640 px): una por fila, con una línea fina encima. La pregunta, a 16 px, a la izquierda, y la respuesta, a 24 px, a la derecha, en la misma línea; si no caben juntas, la respuesta pasa debajo, entera. Las dos líneas de datos, a 14 px.
  - Todas las respuestas van en azul, también «No»: las preguntas no juzgan (§1 y P7). Sin gráficos.
  - El nombre del indicador es el enlace a su ficha, en el color del texto y sin subrayar, como los demás nombres de la portada.
- **Lo que se sale de lo normal y Últimas actualizaciones** van en paralelo en ordenador, la primera más ancha, y una debajo de otra en móvil. 2026-12-30. **Decide: Pablo.**
- **Lo que se sale de lo normal:** una fila por indicador. A la izquierda, nombre, variación con su plazo, frase de rareza, y periodo y fuente; a la derecha, el gráfico pequeño. En móvil, sin gráfico. Debajo del título: «Los cambios menos habituales en su propia historia. No significa que sean buenos ni malos». 2026-12-30. **Decide: Pablo.**
- **Últimas actualizaciones:** la fecha, una sola vez por día, encima de los titulares de ese día. El orden sigue siendo el de la API, que manda también el dato que abre la portada: la pantalla lo omite, porque ya es el titular. Sin texto debajo del título. 2026-12-30. **Decide: Pablo.**
- **Nombres y titulares de Últimas actualizaciones:** son enlaces en el color del texto y sin subrayar; el subrayado sale al señalarlos y al llegar con el teclado. Vale para todos los nombres de indicador de la portada y de la página Indicadores. 2026-12-30. **Decide: Pablo.**
- **Textos cortos:** «Frente a hace un año», no «Frente al mismo mes del año anterior».
- Se guía con tamaño, peso y espacio, no con más colores.

**Si el titular y las cifras vienen de lecturas distintas.** Cuando han llegado los 15 indicadores se vuelve a pedir `GET /front-page`. Si ha cambiado, se piden los datos una sola vez más y la portada se actualiza en su sitio, sin avisar. Si aun así no cuadran, se corrige al recargar, como dice el [contrato](../api/contrato-indicadores.md#respuesta-de-get-front-page). 2026-12-28. **Decide: Pablo.**

- **Al reintentar `GET /front-page`** se vuelven a leer también los 15 indicadores, y todo cambia a la vez. Mientras tanto, lo que ya se veía sigue a la vista. 2027-01-02. **Decide: Pablo.**
- **Una pregunta nunca se mezcla con una cifra de otra lectura:** si su indicador falla al releer, dice «No disponible», aunque su tarjeta conserve la cifra que tenía. 2027-01-02. **Decide: Pablo.**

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
- **Lo que se sale de lo normal:** los tres más raros, sin contar el que abre la portada; si empatan, el orden del contrato. Si solo hay dos con percentil, sin contar el que abre, se muestran dos. Con el aviso de que no significa que sean buenos ni malos (§4).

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

Debajo del titular, la variación y las tres comparaciones con antes de cada crisis (punto contra punto; en la compraventa de viviendas, medias de 12 meses), y a la derecha el gráfico del **nivel** con las crisis marcadas.

### 4.5 Los 15 indicadores, por bloques

**Seis botones**, uno por bloque, en el orden del cuadro. Al entrar está elegido el primero, Actividad. Al pulsar otro, cambian las tarjetas de debajo. El lector de pantalla oye qué botón está elegido, y todo se usa con teclado. Al final, un enlace a la página Indicadores: «Ver todos en una página». 2026-12-30. **Decide: Pablo.**

La elección no va en la dirección ni se recuerda al volver: siempre se entra por Actividad. 2026-12-30. **Decide: Pablo.**

- **Los indicadores de las seis preguntas también salen en su bloque,** aunque se repitan: así cada bloque está completo. 2027-01-02. **Decide: Pablo.**
- **Un bloque con pocos indicadores deja hueco a la derecha.** Las tarjetas no se ensanchan ni se juntan bloques. 2026-12-30. **Decide: Pablo.**
- **Si falla un indicador,** su tarjeta lo dice y las demás se siguen viendo (P10).

Está pensado para crecer: un indicador nuevo entra en su bloque y la portada no se alarga.

**Tarjeta en la portada:** nombre, cifra, unidad, variación, periodo y fuente (P2), y gráfico pequeño del nivel desde 2000, sin «Qué mide». 2026-12-30. **Decide: Pablo.**

**Tarjeta en la página Indicadores (4.6):** la misma, con «Qué mide» en ordenador. Las fechas de actualización y de descarga no van en las tarjetas, sino en la ficha (§5). 2026-12-28. **Decide: Pablo.**

**En móvil, formato compacto:** el gráfico al lado del texto y sin «Qué mide». 2026-12-28. **Decide: Pablo.**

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

Qué variación acompaña a la cifra principal: si es el nivel, la anual, o la corta si el indicador no lleva anual; si es la variación anual, la corta. Si es 0,0: «Igual* que hace un mes», «que hace un trimestre» o «que hace un año» (P15), también en «Lo que se sale de lo normal». 2026-12-30. **Decide: Pablo.**

### 4.6 Página Indicadores

Los 15 a la vez, para quien los quiera ver juntos. Se mantiene sencilla: reutiliza las tarjetas y no se le dedica un diseño propio. 2026-12-30. **Decide: Pablo.**

- **El número de indicadores** que aparece en los títulos («Los 15 indicadores») sale de contar los que hay, no se escribe a mano. 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- **El título de la página y el de la pestaña del navegador** pasan a ser «Los 15 indicadores». En la navegación sigue siendo «Indicadores». 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- **Cabecera:** el título «Los 15 indicadores» y, debajo, un enlace a cada bloque de la página.
- **Cuerpo:** los seis bloques, en el orden del cuadro, cada uno con su título y sus tarjetas (4.5). En ordenador, cuatro tarjetas por fila.
- **Al final,** el mismo contexto que la portada.

### 4.7 Preguntas de la portada

Seis preguntas sobre el último año, cada una con una respuesta corta. 2027-01-01. **Decide: Pablo.**

| Pregunta | Indicador | Qué mira |
|---|---|---|
| ¿Crece la economía? | PIB | La variación anual publicada |
| ¿Hay más paro? | Tasa de paro | El nivel |
| ¿Hay más inflación? | Inflación | El nivel, que ya es la subida de los precios en un año |
| ¿Se venden más casas? | Compraventa de viviendas | El nivel: un mes con el mismo mes del año anterior, no medias |
| ¿Pesa más la deuda de las familias? | Deuda de los hogares | El nivel, en % del PIB |
| ¿Están más animadas las familias? | Confianza del consumidor | El nivel |

**La del PIB** se responde con la variación anual, redondeada como se ve: más de 0, «Sí»; menos de 0, «No»; 0,0, «No, sigue igual». Si falta, «Sin dato».

**Las demás** comparan el último periodo con el mismo de un año antes. Se aplica la primera regla que se cumpla:

1. Falta alguno de los dos datos: «Sin dato». Si el último periodo está vacío, no se retrocede al anterior.
2. La variación, redondeada como se muestra, es 0: «Igual». Manda lo que se ve, aunque la posición cambie.
3. La posición cambia 5 puntos o menos: «Casi igual». La posición es el porcentaje de los demás periodos desde 2000 estrictamente menores (R11), con los valores exactos.
4. Sube: «Sí». Baja: «No».

- **No juzgan:** dicen si algo sube o baja, no si es bueno o malo.
- **La deuda:** se pregunta si pesa más, no si las familias deben más. Baja en % del PIB mientras la financiación a los hogares crece: en euros deben más.
- **La inflación:** se pregunta si hay más inflación, no si suben más los precios, para que valga también con inflación negativa. De −1,1 % a −0,1 % hay más inflación, aunque los precios bajen.
- **Un indicador que no se puede calcular** se queda sin pregunta, y las demás salen igual.
- **Datos de 2000:** un año antes no hay posición, porque la historia empieza ese año (R5). Sería «Sin dato». Hoy no ocurre.

**En pantalla.** 2027-01-02. **Decide: Pablo.**

- **Título:** «La economía, en seis preguntas». El número sale de las preguntas que llegan, en palabras: «en cinco preguntas», «en una pregunta». Mientras carga dice seis; si falla `GET /front-page`, «La economía, en preguntas». Sin ninguna pregunta, la sección no sale.
- **La pregunta y la respuesta,** tal como llegan y en el orden de la API (P12).
- **Primera línea:** la cifra de la tarjeta (4.5), en negrita, y el cambio en un año (`yearly_change`, con P15), con las marcas de P3 y P4: «10,3 %, +0,1 puntos* en un año» o, si es 0,0, «−1,1, igual* que hace un año».
  - En el PIB, la cifra ya es su variación anual, y no lleva otro cambio detrás: «+2,7 % (p) en un año».
  - Si el indicador no tiene variación anual (la inflación), el valor de un año antes, `year_before`: «4,1 %; hace un año, 3,2 %».
  - En la compraventa de viviendas, el dato del mes, no la media.
  - La unidad se reduce al «%». La única excepción es la deuda: «41,9 % del PIB».
  - Si falta el cambio o el valor de un año antes, esa parte no sale. Si falta el último dato, solo «Sin dato», con su periodo en la línea siguiente.
- **Segunda línea:** nombre del indicador, periodo y fuente: «PIB, tercer trimestre de 2026, Eurostat».
- **Carga:** el sitio de las seis está reservado, con las respuestas más largas que puede tener cada una. Si llegan menos de seis, que es raro, lo de debajo sube.
- **Fallo:** si falla `GET /front-page`, lo dice la sección, con «Reintentar». Si falla el indicador de una pregunta, se ven la pregunta y la respuesta y, en lugar de las dos líneas, «No disponible», con «Reintentar». Al reintentar, el foco queda en el título de la sección o en la pregunta.

## 5. Ficha de un indicador

La misma para los 15, en tres partes y cuatro fondos: la segunda tiene dos, el de la página y el de los bloques. Primero se lee el dato y después el gráfico. 2026-12-30. **Decide: Pablo.**

1. **Salmón, el dato.** Bloque, nombre y selector, a todo el ancho. Debajo, a la izquierda: punto naranja y periodo en letra normal (§8), cifra muy grande (104 px en ordenador y 80 px en móvil), unidad en pequeño, variaciones que lleve en sus recuadros (§8) y posición en su historia («Ha sido más bajo en el {percentil} % de los {meses/trimestres} desde {año}»). A la derecha, el gráfico grande del nivel, con las crisis, un círculo en la referencia de cada una y el último dato junto a su punto. La variación anual se llama «Frente a hace un año». 2026-12-28. **Decide: Pablo.**
2. **Las comparaciones.** Sobre el fondo de la página, **«Hoy frente a las crisis»** (§5.2) y, debajo, sobre el de los bloques, **«Compara con otro momento»** (§5.4). 2026-12-30. **Decide: Pablo.**
3. **Fondo del contexto, cómo leerlo.** 2026-12-28. **Decide: Pablo.**
   - **«Cómo leer este dato»:** qué mide, con el nombre técnico si lo hay; ajuste; aviso propio, con su título (§5.3); y significado de la bandera del último dato (P5).
   - **«¿Y si comparamos medias?»** (§5.2). En la compraventa de viviendas no sale: allí ya se comparan medias. 2026-12-30. **Decide: Pablo.**
   - **«Qué datos hemos usado»:** fuente con su enlace, serie, fecha de actualización de la fuente (si la publica) y fecha de descarga; «Ver los datos del gráfico», plegado, con las crisis señaladas, los avisos sobre los datos y la tabla; y las notas de `*` y de `(p)`, esta solo si toca. Una fecha no se parte entre dos líneas.

**En móvil:** la cifra va antes que el gráfico, las variaciones van en paralelo si caben, la fuente es una nota pequeña con todo seguido y las medias van plegadas. «Compara con otro momento» también va plegado. La ficha del paro no pasa de 3.100 px de alto a 390 px, con las dos partes plegadas. 2026-12-30. **Decide: Pablo.**

**Nada se mueve al cargar:** la ficha reserva el sitio de la cifra, de los recuadros, del gráfico y de «Compara con otro momento». 2026-12-30. **Decide: Pablo.**

### 5.1 Selector de grupo (solo la tasa de paro)

- Cuatro opciones: **Total**, **Hombres**, **Mujeres** y **Menores de 25**. Por defecto, Total.
- Cada botón lleva su último dato, para comparar sin cambiar de grupo. Van en 2 × 2 en móvil y mientras no quepan en una fila. 2026-12-28. **Decide: Pablo.**
- Al elegir, cambia toda la ficha: dato, variaciones, gráfico y comparaciones.
- El grupo elegido va en la dirección, para poder enlazarlo.
- La escala del gráfico de menores de 25 es distinta, y se avisa.
- Si falla un grupo, los otros siguen funcionando.

### 5.2 Comparación con las crisis

- **Una fila por crisis:** su nombre y la fecha de su referencia («Junio de 2008», «2.º trimestre de 2008»), la distancia y la diferencia en grande, «−0,5 puntos*», con «frente a justo antes de la crisis» debajo. 2026-12-30. **Decide: Pablo.**
- **La distancia:** una línea del mínimo al máximo desde el inicio de la historia, la misma escala en las tres. Una marca vertical naranja en «Hoy», otra igual, azul, en «Entonces», y una barra entre las dos, con degradado: naranja en el extremo de «Hoy» y azul en el de «Entonces». Sin círculos ni nada que parezca un control que se arrastra: las barras no se mueven. 2026-12-30. **Decide: Pablo.** El texto de «Hoy» va encima de la línea y el de «Entonces», debajo, para que dos valores casi iguales no se pisen; en el mínimo y en el máximo, el texto no se sale. 2026-12-28. **Decide: Pablo.**
- **Texto que lo explica,** bajo el título: «La barra es la distancia entre el dato de hoy (marca naranja) y el de justo antes de cada crisis (marca azul). Más a la derecha, un dato más alto». 2026-12-30. **Decide: Pablo.**
- **Es un dibujo:** se oculta al lector de pantalla, que oye en una sola frase la crisis, los dos valores y la diferencia, esta con palabras: «1,0 puntos menos* que justo antes de la crisis». El frontend no calcula: solo coloca en la línea los valores que envía la API. 2026-12-28. **Decide: Pablo.**
- **Textos,** según la diferencia redondeada: «+{diferencia}*», «−{diferencia}*» o «Igual*», este con «que justo antes de la crisis» debajo (P15). Si falta: «Sin dato», sin barra, y con la marca del valor que sí haya. 2026-12-30. **Decide: Pablo.**
- **Al final,** el mínimo y el máximo de la escala, y el aviso fijo: «La referencia de la crisis de 2012 ya estaba afectada por la crisis de 2008». 2026-12-30. **Decide: Pablo.**
- **Media contra media,** aparte, en «¿Y si comparamos medias?»: la de los últimos 12 meses con la de los 12 meses hasta justo antes de cada crisis (4 trimestres si es trimestral, y el texto habla de trimestres). La diferencia, con su signo o «Igual*» (P15). 2026-12-30. **Decide: Pablo.**
- Se muestran las dos porque pueden no coincidir: con el paro y 2008, el punto sale negativo y la media, positiva.
- **Compraventa de viviendas: medias de 12 meses.** Sus ventas varían mucho de un mes a otro y la serie no está desestacionalizada. 2026-12-30. **Decide: Pablo.**
  - Todas sus comparaciones usan la media de los 12 meses que terminan en cada fecha: las de las crisis, las de «Compara con otro momento» y las de la cabecera de la portada. Lo dice la API en `comparison_basis`: la pantalla no lo decide por el nombre del indicador.
  - Bajo el título: «Las ventas varían mucho de un mes a otro, así que comparamos medias de 12 meses. La media tarda en notar los cambios: lo último está arriba, en “Frente a hace un año”».
  - La marca naranja dice «Últimos 12 meses», no «Hoy». La fecha de cada fila dice «12 meses hasta junio de 2008». 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
  - La escala va de la media más baja a la más alta (`minimum` y `maximum` de `GET /indicators/{id}/moments`), y la nota lo dice. En los demás indicadores, la escala no cambia y no depende de esa petición. 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
  - Mientras llega esa escala, la diferencia ya se ve y el sitio de la barra y de la nota está reservado, para que nada se mueva. Si la petición falla, los dos valores salen escritos, sin barra, y la nota dice que falta la escala. 2026-12-30. **Decide: Pablo.**
  - Debajo del aviso de las medias, el texto de las barras es: «La barra es la distancia entre la media de los últimos 12 meses (marca naranja) y la de los 12 meses hasta justo antes de cada crisis (marca azul). Más a la derecha, una media más alta». 2026-12-30. **Decide: Pablo.**
  - Las medias llevan asterisco (P3): en las barras, en el mínimo y el máximo de la escala y en la frase del récord de «Compara con otro momento». 2027-01-02. **Decide: Pablo.**
  - La cifra grande, su variación anual y el gráfico siguen siendo los del mes.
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
| Compraventa de viviendas | Datos desde 2007 | Los datos empiezan en 2007. La serie no está desestacionalizada: por eso la variación es frente al mismo mes del año anterior, y las demás comparaciones usan medias de 12 meses. |
| Bono a 10 años | El bono en 2011 y 2012 | En 2011 y 2012 reflejó la crisis de deuda (la prima de riesgo), más que adelantarse a ella. |
| Inflación | Qué dice la variación | Es la subida de los precios en un año. La variación compara esa cifra con la del mes anterior; no es lo que subieron los precios en el mes. |

Los otros ocho no llevan aviso propio: el §9 no recoge ninguno. Textos validados: 2026-12-28; el de la compraventa de viviendas, 2026-12-30. **Decide: Pablo.**

### 5.4 Compara con otro momento

En las 15 fichas y en los grupos del paro. Los datos llegan ya calculados de `GET /indicators/{id}/moments` ([contrato](../api/contrato-indicadores.md)): la pantalla solo busca en la lista el periodo elegido (P1). 2026-12-30. **Decide: Pablo.**

- **Dónde:** debajo de las tres crisis, sobre el fondo de los bloques (§8), con una fila igual que las suyas y **la misma escala**. En ordenador, abierto; en móvil (menos de 640 px), plegado bajo su título. 2026-12-30. **Decide: Pablo.**
- **Se elige** el mes y el año, o el trimestre y el año en las series trimestrales, con dos desplegables normales del navegador. Al entrar sale hace un año. 2026-12-30. **Decide: Pablo.**
- **Botones «El más alto» y «El más bajo»:** eligen el periodo que da la API en `highest` y `lowest`, y los desplegables cambian a esa fecha. 2026-12-30. **Decide: Pablo.**
- **Si el récord es el dato actual,** no se compara hoy con hoy: en lugar de la fila sale «Hoy es el dato más alto desde 2000» o «más bajo»; en la compraventa, «La media de los últimos 12 meses es la más alta desde 2007» o «la más baja». El año es el del primer dato que se compara. Los desplegables no cambian, y al elegir una fecha vuelve la fila. 2026-12-30. **Decide: Pablo.**
- **Debajo de esa frase,** en texto secundario, el periodo y el valor actuales con su unidad: «3.er trimestre de 2026: 359.294 millones de euros», «Octubre de 2026: 10,3 % de la población activa» o, en la compraventa, «12 meses hasta octubre de 2026: 56.427 viviendas al mes de media*». El lector de pantalla también la oye. El alto reservado no cambia. 2026-12-30. **Decide: Pablo.**
  - La unidad va en su forma corta. Si la de la API es larga o no se lee como una frase, la de la tabla del §4.4: «millones de euros», «índice 103,6 (2021 = 100)», «puntos», «% anual» y «% de la renta». Las demás, como llegan de la API. 2026-12-30. **Decide: Pablo.**
- **La fila:** el periodo elegido («Febrero de 2013») y debajo «El momento que has elegido»; la barra; y la diferencia en grande con «frente a febrero de 2013» debajo o, si es 0,0, «Igual*» con «que en febrero de 2013» (P15). En la compraventa, «12 meses hasta febrero de 2013». 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- **Trimestres:** «frente al 2.º trimestre de 2013» o, si es 0,0, «que en el 2.º trimestre de 2013». **En la compraventa:** «frente a los 12 meses hasta febrero de 2013» o «que en los 12 meses hasta febrero de 2013». 2026-12-30. **Decide: Pablo.**
- **Fechas que se pueden elegir:** solo las de la lista de la API. Al cambiar de año, si ese mes no existe, se pasa al más cercano que sí exista. Un periodo sin valor se puede elegir y dice «Sin dato», sin barra. 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- **Al cambiar de grupo** en el paro se mantiene la fecha elegida, y en móvil, si estaba desplegado. 2026-12-30. **Decide: Pablo.** La elección no va en la dirección ni se recuerda al volver. 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- **Casos límite.** Si la API no da récords, no salen los dos botones. Si hace un año no está en la lista, al entrar sale el periodo más cercano. Si se ve la frase del récord y se cambia de grupo, vuelve la fila, con la fecha de los desplegables. 2026-12-30. **Decide: Pablo.**
- **Lector de pantalla:** la fila es un dibujo, como las de las crisis. Al elegir una fecha se oye, sin mover el foco, una frase con el periodo, los dos valores y la diferencia con palabras. 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- **Carga y fallo:** se pide después de los datos de la ficha. Mientras llega, el sitio está reservado; si falla, lo dice esa parte, con «Reintentar», y el resto de la ficha sigue (P10). 2026-12-30. **Propone: tutor. Decide: Pablo, al aprobar el PR.**

## 6. Qué le falta a la API

Nada pendiente para la portada ni para la ficha. La comparación con otro momento (§5.4) entró el 2026-12-30. Todo han sido campos o respuestas nuevas: no rompe nada.

**Ya en el [contrato](../api/contrato-indicadores.md), para la ficha** (2026-12-28):

- Mínimo y máximo de la historia, para la barra.
- Periodo de cada punto de referencia de las comparaciones, para situar los círculos en el gráfico.
- «Qué mide» y nombre técnico (P12). Los desgloses del paro llevan el «Qué mide» de la tasa de paro. **Decide: Pablo.**

**Ya en el contrato, para la portada** (`GET /front-page`, 2026-12-28):

- Fecha de primera captura del último periodo, en las últimas actualizaciones.
- Qué indicador abre la portada, cuáles se salen de lo normal (con la variación que lo decide) y las últimas actualizaciones.
- Los textos: titular y frase de rareza (P12).
- Las seis preguntas del último año, con su respuesta y el dato de un año antes (4.7). 2027-01-01. **Decide: Pablo.**
- Solo dice qué indicadores salen y con qué textos. Sus demás datos se piden a `GET /indicators/{id}`. 2026-12-28. **Decide: Pablo.**

## 7. Efecto conocido al empezar

La base se cargó el 2026-12-23, así que es de esperar que casi todos los datos tengan esa fecha de primera captura (sin comprobar en producción). Hasta que lleguen periodos nuevos, todos empatan y, por la regla 4.1, abriría la inflación, el más raro de los tres prioritarios. Se corrige solo con los siguientes datos.

## 8. Identidad visual

| Uso | Valor |
|---|---|
| Texto principal, también en los gráficos | `#1D3A66` |
| Nombre de la web, y nada más | `#1C1A1E` |
| Texto secundario | `#5C4B47` |
| Azul: líneas de los gráficos, títulos de bloque, enlaces y botones | `#1D3A66` |
| Dato de hoy | `#C2390E` |
| Extremo de «Hoy» en la barra de distancia | `#F0A27F` |
| Fondo de la página y de los botones sin pulsar | `#FFF8F2` |
| Círculos de los gráficos y texto de los botones azules | `#FFFFFF` |
| Cabecera | Degradado a 105°: `#FFF1E6` (0 %), `#FCDDCA` (42 %), `#F5B795` (100 %) |
| Franja del título | `#F5B390` |
| Fondo de «Los 15 indicadores, por bloques» en la portada y de «Compara con otro momento» en la ficha | `#FDEFE5` |
| Fondo del contexto (notas, lectura y fuentes) | `#F4E4D8` |
| Mal, o empeoran, en Dónde estamos | `#8A5A0A` |
| Fondos de bien y de mal en Dónde estamos | `#EFF0F2` y `#FAEEDB` |
| Grados de Radiografía, del 1, «Muy mal», al 6, «Muy bien» | `#8A5A0A`, `#C08A2B`, `#EBD3A0`, `#C3CEDD`, `#6F87AB` y `#1D3A66` |
| Franja «Casi igual» del mapa, sobre esos dos fondos | `rgba(255, 255, 255, .55)` |
| Recuadros sobre la cabecera | `rgba(255, 255, 255, .62)` |
| Franjas de crisis | `#F9DDCD` sobre los fondos claros; `rgba(178, 58, 22, .17)` sobre la cabecera |
| Líneas finas | `#E6DAD3` sobre la página y los bloques; `rgba(140, 62, 32, .28)` sobre la cabecera; `#DCC6B8` sobre el contexto |

Colores: 2026-12-30. **Decide: Pablo.** Los del ocre y los fondos de Dónde estamos: 2027-01-02. **Decide: Pablo.** La franja «Casi igual»: 2027-01-02. **Propone: Claude. Decide: Pablo, al aprobar el PR.**

- **Contraste.** Los textos, 4,5 como mínimo sobre cada fondo donde aparecen (P9). Las líneas de datos, los puntos y los bordes de los botones, 3. Las líneas finas y el extremo claro de la barra de distancia son decoración: no llegan a 3 y no se les pide. 2026-12-30. **Decide: Pablo.**
- **Excepción: tres grados de Radiografía** no llegan a 3 sobre el fondo de la página: el 2 (2,89), el 3 (1,39) y el 4 (1,51). Se admite porque el color no es la única señal: cada muestra, cada fila y cada cuadro de «Hoy» llevan un contorno fino, del color del texto secundario, y el estado de hoy va escrito. 2027-01-02. **Decide: Pablo.**
- **Tres letras, cada una con su trabajo.** Para que haya saltos en la vista, dos textos con funciones distintas no comparten letra, tamaño y peso. 2026-12-30. **Decide: Pablo.**

| Letra | Para qué | Cómo |
|---|---|---|
| Gloock | Solo el nombre de la web | Un único peso. No se usa en ningún otro sitio |
| STIX Two Text | Titulares, títulos de sección, cifras grandes, respuestas de las preguntas de la portada, diferencias y los titulares de Últimas actualizaciones | Seminegrita; en Últimas actualizaciones, normal |
| STIX Two Text cursiva | Las frases que explican: la de rareza, «Qué mide» y la posición en la historia de la ficha | Normal |
| Libre Franklin | Todo lo demás: nombres de indicador, variaciones, unidades, periodos, fuentes, botones y notas | Negrita (700) solo en las variaciones, en las cifras dentro de un botón o de una frase (no en las frases en cursiva), en los títulos pequeños del contexto y en la página actual de la navegación; nombres de indicador y de crisis, y las preguntas de la portada, en 600; el resto, normal. En las preguntas de la portada, al revés que en las variaciones: la negrita es solo de la cifra, y el cambio y el nombre del indicador van en normal (2027-01-02, **Decide: Pablo**) |

**Precisiones.** 2026-12-30. **Decide: Pablo.**

- La posición en la historia va entera en cursiva, sin negrita en la cifra.
- La variación de «Lo que se sale de lo normal» va en Libre Franklin 700, con el mismo tamaño que tenía (28 px).
- El nombre del indicador, cuando es el título de su ficha, va en STIX Two Text.
- Pasan a normal: la fecha de Últimas actualizaciones, el bloque sobre el título de la ficha, los nombres de los avisos de la fuente y la cabecera de la tabla de datos.
- Siguen en negrita: el último dato junto a su punto en el gráfico, el recuadro que sale al señalarlo y los mensajes de error.

- **Las letras se sirven desde nuestra web**, no desde Google: ninguna visita se comunica a un tercero.
- Un solo modo, claro.

**Estilo común a todas las páginas.** Se define una sola vez. 2026-12-28. **Decide: Pablo.**

- **Marca:** «Observador de coyuntura» en Gloock, con un punto naranja dentro de la O, sin otro dibujo. El nombre empieza en el margen de la página. 2026-12-30. **Decide: Pablo.** Va sobre su propia franja de color (`#F5B390`), de lado a lado y un poco más intensa que la cabecera. En ordenador, en una línea y a 70 px (56 px entre 896 y 1.119 px de ancho). Por debajo de 896 px, en dos líneas y a 38 px (32 px por debajo de 360 px). 2026-12-30. **Decide: Pablo.** En dos líneas se parte siempre así: «Observador / de coyuntura». 2026-12-30. **Decide: Pablo.** En dos líneas, y solo entonces, las dos terminan en el mismo punto por la derecha: «Observador» va a 1,122 veces el tamaño de «de coyuntura» (unos 42,6 px junto a 38 y 35,9 px junto a 32), que es lo que mide de más «de coyuntura» en Gloock 5.3.1, hasta el borde visible de las letras. El punto crece con «Observador». 2026-12-30. **Decide: Pablo.** El naranja de la marca significa «hoy», igual que en los gráficos. El lector de pantalla solo oye el nombre.
- **Punto de la marca:** diámetro de 0,27em, con el centro a 0,439em del inicio de la O y a 0,376em sobre la línea base (medidas de Gloock 5.3.1). No toca el trazo. No aparece hasta que Gloock ha cargado; si falla, queda el nombre sin punto. 2026-12-30. **Decide: Pablo.**
- **Icono de la pestaña:** la O de Gloock con el punto dentro, sobre un cuadro salmón claro para que se vea igual en pestañas claras y oscuras. 2026-12-30. **Decide: Pablo.**
- **Ancho del contenido:** 1.216 px, con 32 px de margen a cada lado; 16 px en móvil.
- **Títulos de sección:** 36 px, y 30 px en el contexto. En móvil, 28 px. En la ficha, «Compara con otro momento», «¿Y si comparamos medias?» y «Qué datos hemos usado» van a 24 px (22 px en móvil). 2026-12-30. **Decide: Pablo.**
- **Variación sobre la cabecera de la ficha:** recuadro blanco translúcido, plazo en pequeño y cifra a 22 px (entre 17 y 22 px, para que quepan dos en paralelo), con su signo o «Igual*» (P15) y sin símbolos. Solo en la ficha. 2026-12-30. **Decide: Pablo.**
- **Gráfico grande:** el último dato, escrito a la derecha de su punto, con sitio reservado para cifras largas. Si los años del eje no caben, se escribe uno de cada dos o tres.

- **Portada y ficha, cuatro fondos, en este orden:** salmón en degradado (el dato), el de la página (cuerpo), el de los bloques (en la portada, los 15 indicadores; en la ficha, «Compara con otro momento») y el del contexto. 2026-12-30. **Decide: Pablo.**
- **Naranja, en toda la web:** solo para «hoy». Como marca, en cualquier fondo. Como texto, solo en la etiqueta de «Hoy» de las barras de la ficha («Últimos 12 meses» en la compraventa), que va sobre el fondo de la página o, en «Compara con otro momento», sobre el de los bloques (contraste de 4,8), con un mínimo de 4,5; nunca sobre la cabecera, el contexto ni la portada. Una prueba lo vigila. 2026-12-30. **Decide: Pablo.**
- **Portada y ficha, espacios:** en ordenador, 72 px arriba y abajo de cada sección (40 px entre las del contexto de la ficha) y 56 px entre columnas. 2026-12-28. **Decide: Pablo.** En móvil, 40 px y una sola columna. 2026-12-28. **Decide: Pablo.** En la portada, en móvil (menos de 640 px), 24 px arriba y abajo de cada sección; la ficha sigue en 40 px. 2026-12-30. **Decide: Pablo.**
- Los colores, las letras y los espacios se definen una vez (*design tokens*) y las piezas los usan por su nombre.

## 9. Pendiente

- **Desplegables de Cara a cara con el teclado (§11),** para el repaso de accesibilidad. En Windows, recorrer un desplegable cerrado con las flechas cambia la pareja a cada paso, y al pasar por el indicador del otro lado los intercambia: cambia también ese lado sin que se haya pedido. Abriendo antes la lista no ocurre. Por ahora se queda así. 2027-01-02. **Decide: Pablo.**
- **Grados de Radiografía en gris (§12),** para el repaso de accesibilidad. «Algo mal» (`#EBD3A0`) y «Algo bien» (`#C3CEDD`) casi no se distinguen sin color: su contraste entre sí es de 1,09, y separan lo que está mal de lo que está bien. 2027-01-02. **Decide: Pablo.**
- Diseño de Metodología.
- Si alguna de esas pantallas llega a mostrar el valor (`value`) de un indicador, antes hay que añadir su bandera a `GET /situation`, para poder marcar los datos provisionales (P4). 2027-01-01. **Decide: Pablo.**
- Comentarios de las personas que han visto el boceto.

**Fuera de este proyecto:** las noticias automáticas. No se reserva hueco ni pestaña.

## 10. Dónde estamos

De un vistazo, qué indicadores están bien o mal y cuáles van a mejor o a peor, hoy y justo antes de cada crisis. Los datos salen de `GET /situation` ([contrato](../api/contrato-indicadores.md#respuesta-de-get-situation)), con las reglas del [§13 de la especificación del cuadro](../datos/especificacion-cuadro.md#13-bien-o-mal-a-mejor-o-a-peor). La pantalla solo coloca y ordena lo que recibe (P1). Salvo donde se indique otra cosa, todo este apartado: 2027-01-02. **Decide: Pablo.**

- **Bien o mal y a mejor o a peor** salen de `is_good` y `trend`, nunca de comparar los números redondeados. Una posición de 50,0 puede ser «mal», y un cambio de 5,0, «a mejor».
- **No se muestra el valor** de ningún indicador (`value`), así que no hacen falta banderas (P4).

### 10.1 Cabecera y botones

- **Cabecera:** el titular (h1) y el resumen del momento, los de la API. Se reserva el sitio del más largo, para que nada se mueva al cambiar. Si no hay titular, el h1 es «Dónde estamos». La pestaña del navegador dice siempre «Dónde estamos».
- **Botones:** «Hoy», «Justo antes de 2008», «Justo antes de 2012» y «Justo antes de 2020», con el año de la etiqueta de la API. Llevan `aria-pressed` y miden 44 px de alto como mínimo.

### 10.2 Mapa, desde 896 px de ancho

- **Vertical:** la posición, de 0 a 100, con una línea en 50. **Horizontal:** el cambio en un año, de −100 a 100, con el 0 en el centro. Una franja más clara, de −5 a 5, es «Casi igual».
- **Fondo:** azul muy claro arriba y ocre muy claro abajo. En las esquinas: «Bien, pero a peor», «Bien y a mejor», «Mal y a peor» y «Mal, pero a mejor».
- **Ejes:** «↑ Mejor que de costumbre», «↓ Peor que de costumbre», «← Ha ido a peor en un año», «Casi igual» y «Ha ido a mejor en un año →».
- **Cada indicador:** un punto de 16 px y, al lado, su nombre completo, enlazado a su ficha. Los dos, en azul si está bien y en ocre si está mal.
- **Dónde va cada nombre.** Ninguno pisa otro nombre, un punto, una esquina ni se sale. Se prueba primero a la derecha del punto, luego a la izquierda y después más arriba o más abajo. Se evita que la línea de 50 lo tache. Si queda lejos, o si podría parecer el nombre de otro punto, se aparta y una línea fina lo une al suyo.
- **Los nombres esperan a su letra,** porque hay que medirlos. Si tarda más de 3 segundos, salen con la letra de reserva y un 8 % más de sitio, y ya no se mueven. 2027-01-02. **Propone: Claude. Decide: Pablo, al aprobar el PR.**
- **Lector de pantalla:** se oculta el dibujo, no los nombres. Los nombres son la lista que se oye, en el orden de la API: «PIB: mal, a mejor». Cada indicador se oye una sola vez, y el foco del teclado se ve.

### 10.3 Lista, por debajo de 896 px

- **Tres grupos** con su recuento de la API: «Han ido a mejor (2)», «Casi igual que hace un año (5)» y «Han ido a peor (4)». Dentro, de mejor a peor posición. Si no hay nadie, «Ninguno».
- **Cada fila:** el nombre, «bien» o «mal», y una barra de 0 a 100, mitad ocre claro y mitad azul claro, con un punto en la posición y una línea hasta la de hace un año.
- **Encima:** «← Peor que de costumbre», «Mejor →» y «El punto es el momento elegido; la línea, lo que se ha movido en un año».

### 10.4 Lo que falta

- **Sin posición:** fuera del mapa y de la lista; debajo, «Sin dato: PIB».
- **Con posición, pero sin tendencia:** igual, con «Sin comparación con hace un año: PIB, bien» o «mal».
- **Falta un indicador entero en la respuesta:** salen los demás, y los textos dicen 10.
- **Carga y fallo:** mientras carga, el sitio está reservado. Si falla, el mensaje de siempre, con «Reintentar».

### 10.5 «Cuántos mejoran y cuántos empeoran»

- **Dos líneas desde 2001,** con los recuentos de la API por trimestre: mejoran (azul) y empeoran (ocre). Al final, un último punto, «Hoy», con los recuentos de hoy. Los trimestres sin ninguna tendencia no se dibujan. No cambia con los botones.
- **Franjas** de las tres crisis, que cubren sus trimestres enteros: de medio trimestre antes del punto del primero a medio después del último. **Sin leyenda:** al final de cada línea, «4 empeoran» y «2 mejoran», que no se pisan si coinciden. Con 1, «1 empeora» y «1 mejora»; con 0, «ninguno empeora» y «ninguno mejora».
- **Sin trimestres:** «Sin dato», y el resto sigue.
- **Debajo, siempre:** «De los 11, con la misma regla que el mapa.», con el número de la API. Donde se ve la lista, «que arriba».
- **A continuación, entero o nada:** «A finales de 2007 no mejoraba ninguno y 10 empeoraban; la crisis empezó tres trimestres después. Antes de la de 2020 no hubo una señal clara.» Solo sale si el 2007-Q4 de la API trae 0 que mejoran y 10 que empeoran, y la respuesta tiene 11 indicadores: así no queda viejo si se revisan los datos. Es una excepción a P12. Con el ejemplo ficticio no sale.
- **Es un dibujo:** el lector de pantalla oye los dos recuentos de hoy y el texto, no los trimestres.

### 10.6 «Cómo se lee»

Sobre el fondo del contexto:

- «Bien o mal: comparamos cada indicador con toda su historia desde 2000. Está bien si es mejor que la mitad o más de los demás meses o trimestres. En el paro, los créditos dudosos y el bono, mejor es más bajo; en la inflación, más cerca del 2 %. Del PIB, el consumo, la producción industrial y los bienes de equipo miramos su crecimiento anual.»
- «A mejor o a peor: cuánto ha cambiado esa posición en un año. Si cambia 5 puntos o menos sobre 100, está casi igual.»
- «No salen cuatro: [los de `not_judged`]. No hemos encontrado estudios que aclaren, para España, cuándo son buena o mala señal.»
- «Describe cómo está la economía; no predice.»
- «Datos de Eurostat y del Banco de España. Las posiciones y los recuentos los calculamos nosotros.»
- Plegado, «De qué fecha es cada dato»: el nombre y el periodo de cada indicador en el momento elegido.
- Sin enlace a Metodología hasta que exista esa página.

### 10.7 Medidas

- **Alto en móvil:** menos de 3.000 px a 390 px de ancho. Medido en Chrome el 2027-01-02 con los datos reales: 2.747 px en los cuatro momentos.
- **Sin desbordes** de 320 a 1.440 px.

## 11. Cara a cara

Elegir dos indicadores y ver su historia, uno encima del otro y con las mismas fechas. Compara sin juzgar (§1): ninguna frase de conclusión, ninguna cifra de correlación y nada que diga que algo es bueno o malo. Los datos son los de `GET /indicators/{id}/main-series` ([contrato](../api/contrato-indicadores.md#respuesta-de-get-indicatorsidmain-series)), y solo se piden las dos series elegidas. 2027-01-02. **Decide: Pablo.**

### 11.1 La pareja

- **En la dirección,** con los nombres de las fichas (§3): `/cara-a-cara?arriba=tasa-de-paro&abajo=confianza-del-consumidor`. Sin parámetros, esa misma pareja.
- **Si un valor falta o no existe,** se usa el de la pareja inicial en ese lado. Si los dos quedan iguales, se muestra la pareja inicial completa.
- **Al cambiar de pareja** no se pierden el foco ni la posición, y el botón de volver del navegador recupera la anterior.

### 11.2 Cabecera (salmón)

- **Título:** «Elige dos indicadores y míralos juntos».
- **Dos desplegables** normales del navegador, «Arriba» y «Abajo», con los 15 indicadores agrupados por bloque, sin los desgloses del paro. Si se elige en uno el que ya está en el otro, se intercambian.
- **«O prueba con una de estas»:** «Paro y confianza», «Inflación y bono», «PIB y paro» y «Bono y viviendas». La primera palabra va arriba. Un botón queda marcado solo si coincide la pareja en ese mismo orden.

### 11.3 Los dos gráficos

- **Encima de cada uno:** nombre, que enlaza a su ficha; último dato en grande, con el formato de cifra de las tarjetas (§4.5) y sus marcas; periodo y fuente; y, debajo, `measure_text`. En la compraventa de viviendas, el periodo dice «12 meses hasta octubre de 2026».
- **La unidad** no se repite cuando `measure_text` ya la dice. En la compraventa no la dice, y junto a la cifra va «Número de viviendas».
- **Cada uno con su propia escala vertical,** con el mismo criterio que la ficha: incluye el cero. Nunca las dos series en el mismo gráfico ni dos escalas juntas. Si la escala cruza el cero, su línea se distingue.
- **El eje de fechas es el mismo en los dos:** desde enero de 2000 hasta el periodo más reciente de los dos, con el área de dibujo del mismo ancho. Cada año y cada franja quedan en la misma vertical.
- **Series trimestrales:** el punto de un trimestre va en su último mes, como en el [§13 de la especificación del cuadro](../datos/especificacion-cuadro.md#13-bien-o-mal-a-mejor-o-a-peor). Una franja va del primer mes de su primer trimestre al último mes del último, para que coincida con la de las series mensuales.
- **Las tres franjas de crisis** y el punto naranja del último dato, en los dos. **Excepción al §8:** el valor no se escribe junto al punto, porque ya va en grande encima.
- **Si la historia empieza después de 2000,** «Datos desde 2007» (P14). Un hueco es un hueco: no se une la línea. Si el último dato está vacío, «Sin dato», sin punto naranja y sin retroceder.
- **Al señalar, al tocar o con las flechas del teclado,** el valor y el periodo. Si la cifra la calculamos nosotros, lleva asterisco en todos los periodos; el último lleva también su `(p)`, si toca. La API no envía las banderas de los demás. No se marca la misma fecha en el otro gráfico: entre meses y trimestres no siempre existe.

### 11.4 Carga y fallo

- **Nada se mueve.** El sitio está reservado. Cada cifra sale en cuanto llega, y los dos gráficos se dibujan a la vez, cuando las dos peticiones han respondido o fallado.
- **Al cambiar un indicador,** el gráfico que se queda conserva su eje hasta que llega el nuevo, y entonces cambian los dos una sola vez.
- **Si falla uno,** el otro se ve, y el que falla lleva «Reintentar» (P10).
- **Si se cambia rápido,** se ve siempre el último elegido, aunque otra respuesta llegue más tarde.
- **Lector de pantalla:** cada gráfico dice qué muestra, su último dato y su periodo. El cambio de pareja se anuncia sin mover el foco.

### 11.5 «Cómo se lee» (fondo del contexto)

- «Mismas fechas, escalas distintas. Por eso van uno encima del otro y no en el mismo gráfico: con dos escalas juntas, cualquier pareja puede parecer relacionada.»
- «Que dos indicadores se muevan a la vez no significa que uno cause el otro.»
- «Las franjas son las crisis de 2008, 2012 y 2020, y el punto naranja, el último dato.» Los años, de la API: si fallan los dos indicadores, la frase va sin años.
- Las notas de `*` y de `(p)`, solo si toca.

**Alto en móvil:** no pasa de 1.900 px a 390 px de ancho.

## 12. Radiografía

Una fila por indicador y un color por trimestre desde 2000, para ver de un vistazo cuándo han ido bien o mal. Los datos salen de `GET /situation` ([contrato](../api/contrato-indicadores.md#respuesta-de-get-situation)), con los grados del [§13 de la especificación del cuadro](../datos/especificacion-cuadro.md#grados-y-textos). Los grados son los de la API: no se sacan de la posición (P1), y no se muestran ni la posición ni el valor. Salvo donde se indique otra cosa, todo este apartado: 2027-01-02. **Decide: Pablo.**

### 12.1 Cabecera (salmón)

Son textos fijos, una excepción a P12:

- **Titular (h1):** «Las crisis se ven de un vistazo». La pestaña del navegador dice «Radiografía».
- **Texto:** «Cada fila es un indicador y cada franja, un trimestre desde 2000.»
- **A continuación, entero o nada:** «En 2009, 2011 y 2012 hubo trimestres sin un solo indicador en su mitad buena.» Solo sale si la API lo sigue diciendo: en cada uno de esos tres años hay algún trimestre con `counts.good` 0 y `with_position` 11, y en ningún otro año lo hay. Con el ejemplo ficticio no sale.
- **Al final, hoy,** con `good` y `with_position` de `today.counts`:

| Bien hoy | Tras la frase de los años | Sin ella |
|---|---|---|
| 2 o más | «Hoy son 5 de 11.» | «Hoy, 5 de 11 están en la mitad buena de su historia.» |
| 1 | «Hoy es 1 de 11.» | «Hoy, 1 de 11 está en la mitad buena de su historia.» |
| 0 | «Hoy no hay ninguno.» | «Hoy, ninguno de los 11 está en la mitad buena de su historia.» |
| Ningún indicador tiene posición | «Sin dato.» | «Sin dato.» |

### 12.2 Leyenda

Los seis grados con su texto, de la API (`grades`), y los colores del §8. En móvil, en dos líneas: los tres de mal y los tres de bien.

### 12.3 Filas

- **En el orden de la API.** El nombre, completo, enlaza a su ficha.
- **Una franja por trimestre,** desde 2000-Q1 hasta el último de `quarters`, todas del mismo ancho y sin huecos ni líneas entre ellas. Un grado null se ve como hueco, en el color del fondo.
- **«Hoy»:** un cuadro con el color del grado de `today`, y su `grade_text`. Va separado de la fila, porque puede ser posterior al último trimestre. Sin grado, «Sin dato», sin cuadro.
- **Desde 896 px de ancho:** nombre a la izquierda, fila en el centro y «Hoy» a la derecha. **Por debajo:** nombre a la izquierda y «Hoy» a la derecha, en la misma línea, y la fila debajo, a todo el ancho; encima, «Junto al nombre, cómo está hoy.»

### 12.4 Crisis y años

- **Encima de las filas,** el nombre de cada crisis y una línea que cubre sus trimestres enteros, en el color de texto secundario (P7). Por debajo de 384 px, los nombres van a dos alturas, para que no se pisen.
- **Debajo de las filas,** los años 2000, 2005, 2010, 2015, 2020 y 2025, cada uno en su primer trimestre. Por debajo de 384 px, uno de cada dos.
- **Las crisis, los años y las filas** comparten la misma escala horizontal.

### 12.5 «Cómo se lee» (fondo del contexto)

- «Bien o mal» y «No salen cuatro», los mismos párrafos que en Dónde estamos (§10.6).
- «Hoy es el último dato de cada indicador, que puede ser posterior al último trimestre de la fila.»
- «Datos de Eurostat y del Banco de España. Los grados los calculamos nosotros.»
- Plegado, «De qué fecha es cada dato», el mismo que en Dónde estamos, con los periodos de hoy (P2).
- Sin enlace a Metodología hasta que exista esa página.

### 12.6 Carga, fallo y lector de pantalla

- **Carga y fallo:** mientras carga, el sitio está reservado y nada se mueve. Si falla, el mensaje de siempre, con «Reintentar».
- **Comprobación propia.** Lo que solo usa esta pantalla (`grades`, `grade`, `grade_text` y `quarters[].indicators`) se comprueba aparte. Si está mal, solo Radiografía dice que los datos no están disponibles: Dónde estamos sigue.
- **Sin trimestres:** «Sin dato» en cada fila; «Hoy» y el resto siguen.
- **Falta un indicador entero en la respuesta:** salen los demás, y el texto dice «de 10».
- **Lector de pantalla:** las franjas, las crisis y los años son un dibujo. De cada indicador se oye, una sola vez: «PIB: hoy, algo mal».

### 12.7 Medidas

- **Alto en móvil:** menos de 2.200 px a 390 px de ancho, con el desplegable cerrado. Medido en Chrome el 2027-01-02 con los datos reales: 1.898 px.
- **Sin desbordes** de 320 a 1.440 px.
