import { computed, ref, watch } from 'vue'

export const STORAGE_KEY = 'inventario-celulares'

const EJEMPLOS = [
  { id: 1, nombre: 'Galaxy S24 256 GB', categoria: 'Gama alta', marca: 'Samsung', precio: 799, stock: 6 },
  { id: 2, nombre: 'iPhone 15 128 GB', categoria: 'Gama alta', marca: 'Apple', precio: 829, stock: 4 },
  { id: 3, nombre: 'Redmi Note 13 Pro 256 GB', categoria: 'Gama media', marca: 'Xiaomi', precio: 329, stock: 18 },
  { id: 4, nombre: 'Galaxy A55 128 GB', categoria: 'Gama media', marca: 'Samsung', precio: 399, stock: 12 },
  { id: 5, nombre: 'Moto G84 256 GB', categoria: 'Gama media', marca: 'Motorola', precio: 249, stock: 9 },
  { id: 6, nombre: 'Pixel 8a 128 GB', categoria: 'Gama media', marca: 'Google', precio: 499, stock: 7 },
  { id: 7, nombre: 'Redmi 13C 128 GB', categoria: 'Gama de entrada', marca: 'Xiaomi', precio: 129, stock: 35 },
  { id: 8, nombre: 'Galaxy A15 128 GB', categoria: 'Gama de entrada', marca: 'Samsung', precio: 169, stock: 3 },
]

function crearEjemplos() {
  return EJEMPLOS.map((producto) => ({ ...producto }))
}

function aNumero(valor) {
  if (typeof valor === 'number') return valor
  if (typeof valor === 'string' && valor.trim() !== '') return Number(valor)
  return Number.NaN
}

function normalizarProducto(producto) {
  if (!producto || typeof producto !== 'object' || Array.isArray(producto)) return null

  const id = aNumero(producto.id)
  const nombre = typeof producto.nombre === 'string' ? producto.nombre.trim() : ''
  const categoria = typeof producto.categoria === 'string' ? producto.categoria.trim() : ''
  const marca = typeof producto.marca === 'string' ? producto.marca.trim() : ''
  const precio = aNumero(producto.precio)
  const stock = aNumero(producto.stock)

  const esValido =
    Number.isInteger(id) &&
    id > 0 &&
    nombre !== '' &&
    categoria !== '' &&
    Number.isFinite(precio) &&
    precio >= 0 &&
    Number.isSafeInteger(stock) &&
    stock >= 0

  if (!esValido) return null

  return { id, nombre, categoria, marca, precio, stock }
}

const mensaje = ref(null)
const asesorAbierto = ref(false)
const estadoAsesor = ref('cargando')

function abrirAsesor() {
  asesorAbierto.value = true
}

function cerrarAsesor() {
  asesorAbierto.value = false
}

function alternarAsesor() {
  asesorAbierto.value = !asesorAbierto.value
}

function notificar(texto, tipo = 'exito') {
  mensaje.value = { texto, tipo }
}

function limpiarMensaje() {
  mensaje.value = null
}

function cargarProductos() {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY)
    if (guardado === null) return crearEjemplos()

    const datos = JSON.parse(guardado)
    if (!Array.isArray(datos)) {
      throw new Error('El inventario guardado no es una lista de productos.')
    }

    const normalizados = datos.map(normalizarProducto)
    const validos = normalizados.filter(Boolean)

    if (datos.length > 0 && validos.length === 0) {
      throw new Error('Ningún producto guardado tiene un formato válido.')
    }

    if (validos.length !== datos.length) {
      console.warn('Se omitieron productos guardados con datos inválidos.')
      notificar('Algunos productos guardados no eran válidos y se omitieron.', 'error')
    }

    return validos
  } catch (error) {
    console.error('No se pudo leer el inventario guardado:', error)
    notificar('No se pudo leer el inventario guardado. Se muestran los productos de ejemplo.', 'error')
    return crearEjemplos()
  }
}

const productos = ref(cargarProductos())

watch(
  productos,
  (lista) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
    } catch (error) {
      console.error('No se pudo guardar el inventario:', error)
      notificar(
        'No se pudo guardar el inventario en este navegador. Los cambios podrían perderse al recargar.',
        'error',
      )
    }
  },
  { deep: true },
)

const totalUnidades = computed(() =>
  productos.value.reduce((total, producto) => total + producto.stock, 0),
)

const valorInventario = computed(() =>
  productos.value.reduce((total, producto) => total + producto.precio * producto.stock, 0),
)

function siguienteId() {
  return productos.value.reduce((mayor, producto) => Math.max(mayor, producto.id), 0) + 1
}

function agregarProducto(datos) {
  productos.value.push({ id: siguienteId(), ...datos })
  notificar(`«${datos.nombre}» se agregó al inventario.`, 'exito')
}

function actualizarProducto(id, datos) {
  const indice = productos.value.findIndex((producto) => producto.id === id)
  if (indice === -1) return false

  productos.value[indice] = { id, ...datos }
  notificar(`«${datos.nombre}» se actualizó correctamente.`, 'exito')
  return true
}

function eliminarProducto(producto) {
  const confirmado = window.confirm(
    `¿Eliminar «${producto.nombre}» del inventario? Esta acción no se puede deshacer.`,
  )
  if (!confirmado) return false

  productos.value = productos.value.filter((item) => item.id !== producto.id)
  notificar(`«${producto.nombre}» se eliminó del inventario.`, 'exito')
  return true
}

export function useInventario() {
  return {
    productos,
    mensaje,
    asesorAbierto,
    estadoAsesor,
    totalUnidades,
    valorInventario,
    abrirAsesor,
    cerrarAsesor,
    alternarAsesor,
    notificar,
    limpiarMensaje,
    agregarProducto,
    actualizarProducto,
    eliminarProducto,
  }
}
