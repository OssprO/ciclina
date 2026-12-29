# ADR-0002 · Motor del ciclo como paquete puro

**Estado:** aceptada (2026-12-28).

**Decisión.** La predicción vive en `packages/cycle`: sin dependencias, sin reloj, sin E/S. Método de calendario con promedio ponderado y rango de incertidumbre, corregido por pruebas de ovulación. Temperatura y moco se guardan, pero aún no entran en el cálculo.

**Motivo.** El servidor no puede leer los datos; además así se prueba de forma exhaustiva y se puede reutilizar.

**Límite.** El método de calendario no confirma la ovulación. La interfaz siempre dice «estimada».
