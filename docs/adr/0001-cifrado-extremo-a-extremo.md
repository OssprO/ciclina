# ADR-0001 · Cifrado de extremo a extremo

**Estado:** aceptada (2026-12-28).

**Contexto.** Los datos son de salud sexual y reproductiva. Hay que sincronizar, recuperar la contraseña por correo y abrir la app al público.

**Opciones.** A: solo en el dispositivo. B: cifrado en el dispositivo y sincronizado. C: cifrado de disco y respaldos, legible por el servidor.

**Decisión.** B.

**Consecuencias.**
- El motor de predicción corre en el cliente.
- El correo recupera la cuenta; los registros necesitan además el código de recuperación.
- No hay estadísticas agregadas en el servidor.
- El administrador no puede ayudar a reparar datos.
- Si el servidor entrega código alterado, la protección se rompe. Se dice en el aviso de privacidad.
- El dispositivo guarda los registros locales sin cifrar; la protección local es el bloqueo del teléfono (PIN en la Etapa 2).
- Se usa Argon2id en WebAssembly, que obliga a permitir `wasm-unsafe-eval` en la CSP.
