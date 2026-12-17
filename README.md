# Inventario de celulares con asesor de IA local (Ollama + Vue 3)

**Actividad 5 — Diseño Web II: «Integración de IA local con Ollama en un proyecto Vue»**
**Estudiante:** Juan David Denker Ortega
**Docente:** Ing. Jared López L.

Aplicación web de control de inventario de una tienda de celulares, con un panel «Asesor» que responde preguntas sobre el inventario usando un modelo de lenguaje que corre **localmente** con Ollama (sin servicios en la nube).

---

## 1. Proyecto base elegido

- **Proyecto base:** **[Inventario-Computacion]**

Sobre esa base se rediseñó la interfaz completa y se desarrolló la integración con Ollama. El proyecto resultante usa Vue 3 (Composition API, `<script setup>`) y Vite, con persistencia del inventario en `localStorage`.

## 2. Modelo de Ollama utilizado

- **Modelo:** **[qwen3.5.0.8b]**
- `llama3.2:latest`]**

Comando para descargarlo:

```bash
ollama pull llama3.2
```

La aplicación no tiene el modelo fijo: lista los modelos instalados mediante `GET /api/tags` y permite elegir uno desde un selector, por lo que también funciona con `qwen2.5` o `deepseek-r1`.

## 3. Instrucciones de ejecución

**Requisitos:** Node.js 18 o superior, npm y Ollama instalado.

1. Iniciar Ollama (si no corre ya como servicio):

   ```bash
   ollama serve
   ```

   Verificar que responde en `http://localhost:11434` (debe mostrar «Ollama is running»).

2. Descargar el modelo (solo la primera vez):

   ```bash
   ollama pull llama3.2
   ```

3. Instalar dependencias e iniciar el proyecto Vue:

   ```bash
   npm install
   npm run dev
   ```

4. Abrir `http://localhost:5173` y pulsar el botón **Asesor** de la barra superior.

**Nota:** la aplicación toma el host de la propia página para conectarse a Ollama (`http://<host>:11434`). Abierta en `localhost` funciona directamente. Si se accede desde otra máquina (por ejemplo, una VM usando `npm run dev -- --host 0.0.0.0`), Ollama debe iniciarse con:

```bash
OLLAMA_HOST=0.0.0.0 OLLAMA_ORIGINS=* ollama serve
```

## 4. Descripción de la integración

**Llamada a la API.** Se usa `fetch` contra el endpoint nativo `POST /api/chat` de Ollama con `stream: true`. La respuesta llega como líneas JSON (NDJSON) que se leen con `response.body.getReader()` y se van concatenando al mensaje del asistente, de modo que el texto aparece mientras el modelo lo genera. La lista de modelos se obtiene con `GET /api/tags`.

**Contexto enviado al modelo.** En cada pregunta se envía un mensaje de sistema con instrucciones (responder en español, usar solo el inventario para cifras), el inventario en JSON y un resumen calculado en el cliente (total de productos, unidades, valor total, producto más caro, stock bajo y agotados). Así el modelo no tiene que calcular y se reducen las respuestas inventadas.

**Componentes.**

| Archivo | Rol |
| --- | --- |
| `src/components/ChatIA.vue` | **Creado.** Panel de chat: selector de modelo, historial, envío de prompts, streaming y manejo de errores. |
| `src/composables/useInventario.js` | **Modificado.** Estado compartido entre CRUD y chat (productos, `asesorAbierto`, `estadoAsesor`). |
| `src/components/ProductosCrud.vue` | **Modificado.** Botón «Asesor» con indicador de estado de conexión. |
| `src/App.vue` | Monta `ProductosCrud` y `ChatIA`. |

**Estados manejados.**

- *Conexión:* `cargando`, `listo`, `sin-modelos`, `sin-conexion` (se muestra como etiqueta en el panel y como punto de color en el botón).
- *Generación:* indicador de «escribiendo» mientras se espera, cursor parpadeante durante el streaming, y mensajes marcados como `completa`, `incompleta` o `detenida`.
- *Errores:* Ollama apagado o sin permiso de origen (CORS), respuesta HTTP con error, sin modelos instalados, respuesta vacía o con formato inválido, e interrupción de la conexión a mitad de respuesta. Todos muestran un mensaje claro con opción de reintentar.
- *Cancelación:* botón **Detener** mediante `AbortController`.

## 5. Modificaciones visuales

- Panel lateral deslizable que se abre desde la barra superior, con fondo oscurecido y cierre con la tecla `Esc`.
- El chat reutiliza las variables CSS del proyecto (`--color-primario`, `--color-borde`, `--radio`, tipografía y espaciados), por lo que mantiene la identidad visual del resto de la aplicación.
- Mejoras de usabilidad de IA: indicador de «escribiendo…», historial de mensajes durante la sesión, consultas rápidas sugeridas, botón Detener y aviso de errores con acción de reintento.
- Diseño responsive (el panel ocupa todo el ancho en móviles), atributos ARIA y respeto a `prefers-reduced-motion`.

## 6. Dificultades encontradas y cómo se resolvieron

- **Proyecto incompleto al recibir el rediseño:** el código rediseñado venía sin `package.json`, `index.html`, `vite.config.js`, `main.js` ni `App.vue`, y `npm run dev` fallaba. Se reconstruyeron esos archivos a partir de los imports de los componentes y se verificó con `npm run build` y el servidor de desarrollo.
- **Conexión con Ollama desde otra máquina (CORS):** al abrir la app por una IP distinta de `localhost`, el navegador bloqueaba las peticiones. Se resolvió iniciando Ollama con `OLLAMA_HOST` y `OLLAMA_ORIGINS`.
- **Cifras inventadas por el modelo:** los modelos pequeños fallaban al calcular totales. Se resolvió enviando un resumen ya calculado en el prompt del sistema y bajando la temperatura (`0.2`).
- **Modelos con razonamiento:** modelos como `qwen3` o `deepseek-r1` tardaban en mostrar texto por el bloque de «thinking». Se detectan por sus capacidades y se desactiva con `think: false`.
- **[COMPLETAR: agregar aquí cualquier otra dificultad real que hayas tenido]**

## Evidencia de funcionamiento

Capturas de una consulta real respondida por el modelo local: carpeta `docs/evidencia/`.

**[COMPLETAR: agregar las capturas y enlazarlas, p. ej. `![Consulta al asesor](docs/evidencia/consulta.png)`]**

## Relación con el ODS 8: Trabajo decente y crecimiento económico

Integrar un modelo de lenguaje local aporta al ODS 8 en dos sentidos. Primero, reduce la dependencia de servicios en la nube con costos variables: una tienda pequeña o un emprendimiento puede tener un asistente inteligente sobre su propio inventario sin pagar por uso ni enviar sus datos a terceros, lo que favorece un crecimiento económico más inclusivo. Segundo, desarrollar esta integración permitió practicar una habilidad cada vez más demandada, el uso de LLMs dentro de aplicaciones web, que mejora la empleabilidad en el sector tecnológico.

## Tecnologías

Vue 3 · Vite · Ollama (API nativa) · JavaScript · CSS