// Demo del buscador de ubicaciones. TODO es inventado: productos, códigos, cantidades y ubicaciones.
const $ = id => document.getElementById(id)

// ---------- Catálogo inventado: 100.000 productos ----------
// Generador con semilla: da siempre los mismos números, así la demo muestra lo mismo a todos.
let semilla = 7
const azar = n => { semilla = (semilla * 48271) % 2147483647; return semilla % n }
const elige = lista => lista[azar(lista.length)]
const dos = n => String(n).padStart(2, '0')
const limpiar = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') // sin tildes ni mayúsculas

const COSAS = ['Taladro', 'Martillo', 'Cinta métrica', 'Caja de tornillos', 'Brocha', 'Rodillo', 'Guantes de trabajo', 'Linterna',
  'Alargador', 'Candado', 'Llave ajustable', 'Destornillador', 'Pintura al agua', 'Escalera', 'Serrucho', 'Nivel de burbuja']
const LIMPIAS = COSAS.map(limpiar)
const DETALLES = ['azul', 'rojo', 'negro', 'chico', 'mediano', 'grande', 'liviano', 'reforzado', 'pack 2', 'pack 6']

// Ubicación = pasillo - columna - nivel
const ubicacion = pasillos => `${elige(pasillos)}-${dos(1 + azar(30))}-${1 + azar(5)}`
const productos = new Map()
for (let i = 1; i <= 100000; i++) {
  const codigo = String(100000 + i)
  const lugares = [{ tipo: 'Estante', donde: ubicacion(['A', 'B', 'C', 'D']), hay: 1 + azar(40) }]
  if (azar(10) < 6) lugares.push({ tipo: 'Reserva', donde: ubicacion(['R', 'S']), hay: 50 + azar(400) })
  if (azar(10) < 3) lugares.push({ tipo: 'Mesón', donde: `Mesón ${1 + azar(4)}`, hay: 1 + azar(5) })
  // "limpio" es el nombre sin tildes ni mayúsculas: se calcula una vez aquí y no en cada búsqueda
  const n = (i * 5) % COSAS.length, detalle = ` ${elige(DETALLES)} ${elige(DETALLES)}`
  productos.set(codigo, { codigo, nombre: COSAS[n] + detalle, limpio: LIMPIAS[n] + detalle, lugares })
}
$('total').textContent = productos.size.toLocaleString('es-CL') + ' productos'

// ---------- Búsqueda ----------
const sacarCodigos = t => [...new Set(t.match(/(?<!\d)\d{6}(?!\d)/g) || [])]
const MAXIMO = 15

function buscar(texto) {
  const palabras = limpiar(texto).split(/\s+/).filter(Boolean), salen = []
  // un número busca al comienzo del código; "pack 6" también tiene que encontrar el 6 en el nombre
  const calza = (p, w) => p.limpio.includes(w) || p.codigo.startsWith(w)
  for (const p of productos.values()) if (palabras.every(w => calza(p, w)) && salen.push(p) >= MAXIMO) break
  return salen
}

const fila = (izq, chico, der) => `<div class="fila"><span>${izq}<small>${chico}</small></span><b>${der}</b></div>`
const ficha = p => `<section class="tarjeta"><h2>${p.nombre}</h2><p>Código ${p.codigo}</p>
  <div class="donde"><span>Ir a</span><strong>${p.lugares[0].donde}</strong><span>${p.lugares[0].hay} unidades ahí</span></div>
  ${p.lugares.map(l => fila(l.donde, l.tipo, l.hay + ' un.')).join('')}</section>`
const lista = (titulo, ps) => `<section class="tarjeta"><h2>${titulo}</h2>${ps.map(p => fila(p.nombre, p.codigo, p.lugares[0].donde)).join('')}</section>`
// textContent al escribir lo que tecleó la persona: así nadie puede meter HTML en la página
function aviso(texto) {
  const p = document.createElement('p'); p.className = 'tarjeta error'; p.textContent = texto
  $('resultados').append(p); $('cuantos').textContent += ' ' + texto
}

function mostrar(texto) {
  const q = texto.trim(), codigos = sacarCodigos(q)
  $('resultados').innerHTML = ''; $('cuantos').textContent = ''
  if (q.length < 3) return
  if (codigos.length > 1) {
    // Varios códigos = una guía: se ordena por ubicación para recorrer la bodega una sola vez
    const ps = codigos.filter(c => productos.has(c)).map(c => productos.get(c))
      .sort((a, b) => a.lugares[0].donde.localeCompare(b.lugares[0].donde))
    $('resultados').innerHTML = lista(`Ruta de la guía: ${ps.length} productos`, ps)
    $('cuantos').textContent = `Ruta con ${ps.length} productos, en orden de ubicación.`
    const faltan = codigos.filter(c => !productos.has(c))
    if (faltan.length) aviso('No están en la bodega: ' + faltan.join(', '))
    return
  }
  const ps = productos.has(q) ? [productos.get(q)] : buscar(q)
  if (ps.length) $('cuantos').textContent = ps.length === 1 ? `${ps[0].nombre}, ir a ${ps[0].lugares[0].donde}` : `${ps.length} resultados`
  if (ps.length === 1) $('resultados').innerHTML = ficha(ps[0])
  else if (ps.length) $('resultados').innerHTML = lista(ps.length === MAXIMO ? `Primeros ${MAXIMO} resultados` : `${ps.length} resultados`, ps)
  else aviso(`No encontré nada con «${q}»`)
}
let espera
$('buscar').addEventListener('input', e => { clearTimeout(espera); espera = setTimeout(() => mostrar(e.target.value), 120) })
const poner = texto => { $('buscar').value = texto; mostrar(texto) }
document.querySelectorAll('[data-probar]').forEach(b => { b.onclick = () => poner(b.dataset.probar) })

// ---------- Dictar ----------
$('dictar').onclick = () => {
  const Voz = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Voz) { $('estado').textContent = 'Este navegador no permite dictar. Prueba con Chrome.'; return }
  const oido = new Voz(); oido.lang = 'es-CL'
  oido.onresult = e => {
    const dicho = e.results[0][0].transcript, numeros = dicho.replace(/[\s.,-]/g, '')
    poner(/^\d+$/.test(numeros) ? numeros : dicho); $('estado').textContent = 'Escuché: ' + dicho
  }
  oido.onerror = e => {
    $('estado').textContent = { 'not-allowed': 'Falta el permiso para usar el micrófono.', 'no-speech': 'No escuché nada. Toca «Dictar» y habla de nuevo.', network: 'Para dictar se necesita internet.' }[e.error] || 'No se pudo dictar. Prueba otra vez.'
  }
  $('estado').textContent = 'Escuchando…'; oido.start()
}

// ---------- Escanear código de barras ----------
// shortcut: usa el lector que trae Chrome en Android; para iPhone hay que sumar una librería.
function cerrarCamara() {
  $('video').srcObject?.getTracks().forEach(t => t.stop())
  $('video').srcObject = null; $('video').hidden = true; $('escanear').textContent = 'Escanear'
}
$('escanear').onclick = async () => {
  if ($('video').srcObject) { cerrarCamara(); $('estado').textContent = ''; return } // segundo toque: cierra la cámara
  if (!('BarcodeDetector' in window)) { $('estado').textContent = 'Este navegador no trae lector de códigos. Prueba con Chrome en Android.'; return }
  const video = $('video'), lector = new BarcodeDetector()
  try { video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }) }
  catch { $('estado').textContent = 'No se pudo abrir la cámara. Revisa el permiso del navegador.'; return }
  video.hidden = false; $('escanear').textContent = 'Cerrar cámara'; await video.play(); $('estado').textContent = 'Apunta al código de barras…'
  const mirar = async () => {
    if (!video.srcObject) return // la persona cerró la cámara
    const [codigo] = await lector.detect(video).catch(() => [])
    if (!codigo) return requestAnimationFrame(mirar)
    cerrarCamara()
    poner(codigo.rawValue); $('estado').textContent = 'Leído: ' + codigo.rawValue
  }
  mirar()
}

// ---------- Foto de una guía: la lectura se hace en el mismo celular, la foto no se sube ----------
async function leerGuia(imagen) {
  $('estado').textContent = 'Leyendo la guía… la primera vez demora unos segundos.'
  if (!window.Tesseract) await new Promise((bien, mal) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
    s.onload = bien; s.onerror = mal; document.head.append(s)
  })
  const lector = await Tesseract.createWorker('eng')
  await lector.setParameters({ tessedit_pageseg_mode: '11' }) // modo "texto suelto": lee mejor las tablas
  const { data } = await lector.recognize(imagen)
  await lector.terminate()
  const codigos = sacarCodigos(data.text).filter(c => productos.has(c)) // descarta fechas y otros números
  $('estado').textContent = codigos.length ? `Encontré ${codigos.length} productos en la guía.` : 'No encontré productos. Prueba con más luz o más cerca.'
  poner(codigos.join(' '))
}
const fallaLectura = () => { $('estado').textContent = 'No se pudo leer la foto. Revisa tu conexión.' }
$('foto').onclick = () => $('archivo').click()
$('archivo').onchange = e => {
  if (e.target.files[0]) leerGuia(e.target.files[0]).catch(fallaLectura)
  e.target.value = '' // permite elegir la misma foto otra vez
}
$('ejemplo').onclick = () => leerGuia('guia-ejemplo.png').catch(fallaLectura)

// ---------- Autoprueba: abrir con ?prueba y mirar la consola ----------
if (location.search.includes('prueba')) {
  console.assert(productos.size === 100000, 'tienen que ser 100.000 productos')
  console.assert(sacarCodigos('100014 x2, guía 5025248, 100230').join() === '100014,100230', 'sacarCodigos falla')
  console.assert(buscar('1000').every(p => p.codigo.startsWith('1000')), 'búsqueda por código falla')
  console.assert(buscar('cinta metrica').length === MAXIMO, 'búsqueda sin tildes falla')
  console.assert(buscar('cinta pack 6').every(p => p.nombre.includes('pack 6')), 'búsqueda de números en el nombre falla')
  console.log('autoprueba lista')
}
