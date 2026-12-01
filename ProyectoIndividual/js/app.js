// Base de usuarios local (2 roles: Administrador y Usuario final)
const base = [
  { user: 'admin', pass: '123', rol: 'Administrador', url: 'html/admin.html' },
  { user: 'entrenador', pass: '123', rol: 'Usuario final', url: 'html/usuario.html' }
];

const URL_TCG_API = 'https://api.tcgdex.net/v2/en/cards?pagination:page=1&pagination:itemsPerPage=8';

const IMAGEN_RESPALDO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="240" viewBox="0 0 180 240">' +
      '<rect width="180" height="240" rx="10" fill="#e5e7eb"/>' +
      '<text x="90" y="125" font-family="sans-serif" font-size="14" fill="#4b5563" text-anchor="middle">Sin imagen</text>' +
    '</svg>'
  );

const cartasIniciales = [
  {
    id: '1',
    nombre: 'Pikachu',
    rareza: 'Common',
    precio: 45,
    stock: 10,
    imagen: 'https://assets.tcgdex.net/en/base/base1/58/high.webp'
  },
  {
    id: '2',
    nombre: 'Charizard',
    rareza: 'Ultra Rare',
    precio: 850,
    stock: 3,
    imagen: 'https://assets.tcgdex.net/en/base/base1/4/high.webp'
  }
];

let carrito = [];

function estaEnSubcarpetaHtml() {
  return window.location.pathname.replace(/\\/g, '/').includes('/html/');
}

function resolverRuta(rutaRelativaDesdeRaiz) {
  if (rutaRelativaDesdeRaiz.startsWith('http')) return rutaRelativaDesdeRaiz;
  return estaEnSubcarpetaHtml() ? `../${rutaRelativaDesdeRaiz}` : rutaRelativaDesdeRaiz;
}

function textoSeguro(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function mostrarMensaje(idElemento, texto, tipo = 'info') {
  const caja = document.getElementById(idElemento);
  if (!caja) return;

  const clasesTipo = {
    danger: 'alerta-error',
    success: 'alerta-exito',
    warning: 'alerta-advertencia',
    info: 'alerta-info'
  };

  caja.className = `alerta ${clasesTipo[tipo] || 'alerta-info'}`;
  caja.textContent = texto;
  caja.classList.remove('oculto');
}

function asegurarDatosLocales() {
  if (!localStorage.getItem('cartasTCG')) {
    localStorage.setItem('cartasTCG', JSON.stringify(cartasIniciales));
  }
  if (!localStorage.getItem('facturasTCG')) {
    localStorage.setItem('facturasTCG', JSON.stringify([]));
  }
}

function obtenerCartas() {
  asegurarDatosLocales();
  return JSON.parse(localStorage.getItem('cartasTCG')) || [];
}

function guardarCartas(lista) {
  localStorage.setItem('cartasTCG', JSON.stringify(lista));
}

function obtenerFacturas() {
  asegurarDatosLocales();
  return JSON.parse(localStorage.getItem('facturasTCG')) || [];
}

function guardarFacturas(lista) {
  localStorage.setItem('facturasTCG', JSON.stringify(lista));
}

// INICIAR SESIÓN
function iniciarSesion(e) {
  e.preventDefault();
  const inputUser = document.getElementById('inputUser').value.trim();
  const inputPass = document.getElementById('inputPass').value.trim();

  const usuarioAutenticado = base.find(
    u => u.user === inputUser && u.pass === inputPass
  );

  if (usuarioAutenticado) {
    sessionStorage.setItem('sesionActiva', JSON.stringify(usuarioAutenticado));
    registrarAcceso();
    window.location.href = resolverRuta(usuarioAutenticado.url);
  } else {
    document.getElementById('errorMsg').classList.remove('oculto');
  }
}

function saltarLoginSiAutenticado() {
  const sesion = JSON.parse(sessionStorage.getItem('sesionActiva'));
  if (sesion) {
    alert(`Ya tienes una sesión iniciada como ${sesion.rol}`);
    window.location.href = resolverRuta(sesion.url);
  }
}

// CERRAR SESIÓN
function cerrarSesion() {
  const confirmarSalida = confirm('¿Estás seguro de que deseas cerrar sesión?');
  if (confirmarSalida) {
    sessionStorage.removeItem('sesionActiva');
    window.location.href = resolverRuta('index.html');
  }
}

function registrarAcceso() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  const horas = String(ahora.getHours()).padStart(2, '0');
  const minutos = String(ahora.getMinutes()).padStart(2, '0');
  const segundos = String(ahora.getSeconds()).padStart(2, '0');

  const fechaHoraFormateada = `${anio}-${mes}-${dia} ${horas}:${minutos}:${segundos}`;
  const historial = JSON.parse(sessionStorage.getItem('registroAccesos')) || [];
  const numeroAcceso = historial.length + 1;

  historial.push(`Acceso ${numeroAcceso}: ${fechaHoraFormateada}`);
  sessionStorage.setItem('registroAccesos', JSON.stringify(historial));
}

function protegerRuta(rolEsperado) {
  const sesion = JSON.parse(sessionStorage.getItem('sesionActiva'));
  if (!sesion) {
    window.location.href = resolverRuta('index.html');
    return null;
  }
  if (sesion.rol !== rolEsperado) {
    alert('No tienes permiso para acceder a esta sección.');
    window.location.href = resolverRuta(sesion.url);
    return null;
  }
  const info = document.getElementById('infoSesion');
  if (info) {
    info.textContent = `Usuario: ${sesion.user} (${sesion.rol})`;
  }
  return sesion;
}

// --- FUNCIONES DE ADMINISTRADOR ---
function iniciarPanelAdmin() {
  if (!protegerRuta('Administrador')) return;
  asegurarDatosLocales();
  renderizarCartasAdmin();
  renderizarFacturasAdmin();
}

function guardarCarta(e) {
  e.preventDefault();
  if (!protegerRuta('Administrador')) return;

  const id = document.getElementById('cartaId').value.trim();
  const nombre = document.getElementById('cartaNombre').value.trim();
  const rareza = document.getElementById('cartaRareza').value;
  const precio = parseFloat(document.getElementById('cartaPrecio').value);
  const stock = parseInt(document.getElementById('cartaStock').value, 10);
  const imagen = document.getElementById('cartaImagen').value.trim();

  if (!nombre || isNaN(precio) || precio <= 0 || isNaN(stock) || stock < 0) {
    mostrarMensaje('msgAdmin', 'Revisa los datos de la carta.', 'warning');
    return;
  }

  const cartas = obtenerCartas();
  if (id) {
    const pos = cartas.findIndex(c => c.id === id);
    if (pos !== -1) {
      cartas[pos] = { ...cartas[pos], nombre, rareza, precio, stock, imagen };
      mostrarMensaje('msgAdmin', 'Carta actualizada.', 'success');
    }
  } else {
    cartas.push({
      id: String(Date.now()),
      nombre,
      rareza,
      precio,
      stock,
      imagen
    });
    mostrarMensaje('msgAdmin', 'Carta agregada.', 'success');
  }

  guardarCartas(cartas);
  limpiarFormularioCarta();
  renderizarCartasAdmin();
}

function editarCarta(id) {
  if (!protegerRuta('Administrador')) return;
  const carta = obtenerCartas().find(c => c.id === id);
  if (!carta) return;

  document.getElementById('cartaId').value = carta.id;
  document.getElementById('cartaNombre').value = carta.nombre;
  document.getElementById('cartaRareza').value = carta.rareza;
  document.getElementById('cartaPrecio').value = carta.precio;
  document.getElementById('cartaStock').value = carta.stock;
  document.getElementById('cartaImagen').value = carta.imagen || '';
}

function eliminarCarta(id) {
  if (!protegerRuta('Administrador')) return;
  const filtradas = obtenerCartas().filter(c => c.id !== id);
  guardarCartas(filtradas);
  renderizarCartasAdmin();
  mostrarMensaje('msgAdmin', 'Carta eliminada.', 'info');
}

function limpiarFormularioCarta() {
  document.getElementById('cartaId').value = '';
  document.getElementById('cartaNombre').value = '';
  document.getElementById('cartaRareza').value = 'Common';
  document.getElementById('cartaPrecio').value = '';
  document.getElementById('cartaStock').value = '';
  document.getElementById('cartaImagen').value = '';
}

async function importarCartasAPI() {
  if (!protegerRuta('Administrador')) return;
  try {
    mostrarMensaje('msgAdmin', 'Consultando TCGdex API...', 'info');
    const resp = await fetch(URL_TCG_API);
    if (!resp.ok) throw new Error('Error de red en la API');

    const datos = await resp.json();
    const cartas = obtenerCartas();
    let nuevas = 0;

    datos.forEach((item, index) => {
      if (!item.name) return;
      const existe = cartas.some(c => c.nombre.toLowerCase() === item.name.toLowerCase());
      if (!existe) {
        cartas.push({
          id: `api-${Date.now()}-${index}`,
          nombre: item.name,
          rareza: 'Rare',
          precio: 100 + index * 10,
          stock: 5,
          imagen: item.image ? `${item.image}/high.webp` : ''
        });
        nuevas++;
      }
    });

    guardarCartas(cartas);
    renderizarCartasAdmin();
    mostrarMensaje('msgAdmin', `Se importaron ${nuevas} cartas desde TCGdex API.`, 'success');
  } catch (err) {
    mostrarMensaje('msgAdmin', `Error: ${err.message}`, 'danger');
  }
}

function renderizarCartasAdmin() {
  const tbody = document.getElementById('tablaCartasAdmin');
  const cartas = obtenerCartas();

  tbody.innerHTML = cartas.map(c => `
    <tr>
      <td>${textoSeguro(c.nombre)}</td>
      <td>${textoSeguro(c.rareza)}</td>
      <td>$${Number(c.precio).toFixed(2)}</td>
      <td>${Number(c.stock)}</td>
      <td>
        <button type="button" class="boton boton-advertencia boton-sm" onclick="editarCarta('${textoSeguro(c.id)}')">Editar</button>
        <button type="button" class="boton boton-peligro boton-sm" onclick="eliminarCarta('${textoSeguro(c.id)}')">Eliminar</button>
      </td>
    </tr>
  `).join('');
}

function renderizarFacturasAdmin() {
  const tbody = document.getElementById('tablaFacturasAdmin');
  const facturas = obtenerFacturas();

  if (facturas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="texto-muted">Sin facturas todavía.</td></tr>';
    return;
  }

  tbody.innerHTML = facturas.map(f => `
    <tr>
      <td>${textoSeguro(f.folio)}</td>
      <td>${textoSeguro(f.usuario)}</td>
      <td>${textoSeguro(f.fecha)}</td>
      <td>$${Number(f.total).toFixed(2)}</td>
    </tr>
  `).join('');
}

// --- FUNCIONES DE USUARIO FINAL ---
function iniciarPanelUsuario() {
  if (!protegerRuta('Usuario final')) return;
  asegurarDatosLocales();
  renderizarCatalogoUsuario();
  renderizarCarrito();
}

function renderizarCatalogoUsuario() {
  const grid = document.getElementById('gridCartasUsuario');
  const cartas = obtenerCartas();

  grid.innerHTML = cartas.map(c => {
    const imgSrc = c.imagen ? textoSeguro(c.imagen) : IMAGEN_RESPALDO;
    const agotada = c.stock <= 0;
    return `
      <article class="carta-item">
        <img src="${imgSrc}" class="carta-img" alt="${textoSeguro(c.nombre)}">
        <h3 class="carta-titulo">${textoSeguro(c.nombre)}</h3>
        <p class="texto-muted">${textoSeguro(c.rareza)}</p>
        <p class="carta-precio">$${Number(c.precio).toFixed(2)}</p>
        <p class="texto-muted">Stock: ${Number(c.stock)}</p>
        <button
          type="button"
          class="boton boton-primario boton-sm"
          style="margin-top: 10px;"
          ${agotada ? 'disabled' : ''}
          onclick="agregarCarrito('${textoSeguro(c.id)}')"
        >
          ${agotada ? 'Agotada' : 'Agregar'}
        </button>
      </article>
    `;
  }).join('');
}

function agregarCarrito(idCarta) {
  if (!protegerRuta('Usuario final')) return;
  const carta = obtenerCartas().find(c => c.id === idCarta);
  if (!carta || carta.stock <= 0) return;

  const item = carrito.find(i => i.id === idCarta);
  const cantActual = item ? item.cantidad : 0;
  if (cantActual + 1 > carta.stock) {
    mostrarMensaje('msgUsuario', 'No hay más stock disponible de esta carta.', 'warning');
    return;
  }

  if (item) {
    item.cantidad += 1;
  } else {
    carrito.push({ id: carta.id, nombre: carta.nombre, precio: Number(carta.precio), cantidad: 1 });
  }
  renderizarCarrito();
}

function quitarCarrito(idCarta) {
  carrito = carrito.filter(i => i.id !== idCarta);
  renderizarCarrito();
}

function renderizarCarrito() {
  const tbody = document.getElementById('tablaCarrito');
  const totalSpan = document.getElementById('totalCarrito');

  if (carrito.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="texto-muted">Carrito vacío.</td></tr>';
    totalSpan.textContent = '0.00';
    return;
  }

  let subtotal = 0;
  tbody.innerHTML = carrito.map(i => {
    const imp = i.precio * i.cantidad;
    subtotal += imp;
    return `
      <tr>
        <td>${textoSeguro(i.nombre)}</td>
        <td>${i.cantidad}</td>
        <td>$${imp.toFixed(2)}</td>
        <td><button type="button" class="boton boton-peligro boton-sm" onclick="quitarCarrito('${textoSeguro(i.id)}')">X</button></td>
      </tr>
    `;
  }).join('');

  totalSpan.textContent = (subtotal * 1.16).toFixed(2);
}

function comprarYGenerarFactura() {
  const sesion = protegerRuta('Usuario final');
  if (!sesion) return;

  if (carrito.length === 0) {
    mostrarMensaje('msgUsuario', 'Agrega cartas al carrito primero.', 'warning');
    return;
  }

  const cartas = obtenerCartas();
  for (const item of carrito) {
    const carta = cartas.find(c => c.id === item.id);
    if (!carta || carta.stock < item.cantidad) {
      mostrarMensaje('msgUsuario', `Stock insuficiente para ${item.nombre}.`, 'danger');
      return;
    }
  }

  carrito.forEach(item => {
    const carta = cartas.find(c => c.id === item.id);
    if (carta) carta.stock -= item.cantidad;
  });
  guardarCartas(cartas);

  const subtotal = carrito.reduce((sum, i) => sum + i.precio * i.cantidad, 0);
  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  const factura = {
    folio: 'F-' + Date.now().toString().slice(-6),
    usuario: sesion.user,
    fecha: new Date().toLocaleString('es-MX'),
    items: [...carrito],
    subtotal,
    iva,
    total
  };

  const facturas = obtenerFacturas();
  facturas.unshift(factura);
  guardarFacturas(facturas);

  carrito = [];
  renderizarCarrito();
  renderizarCatalogoUsuario();
  mostrarFactura(factura);
  mostrarMensaje('msgUsuario', `Compra realizada. Folio: ${factura.folio}`, 'success');
}

function mostrarFactura(factura) {
  const div = document.getElementById('detalleFactura');
  const filas = factura.items.map(i => `
    <tr>
      <td>${textoSeguro(i.nombre)}</td>
      <td>${i.cantidad}</td>
      <td>$${(i.precio * i.cantidad).toFixed(2)}</td>
    </tr>
  `).join('');

  div.innerHTML = `
    <p><strong>Folio:</strong> ${textoSeguro(factura.folio)}</p>
    <p class="texto-muted"><strong>Fecha:</strong> ${textoSeguro(factura.fecha)}</p>
    <p class="texto-muted" style="margin-bottom: 10px;"><strong>Cliente:</strong> ${textoSeguro(factura.usuario)}</p>
    <table class="tabla">
      <thead><tr><th>Carta</th><th>Cant.</th><th>Importe</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
    <div class="resumen-factura">
      <div>Subtotal: $${factura.subtotal.toFixed(2)}</div>
      <div>IVA (16%): $${factura.iva.toFixed(2)}</div>
      <div style="font-weight: 700;">Total: $${factura.total.toFixed(2)}</div>
    </div>
    <button type="button" class="boton boton-secundario boton-sm" style="margin-top: 10px;" onclick="window.print()">Imprimir factura</button>
  `;
}