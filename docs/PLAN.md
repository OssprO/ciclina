# Ciclina — Plan a corto, mediano y largo plazo

**Base:** [`SPEC.md`](SPEC.md) v0.1. Sin fechas: se avanza cuando la etapa anterior está probada.

## Etapa 1 · Corto plazo: el MVP para un grupo pequeño

**Meta:** una usuaria lleva su ciclo en el teléfono y le llegan avisos.
**Fases:** [`PLAN-ETAPA-1.md`](PLAN-ETAPA-1.md).
**Se cierra cuando:** hay al menos 2 ciclos de uso, sin pérdida de datos, y hay una lista de cambios priorizada.

## Etapa 2 · Mediano plazo: abrir al público

| Entregable | Cómo se prueba |
| --- | --- |
| Cambios salidos de la prueba | La lista de la Etapa 1, cerrada o descartada con motivo |
| Reporte PDF para médico (6 y 12 meses), generado en el dispositivo | Una ginecóloga dice que le sirve |
| Estadísticas 6 meses, 1 año y 5 años; muestran coincidencias, sin afirmar causas | Cifras iguales a las calculadas a mano con datos de ejemplo |
| Sección educativa pública, sin cuenta, con fuentes oficiales e infografías propias | Revisada por una ginecóloga; cada artículo cita su fuente |
| Vista de pareja, por invitación y revocable (ADR de intercambio de llaves) | La pareja ve periodo y ventana fértil; nada más |
| Bloqueo con PIN e importación CSV | Pruebas automáticas |
| Aviso de privacidad y términos revisados por abogado | Publicados y versionados |
| Prueba de carga (1,000 usuarias) y de seguridad | Informe sin hallazgos altos abiertos |
| Registro abierto y guía de autoalojamiento | Alguien externo la instala siguiendo solo la guía |

## Etapa 3 · Largo plazo: más etapas de la vida

| Entregable | Nota |
| --- | --- |
| Modo tutora: varios perfiles en una cuenta | El modelo de datos ya lo admite |
| Embarazo, posparto, lactancia, perimenopausia | Cada uno con su spec y revisión médica |
| Temperatura basal y moco en el motor | Solo si hay usuarias que los anoten |
| Donación voluntaria de datos para investigación | Anonimizada en el dispositivo, con consentimiento aparte y revisión ética |
| Otros idiomas y passkeys | |

### Sobre las estadísticas entre usuarias

Con cifrado de extremo a extremo, el servidor **no puede** juntar datos de varias usuarias. Durante la prueba, cada una exporta su archivo y decide si lo comparte. Dos o tres personas sirven para encontrar errores, no para sacar conclusiones clínicas.
