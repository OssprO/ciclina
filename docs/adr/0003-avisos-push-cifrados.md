# ADR-0003 · Avisos push con contenido cifrado

**Estado:** aceptada (2026-12-28). Las reglas de envío están en el [ADR-0006](0006-envio-de-avisos.md).

**Contexto.** Con la app cerrada hace falta que el servidor dispare el aviso, pero no debe saber de qué es.

**Decisión.** El cliente calcula la agenda de los próximos 3 ciclos y sube `(fecha y hora, texto cifrado)`. La llave es propia de cada dispositivo y no sale de él. El *service worker* descifra y muestra.

**Consecuencias.**
- El servidor y el servicio push del navegador conocen las horas; de ellas se puede inferir el ritmo del ciclo. Se informa y los avisos empiezan apagados.
- Si no se abre la app por más de 3 ciclos, los avisos se agotan; el último pide abrirla.
- Cada push debe mostrar un aviso; no se envían señuelos.
- En iPhone solo funciona con la app agregada a la pantalla de inicio (iOS 16.4 o posterior).
