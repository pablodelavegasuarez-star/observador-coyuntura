# ADR-015 · Cálculos de `analytics` en Python puro

- **Estado:** aceptada
- **Fecha:** 2026-12-23
- **Decide:** Pablo (bloque 4)
- **Revisar:** si aparecen cálculos complejos (por ejemplo, ajuste estacional) o un volumen de datos mucho mayor.

## Contexto

El módulo `analytics` recibe series y devuelve resultados, sin depender de la base de datos, la API ni la ingesta ([ADR-006](ADR-006-estructura-del-sistema.md)). Calculará las variaciones, los percentiles y los récords de la [especificación del cuadro](../datos/especificacion-cuadro.md). Hay que decidir con qué se escriben esos cálculos.

- **Volumen:** series mensuales y trimestrales. La de la tasa de paro tiene 487 meses.
- **Precisión:** la base de datos guarda los valores como `Decimal`, con las cifras en base 10, igual que las publican las fuentes.

## Opciones consideradas

| Opción | Descripción |
| --- | --- |
| A | **Python puro con `Decimal`**, de la biblioteca estándar |
| B | **pandas**, la librería de análisis de datos más conocida de Python, que calcula en coma flotante (`float64`) |

## Criterios

Los tiempos y las diferencias son del [experimento del 2026-12-23](../experimentos/analytics-python-o-pandas.md), que calculó la variación interanual en puntos porcentuales con las dos opciones.

| Criterio | A · Python puro | B · pandas (columna entera) |
| --- | --- | --- |
| Tiempo con 487 meses | 0,059 ms | 0,084 ms; 0,313 ms con la conversión a `float64` |
| Tiempo con 1.000.000 de filas | 390 ms | 3 ms; 309 ms con la conversión |
| Importar la librería | Nada que importar | 552 ms en cada proceso nuevo; 1.754 ms la primera vez |
| Resultado de la resta | Exacto | Difiere como máximo en 2,84 × 10⁻¹⁵ p. p.; igual al redondear a un decimal |
| Dependencias | Ninguna nueva | pandas, numpy y python-dateutil, más pandas-stubs en desarrollo |
| Medias y percentiles | Los escribimos y probamos nosotros | Ya hechos |

## Decisión

**Opción A: Python puro con `Decimal`**, sin pandas.

Motivos:

1. **Con este volumen es más rápido que pandas.** Vale para 487 meses: con un millón de filas gana pandas, y por poco si se cuenta la conversión. Solo se midió una resta, no los percentiles.
2. **Es exacto en sumas y restas**, que es donde importa al comparar: con coma flotante, dos meses con la misma variación pueden salir distintos, lo que afecta a los empates y a los umbrales. **Las divisiones no siempre son exactas:** en las variaciones en % y en las medias, `Decimal` redondea, por defecto a 28 cifras significativas ([documentación de Python · `decimal`](https://docs.python.org/3.13/library/decimal.html)).
3. **No añade dependencias** que actualizar y vigilar.
4. **Los cálculos son sencillos.**

## Consecuencias

- **Aceptamos:** las medias y los percentiles los escribimos y probamos nosotros.
- **pandas sale del proyecto:** se retiran el código del experimento y el grupo de dependencias `experiments`. Quedan el [documento con los resultados](../experimentos/analytics-python-o-pandas.md) y el código en el historial.
- **Reglas de cálculo:** la definición del percentil y qué hacer cuando falta un dato son reglas del producto y están en la especificación (R11 y R12).
- **Reversible:** `analytics` está aislado del resto, así que cambiar cómo calcula por dentro no obliga a tocar la API ni la ingesta mientras no cambien sus entradas y salidas.
