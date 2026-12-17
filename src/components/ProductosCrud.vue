<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { useInventario } from '../composables/useInventario'

const {
  productos,
  mensaje,
  asesorAbierto,
  estadoAsesor,
  totalUnidades,
  valorInventario,
  alternarAsesor,
  notificar,
  limpiarMensaje,
  agregarProducto,
  actualizarProducto,
  eliminarProducto,
} = useInventario()

const CATEGORIAS_SUGERIDAS = [
  'Computadoras',
  'Periféricos',
  'Pantallas',
  'Almacenamiento',
  'Componentes',
  'Redes',
  'Accesorios',
]

const formatoMoneda = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'USD',
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: 2,
})

const formatoNumero = new Intl.NumberFormat('es-ES')

const busqueda = ref('')
const formularioRef = ref(null)
const form = reactive(formularioVacio())
const errores = ref({})

const productosFiltrados = computed(() => {
  const terminos = normalizarTexto(busqueda.value).split(/\s+/).filter(Boolean)
  if (terminos.length === 0) return productos.value

  return productos.value.filter((producto) => {
    const texto = normalizarTexto(`${producto.nombre} ${producto.categoria} ${producto.marca}`)
    return terminos.every((termino) => texto.includes(termino))
  })
})

const textoResultados = computed(() => {
  const total = productos.value.length
  const visibles = productosFiltrados.value.length

  if (total === 0) return 'Sin productos registrados'
  if (busqueda.value.trim() !== '') {
    return `${visibles} de ${total} ${total === 1 ? 'producto' : 'productos'}`
  }
  return total === 1 ? '1 producto en inventario' : `${total} productos en inventario`
})

function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function formularioVacio() {
  return { id: null, nombre: '', categoria: '', marca: '', precio: '', stock: '' }
}

function aNumero(valor) {
  if (typeof valor === 'number') return valor
  if (typeof valor === 'string' && valor.trim() !== '') return Number(valor)
  return Number.NaN
}

function formatearMoneda(valor) {
  return formatoMoneda.format(valor)
}

function formatearNumero(valor) {
  return formatoNumero.format(valor)
}

function limpiarBusqueda() {
  busqueda.value = ''
}

function limpiarFormulario() {
  Object.assign(form, formularioVacio())
  errores.value = {}
}

function borrarError(campo) {
  if (!errores.value[campo]) return
  const restantes = { ...errores.value }
  delete restantes[campo]
  errores.value = restantes
}

function validarFormulario() {
  const nuevosErrores = {}
  const nombre = String(form.nombre).trim()
  const categoria = String(form.categoria).trim()
  const precio = aNumero(form.precio)
  const stock = aNumero(form.stock)

  if (nombre === '') nuevosErrores.nombre = 'El nombre es obligatorio.'
  if (categoria === '') nuevosErrores.categoria = 'La categoría es obligatoria.'
  if (!Number.isFinite(precio) || precio < 0) {
    nuevosErrores.precio = 'Ingresa un precio válido mayor o igual a 0.'
  }
  if (!Number.isSafeInteger(stock) || stock < 0) {
    nuevosErrores.stock = 'Ingresa un stock entero mayor o igual a 0.'
  }

  return nuevosErrores
}

function guardar() {
  errores.value = validarFormulario()
  if (Object.keys(errores.value).length > 0) {
    notificar('Revisa los campos marcados antes de guardar.', 'error')
    return
  }

  const datos = {
    nombre: String(form.nombre).trim(),
    categoria: String(form.categoria).trim(),
    marca: String(form.marca).trim(),
    precio: aNumero(form.precio),
    stock: aNumero(form.stock),
  }

  if (form.id !== null) {
    const actualizado = actualizarProducto(form.id, datos)
    if (!actualizado) {
      limpiarFormulario()
      notificar('El producto que intentabas editar ya no existe.', 'error')
      return
    }
  } else {
    agregarProducto(datos)
  }

  limpiarFormulario()
}

async function editar(producto) {
  Object.assign(form, {
    id: producto.id,
    nombre: producto.nombre,
    categoria: producto.categoria,
    marca: producto.marca,
    precio: producto.precio,
    stock: producto.stock,
  })
  errores.value = {}
  limpiarMensaje()

  await nextTick()
  const panel = formularioRef.value
  if (!panel) return
  panel.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  panel.querySelector('input')?.focus({ preventScroll: true })
}

function cancelarEdicion() {
  limpiarFormulario()
  limpiarMensaje()
}

function eliminar(producto) {
  const eliminado = eliminarProducto(producto)
  if (eliminado && form.id === producto.id) limpiarFormulario()
}
</script>

<template>
  <section class="panel-crud" aria-label="Gestión del inventario">
    <nav class="barra-superior" aria-label="Barra principal">
      <div class="barra-superior__contenido">
        <div class="marca-sistema">
          <span class="marca-sistema__principal">Tienda de celulares</span>
          <span class="marca-sistema__separador" aria-hidden="true"></span>
          <span class="marca-sistema__modulo">Control de inventario</span>
        </div>

        <button
          type="button"
          class="boton-asesor"
          :class="{ 'boton-asesor--activo': asesorAbierto }"
          :aria-expanded="asesorAbierto ? 'true' : 'false'"
          aria-controls="panel-asesor-ia"
          @click="alternarAsesor"
        >
          <span
            class="boton-asesor__punto"
            :class="`boton-asesor__punto--${estadoAsesor}`"
            aria-hidden="true"
          ></span>
          <span>Asesor</span>
        </button>
      </div>
    </nav>

    <div class="contenedor-principal">
      <header class="cabecera">
        <div class="cabecera__texto">
          <p class="ceja">Gestión comercial</p>
          <h1>Inventario de celulares</h1>
          <p class="subtitulo">
            Registra, busca y actualiza los modelos disponibles. Los cambios se guardan
            automáticamente en este navegador.
          </p>
        </div>

        <dl class="resumen" aria-label="Resumen del inventario">
          <div class="resumen__item">
            <dt>Modelos registrados</dt>
            <dd>{{ formatearNumero(productos.length) }}</dd>
          </div>
          <div class="resumen__item">
            <dt>Unidades en stock</dt>
            <dd>{{ formatearNumero(totalUnidades) }}</dd>
          </div>
          <div class="resumen__item resumen__item--destacado">
            <dt>Valor total</dt>
            <dd>{{ formatearMoneda(valorInventario) }}</dd>
          </div>
        </dl>
      </header>

      <p
        v-if="mensaje"
        class="aviso"
        :class="`aviso--${mensaje.tipo}`"
        :role="mensaje.tipo === 'error' ? 'alert' : 'status'"
        aria-live="polite"
      >
        <span class="aviso__etiqueta">
          {{ mensaje.tipo === 'exito' ? 'Confirmado' : 'Atención' }}
        </span>
        <span class="aviso__texto">{{ mensaje.texto }}</span>
        <button type="button" class="aviso__cerrar" aria-label="Cerrar mensaje" @click="limpiarMensaje">
          Cerrar
        </button>
      </p>

      <div class="disposicion">
        <section ref="formularioRef" class="tarjeta panel-formulario" aria-labelledby="titulo-formulario">
          <div class="tarjeta__cabecera">
            <div>
              <p class="etiqueta-seccion">
                {{ form.id !== null ? 'Edición de registro' : 'Alta de inventario' }}
              </p>
              <h2 id="titulo-formulario">
                {{ form.id !== null ? 'Editar producto' : 'Agregar producto' }}
              </h2>
            </div>
            <span v-if="form.id !== null" class="insignia">ID #{{ form.id }}</span>
          </div>

          <form class="formulario" novalidate @submit.prevent="guardar">
            <div class="campo">
              <label for="nombre">
                Nombre del modelo <span class="campo__obligatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="nombre"
                v-model="form.nombre"
                type="text"
                placeholder="Ej. Galaxy S24 256 GB"
                autocomplete="off"
                required
                :aria-invalid="errores.nombre ? 'true' : undefined"
                :aria-describedby="errores.nombre ? 'error-nombre' : undefined"
                @input="borrarError('nombre')"
              />
              <p v-if="errores.nombre" id="error-nombre" class="campo__error">{{ errores.nombre }}</p>
            </div>

            <div class="campo">
              <label for="categoria">
                Categoría <span class="campo__obligatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="categoria"
                v-model="form.categoria"
                type="text"
                list="categorias-sugeridas"
                placeholder="Ej. Gama alta"
                autocomplete="off"
                required
                :aria-invalid="errores.categoria ? 'true' : undefined"
                :aria-describedby="errores.categoria ? 'error-categoria' : undefined"
                @input="borrarError('categoria')"
              />
              <p v-if="errores.categoria" id="error-categoria" class="campo__error">
                {{ errores.categoria }}
              </p>
            </div>

            <div class="campo">
              <label for="marca">
                Marca <span class="campo__opcional">(opcional)</span>
              </label>
              <input
                id="marca"
                v-model="form.marca"
                type="text"
                placeholder="Ej. Samsung"
                autocomplete="off"
              />
            </div>

            <div class="fila-campos">
              <div class="campo">
                <label for="precio">
                  Precio (USD) <span class="campo__obligatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="precio"
                  v-model="form.precio"
                  type="number"
                  inputmode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  required
                  :aria-invalid="errores.precio ? 'true' : undefined"
                  :aria-describedby="errores.precio ? 'error-precio' : undefined"
                  @input="borrarError('precio')"
                />
                <p v-if="errores.precio" id="error-precio" class="campo__error">
                  {{ errores.precio }}
                </p>
              </div>

              <div class="campo">
                <label for="stock">
                  Stock <span class="campo__obligatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="stock"
                  v-model="form.stock"
                  type="number"
                  inputmode="numeric"
                  min="0"
                  step="1"
                  placeholder="0"
                  required
                  :aria-invalid="errores.stock ? 'true' : undefined"
                  :aria-describedby="errores.stock ? 'error-stock' : undefined"
                  @input="borrarError('stock')"
                />
                <p v-if="errores.stock" id="error-stock" class="campo__error">
                  {{ errores.stock }}
                </p>
              </div>
            </div>

            <datalist id="categorias-sugeridas">
              <option v-for="categoria in CATEGORIAS_SUGERIDAS" :key="categoria" :value="categoria" />
            </datalist>

            <div class="acciones-formulario">
              <button type="submit" class="boton boton--primario">
                {{ form.id !== null ? 'Guardar cambios' : 'Agregar producto' }}
              </button>
              <button
                v-if="form.id !== null"
                type="button"
                class="boton boton--secundario"
                @click="cancelarEdicion"
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>

        <section class="tarjeta panel-listado" aria-labelledby="titulo-inventario">
          <div class="listado__cabecera">
            <div class="listado__titulo-fila">
              <div class="listado__titulo">
                <h2 id="titulo-inventario">Catálogo de productos</h2>
                <span class="contador">{{ productos.length }}</span>
              </div>
              <p class="resultados" aria-live="polite">{{ textoResultados }}</p>
            </div>

            <div class="buscador">
              <label for="buscar-producto" class="sr-only">Buscar productos</label>
              <input
                id="buscar-producto"
                v-model="busqueda"
                type="search"
                placeholder="Filtrar por nombre, categoría o marca…"
                autocomplete="off"
              />
              <button
                v-if="busqueda !== ''"
                type="button"
                class="buscador__limpiar"
                @click="limpiarBusqueda"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div class="tabla-contenedor">
            <table class="tabla-productos">
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Categoría</th>
                  <th scope="col">Marca</th>
                  <th scope="col" class="columna-numerica">Precio</th>
                  <th scope="col" class="columna-numerica">Stock</th>
                  <th scope="col" class="columna-acciones">Acciones</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="producto in productosFiltrados"
                  :key="producto.id"
                  :class="{ 'fila-editada': form.id === producto.id }"
                >
                  <td class="celda-producto" data-label="Producto">
                    <div class="producto">
                      <span class="producto__nombre">{{ producto.nombre }}</span>
                      <span class="producto__id">Ref. #{{ producto.id }}</span>
                    </div>
                  </td>
                  <td data-label="Categoría">
                    <span class="categoria-etiqueta">{{ producto.categoria }}</span>
                  </td>
                  <td class="celda-marca" data-label="Marca">{{ producto.marca || '—' }}</td>
                  <td class="celda-precio" data-label="Precio">
                    {{ formatearMoneda(producto.precio) }}
                  </td>
                  <td class="celda-stock" data-label="Stock">
                    <span class="stock-grupo">
                      <span v-if="producto.stock === 0" class="etiqueta-stock etiqueta-stock--agotado">
                        Agotado
                      </span>
                      <span
                        v-else-if="producto.stock <= 5"
                        class="etiqueta-stock etiqueta-stock--bajo"
                      >
                        Stock bajo
                      </span>
                      <span class="stock">{{ formatearNumero(producto.stock) }}</span>
                    </span>
                  </td>
                  <td class="celda-acciones" data-label="Acciones">
                    <div class="acciones">
                      <button
                        type="button"
                        class="boton boton--pequeno boton--editar"
                        :aria-label="`Editar ${producto.nombre}`"
                        @click="editar(producto)"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        class="boton boton--pequeno boton--peligro"
                        :aria-label="`Eliminar ${producto.nombre}`"
                        @click="eliminar(producto)"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>

                <tr v-if="productosFiltrados.length === 0" class="fila-vacia">
                  <td colspan="6" class="estado-vacio">
                    <div class="estado-vacio__contenido">
                      <template v-if="productos.length > 0">
                        <span class="estado-vacio__etiqueta">Sin resultados</span>
                        <strong>Sin coincidencias en el inventario</strong>
                        <p>
                          No encontramos productos para «{{ busqueda.trim() }}». Prueba con otro
                          nombre, categoría o marca.
                        </p>
                        <button
                          type="button"
                          class="boton boton--pequeno boton--secundario"
                          @click="limpiarBusqueda"
                        >
                          Limpiar búsqueda
                        </button>
                      </template>

                      <template v-else>
                        <span class="estado-vacio__etiqueta">Inventario vacío</span>
                        <strong>No hay productos registrados</strong>
                        <p>Agrega tu primer producto con el formulario para empezar a gestionar tu stock.</p>
                      </template>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  </section>
</template>
