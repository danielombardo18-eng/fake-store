// 1. Inicialización del estado global
let carrito = JSON.parse(localStorage.getItem('cart-anonymous')) || [];
let productosBase = []; 
let timeoutDebounce = null; 

document.addEventListener("DOMContentLoaded", () => {
    iniciarApp();
    renderizarCarrito(); 
});

function iniciarApp() {
    obtenerCategorias(); 
    router(); 
    inicializarBusqueda(); 
    
    window.addEventListener('popstate', () => {
        router();
        sincronizarInputBusqueda();
    });
}

// ==========================================
// 📌 SECCIÓN: UTILERÍAS REUTILIZABLES (RF-008)
// ==========================================

// Genera un spinner estándar con estilos DaisyUI
function generarSpinnerHtml() {
    return `
        <div class="flex flex-col items-center justify-center gap-3 p-12 col-span-full mx-auto">
            <span class="loading loading-spinner loading-lg text-info"></span>
            <p class="text-sm font-semibold opacity-70 tracking-wide animate-pulse">Cargando información...</p>
        </div>
    `;
}

// Genera una tarjeta de error descriptiva y controlada
function generarErrorHtml(mensaje, funcionReintento = "router()") {
    return `
        <div class="col-span-full text-center p-6 sm:p-8 bg-error/10 text-error rounded-xl border border-error/20 my-4 max-w-xl mx-auto animate-fade-in">
            <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-8 w-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="md:10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <p class="font-bold text-lg">¡Vaya! Algo no salió como esperábamos.</p>
            <p class="text-sm opacity-80 mt-1">${mensaje}</p>
            <button onclick="${funcionReintento}" class="btn btn-error btn-outline btn-sm mt-4 font-bold">
                Reintentar Operación 🔄
            </button>
        </div>
    `;
}

// ==========================================
// 📌 SECCIÓN: ENRUTADOR HISTORY API (SPA)
// ==========================================

window.navegarSPA = function(ruta) {
    window.history.pushState({}, '', ruta);
    router();
}

function router() {
    const path = window.location.pathname;
    const vistas = {
        catalogo: document.getElementById("vista-catalogo"),
        detalle: document.getElementById("vista-detalle"),
        carritoPagina: document.getElementById("vista-carrito-pagina"),
        error404: document.getElementById("vista-404")
    };

    const wrapperBusqueda = document.getElementById("wrapper-busqueda");
    const sidebarCategorias = document.getElementById("sidebar-categorias");

    Object.values(vistas).forEach(vista => {
        if(vista) vista.classList.add("hidden");
    });

    if (path === '/' || path === '/index.html') {
        if (vistas.catalogo) vistas.catalogo.classList.remove("hidden");
        if (wrapperBusqueda) wrapperBusqueda.classList.remove("sm:invisible");
        if (sidebarCategorias) sidebarCategorias.classList.remove("hidden");
        obtenerProductos();
        return;
    }

    if (path === '/cart') {
        if (vistas.carritoPagina) vistas.carritoPagina.classList.remove("hidden");
        if (wrapperBusqueda) wrapperBusqueda.classList.add("sm:invisible");
        if (sidebarCategorias) sidebarCategorias.classList.add("hidden");
        renderizarPaginaCarritoCompleta();
        return;
    }

    if (path.startsWith('/product/')) {
        const segmentos = path.split('/');
        const idProducto = segmentos[2]; 
        
        if (idProducto && !isNaN(idProducto)) {
            if (vistas.detalle) vistas.detalle.classList.remove("hidden");
            if (wrapperBusqueda) wrapperBusqueda.classList.add("sm:invisible");
            if (sidebarCategorias) sidebarCategorias.classList.add("hidden");
            obtenerProductoPorId(idProducto);
            return;
        }
    }

    if (vistas.error404) vistas.error404.classList.remove("hidden");
    if (wrapperBusqueda) wrapperBusqueda.classList.add("sm:invisible");
    if (sidebarCategorias) sidebarCategorias.classList.add("hidden");
}

// ==========================================
// 📌 SECCIÓN: DETALLE DEL PRODUCTO (RF-003)
// ==========================================

async function obtenerProductoPorId(id) {
    const vistaDetalle = document.getElementById("vista-detalle");
    if (!vistaDetalle) return;
    
    // 🎯 CRITERIO DE ACEPTACIÓN: Spinner activo durante la espera
    vistaDetalle.innerHTML = generarSpinnerHtml();
    
    // 🎯 CRITERIO DE ACEPTACIÓN: Bloque try/catch para controlar fallos en la llamada
    try {
        const respuesta = await fetch(`https://fakestoreapi.com/products/${id}`);
        if (!respuesta.ok) throw new Error("No pudimos conectar con el servidor para extraer la ficha técnica de este artículo.");
        
        const producto = await respuesta.json();
        if (!producto) throw new Error("El producto solicitado no existe en nuestra base de datos.");
        
        // 🎯 CRITERIO DE ACEPTACIÓN: Desaparece al recibir los datos con éxito
        renderizarVistaDetalle(producto);
    } catch (error) {
        console.error("Error en Vista Detalle:", error);
        // 🎯 CRITERIO DE ACEPTACIÓN: Mensaje comprensible en pantalla, evita la consola sucia sin manejar
        vistaDetalle.innerHTML = generarErrorHtml(error.message, `obtenerProductoPorId(${id})`);
    }
}

function renderizarVistaDetalle(producto) {
    const vistaDetalle = document.getElementById("vista-detalle");
    if (!vistaDetalle) return;
    
    const ratingHtml = producto.rating 
        ? `<div class="flex items-center gap-2 mt-2">
            <div class="rating rating-sm">
                ${Array.from({length: 5}, (_, i) => `
                    <input type="radio" class="mask mask-star-2 bg-orange-400" disabled ${i < Math.round(producto.rating.rate) ? 'checked' : ''} />
                `).join('')}
            </div>
            <span class="text-xs opacity-75">(${producto.rating.count} reseñas)</span>
           </div>`
        : '';

    document.title = `${producto.title} - Fake Store`;

    vistaDetalle.innerHTML = `
        <div class="bg-base-100 p-6 rounded-2xl shadow-xl border border-base-300 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div class="bg-white p-8 rounded-xl flex items-center justify-center">
                <img src="${producto.image}" alt="${producto.title}" class="max-h-80 object-contain">
            </div>
            <div class="flex flex-col justify-between">
                <div>
                    <span class="badge badge-primary capitalize mb-2">${producto.category}</span>
                    <h2 class="text-2xl font-bold mb-1">${producto.title}</h2>
                    ${ratingHtml}
                    <div class="divider my-2"></div>
                    <p class="text-2xl font-black text-secondary">$${producto.price}</p>
                    <p class="text-sm mt-4 leading-relaxed opacity-90">${producto.description}</p>
                </div>
                <div class="flex flex-col sm:flex-row gap-4 mt-8">
                    <button id="btn-agregar-detalle" class="btn btn-info flex-1">Agregar al carrito 🛒</button>
                    <button onclick="navegarSPA('/')" class="btn btn-outline">← Volver al listado</button>
                </div>
            </div>
        </div>
    `;

    document.getElementById("btn-agregar-detalle").addEventListener("click", () => {
        agregarAlCarrito({
            productId: producto.id.toString(),
            title: producto.title,
            price: parseFloat(producto.price),
            image: producto.image,
            quantity: 1
        });
    });
}

// ==========================================
// 📌 SECCIÓN: BÚSQUEDA CON DEBOUNCE (RF-004)
// ==========================================

function inicializarBusqueda() {
    const inputBusqueda = document.getElementById("input-busqueda");
    if (!inputBusqueda) return;

    sincronizarInputBusqueda();

    inputBusqueda.addEventListener("input", (e) => {
        const textoBusqueda = e.target.value;
        clearTimeout(timeoutDebounce);

        timeoutDebounce = setTimeout(() => {
            const url = new URL(window.location.href);
            if (textoBusqueda.trim() === "") {
                url.searchParams.delete('search');
            } else {
                url.searchParams.set('search', textoBusqueda);
            }
            window.history.pushState({}, '', url + window.location.search);
            procesarYFiltrarProductos();
        }, 300);
    });
}

function sincronizarInputBusqueda() {
    const inputBusqueda = document.getElementById("input-busqueda");
    const urlParams = new URLSearchParams(window.location.search);
    if (inputBusqueda) {
        inputBusqueda.value = urlParams.get('search') || '';
    }
}

function procesarYFiltrarProductos() {
    const urlParams = new URLSearchParams(window.location.search);
    const query = (urlParams.get('search') || '').toLowerCase().trim();

    let productosFiltrados = [...productosBase];

    if (query !== "") {
        productosFiltrados = productosFiltrados.filter(producto => {
            const titulo = (producto.title || '').toLowerCase();
            const descripcion = (producto.description || '').toLowerCase();
            return titulo.includes(query) || descripcion.includes(query);
        });
    }

    renderizarProductos(productosFiltrados);
}

// ==========================================
// 📌 SECCIÓN: CATEGORÍAS & PRODUCTOS (RF-001)
// ==========================================

async function obtenerCategorias() {
    const sidebar = document.getElementById("contenedor-categorias");
    if (sidebar) sidebar.innerHTML = `<li class="loading loading-spinner loading-md mx-auto my-4 text-info"></li>`;

    // 🎯 CRITERIO DE ACEPTACIÓN: Try/catch en categorías
    try {
        const respuesta = await fetch("https://fakestoreapi.com/products/categories");
        if (!respuesta.ok) throw new Error("No se pudo mapear la lista de categorías.");
        const categorias = await respuesta.json();
        renderizarSidebar(categorias);
    } catch (error) {
        console.error("Error en Categorías:", error);
        if (sidebar) sidebar.innerHTML = `<p class="text-xs text-error p-2 font-medium text-center">Fallo al cargar categorías.</p>`;
    }
}

function renderizarSidebar(categorias) {
    const sidebar = document.getElementById("contenedor-categorias");
    if (!sidebar) return;

    const urlParams = new URLSearchParams(window.location.search);
    const categoriaActiva = urlParams.get('category');

    let html = `<li><a href="#" class="${!categoriaActiva ? 'active bg-primary text-primary-content' : ''} font-medium" data-category="todas">Todos los productos</a></li>`;
    
    categorias.forEach(cat => {
        const esActiva = categoriaActiva === cat ? 'active bg-primary text-primary-content' : '';
        html += `<li><a href="#" class="${esActiva} capitalize font-medium" data-category="${cat}">${cat}</a></li>`;
    });

    sidebar.innerHTML = html;

    sidebar.querySelectorAll('a').forEach(enlace => {
        enlace.addEventListener('click', (e) => {
            e.preventDefault();
            const categoriaSeleccionada = e.target.dataset.category;
            
            const url = new URL(window.location.href);
            if (categoriaSeleccionada === 'todas') {
                url.searchParams.delete('category');
            } else {
                url.searchParams.set('category', categoriaSeleccionada);
            }

            window.history.pushState({}, '', '/' + url.search);
            router();
        });
    });
}

async function obtenerProductos() {
    const contenedor = document.getElementById("contenedor-productos");
    if (!contenedor) return;
    
    // 🎯 CRITERIO DE ACEPTACIÓN: Spinner visible durante la llamada al catálogo
    contenedor.innerHTML = generarSpinnerHtml();

    // 🎯 CRITERIO DE ACEPTACIÓN: Manejo robusto de errores mediante try/catch
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const categoria = urlParams.get('category');

        let endpoint = "https://fakestoreapi.com/products";
        if (categoria) {
            endpoint = `https://fakestoreapi.com/products/category/${encodeURIComponent(categoria)}`;
        }

        const respuesta = await fetch(endpoint);
        if (!respuesta.ok) throw new Error("Error de conexión. El servidor de datos no respondió correctamente.");
        
        productosBase = await respuesta.json();
        
        // 🎯 CRITERIO DE ACEPTACIÓN: Desaparece al recibir datos (Se limpia dentro de renderizarProductos)
        procesarYFiltrarProductos();
    } catch (error) {
        console.error("Error en Productos:", error);
        // 🎯 CRITERIO DE ACEPTACIÓN: Mensaje visual legible en pantalla con reintento asistido
        contenedor.innerHTML = generarErrorHtml(error.message, "obtenerProductos()");
    }
}

function renderizarProductos(productos) {
    const contenedor = document.getElementById("contenedor-productos");
    if (!contenedor) return;
    contenedor.innerHTML = "";

    if (productos.length === 0) {
        contenedor.innerHTML = `<p class="col-span-full text-center text-xl text-gray-400 my-12">No se encontraron productos.</p>`;
        return;
    }

    const productosLimitados = productos.slice(0, 12);

    productosLimitados.forEach(producto => {
        const card = document.createElement("div");
        card.classList.add("card", "bg-base-100", "shadow-xl", "border", "border-base-300", "cursor-pointer", "transition-transform", "hover:scale-[1.02]");
        
        card.innerHTML = `
            <figure class="p-4 relative" onclick="navegarSPA('/product/${producto.id}')">
                <span class="badge badge-primary badge-sm absolute top-4 left-4 capitalize">${producto.category}</span>
                <img src="${producto.image}" alt="${producto.title}" class="h-40 object-contain">
            </figure>
            <div class="card-body justify-between gap-4">
                <div onclick="navegarSPA('/product/${producto.id}')">
                    <h2 class="card-title text-sm min-h-[40px] line-clamp-2 hover:text-primary">${producto.title}</h2>
                    <p class="font-bold text-lg text-secondary mt-2">$${producto.price}</p>
                </div>
                <div class="card-actions justify-end">
                    <button class="btn btn-info btn-sm btn-agregar w-full" data-id="${producto.id}" data-title="${producto.title}" data-price="${producto.price}" data-image="${producto.image}">Agregar al carrito</button>
                </div>
            </div>
        `;
        contenedor.appendChild(card);
    });

    document.querySelectorAll('.btn-agregar').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const prod = e.target.dataset;
            agregarAlCarrito({
                productId: prod.id,
                title: prod.title,
                price: parseFloat(prod.price),
                image: prod.image,
                quantity: 1
            });
        });
    });
}

// ==========================================
// 📌 SECCIÓN: OPERACIONES Y VISTAS DEL CARRITO
// ==========================================

function agregarAlCarrito(producto) {
    const existe = carrito.find(item => item.productId === producto.productId);
    if (existe) {
        if (existe.quantity < 100) existe.quantity++;
    } else {
        carrito.push(producto);
    }
    guardarYRenderizar();
}

function guardarYRenderizar() {
    localStorage.setItem('cart-anonymous', JSON.stringify(carrito));
    renderizarCarrito();
    if (window.location.pathname === '/cart') {
        renderizarPaginaCarritoCompleta();
    }
}

window.eliminarProducto = function(id) {
    carrito = carrito.filter(item => item.productId !== id);
    guardarYRenderizar();
}

window.actualizarCantidad = function(id, delta) {
    const item = carrito.find(item => item.productId === id);
    if (item) {
        item.quantity += delta;
        if (item.quantity < 1) window.eliminarProducto(id);
        if (item.quantity > 100) item.quantity = 100;
        guardarYRenderizar();
    }
}

window.vaciarCarrito = function() {
    carrito = [];
    guardarYRenderizar();
}

function renderizarCarrito() {
    const contenedor = document.getElementById("contenedor-carrito");
    const resumen = document.getElementById("resumen-carrito");
    if (!contenedor) return;
    
    if (carrito.length === 0) {
        contenedor.innerHTML = "<p>Tu carrito está vacío</p>";
        if (resumen) resumen.innerHTML = "";
        return;
    }

    contenedor.innerHTML = carrito.map(item => `
        <div class="flex items-center gap-2 mb-4 border-b pb-2">
            <img src="${item.image}" class="w-12 h-12 object-contain bg-white p-1 rounded">
            <div class="flex-1">
                <p class="text-xs font-bold truncate">${item.title}</p>
                <div class="flex items-center gap-2 mt-1">
                    <button onclick="actualizarCantidad('${item.productId}', -1)" class="btn btn-xs">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="actualizarCantidad('${item.productId}', 1)" class="btn btn-xs">+</button>
                    <button onclick="eliminarProducto('${item.productId}')" class="btn btn-xs btn-error">x</button>
                </div>
            </div>
        </div>
    `).join('');

    const total = carrito.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    if (resumen) {
        resumen.innerHTML = `
            <p class="text-lg font-bold">Total: $${total.toFixed(2)}</p>
            <button onclick="vaciarCarrito()" class="btn btn-warning w-full mt-2 btn-sm">Vaciar Carrito</button>
        `;
    }
}

function renderizarPaginaCarritoCompleta() {
    const contenedorPagina = document.getElementById("contenedor-carrito-pagina");
    const resumenPagina = document.getElementById("resumen-carrito-pagina");
    
    if (!contenedorPagina) return;

    if (carrito.length === 0) {
        contenedorPagina.innerHTML = `
            <div class="text-center py-12">
                <p class="text-xl opacity-60">Tu carrito está vacío en este momento.</p>
                <button onclick="navegarSPA('/')" class="btn btn-primary mt-4 btn-sm">Ir a buscar productos</button>
            </div>`;
        if (resumenPagina) resumenPagina.innerHTML = "";
        return;
    }

    contenedorPagina.innerHTML = carrito.map(item => `
        <div class="flex flex-col sm:flex-row items-center gap-6 py-4 border-b border-base-300">
            <img src="${item.image}" class="w-20 h-20 object-contain bg-white p-2 rounded-xl shadow-inner">
            <div class="flex-1 text-center sm:text-left">
                <h4 class="font-bold text-md text-primary">${item.title}</h4>
                <p class="text-sm opacity-75 mt-1">Precio Unitario: $${item.price.toFixed(2)}</p>
            </div>
            <div class="flex items-center gap-3">
                <button onclick="actualizarCantidad('${item.productId}', -1)" class="btn btn-sm btn-outline">-</button>
                <span class="font-bold text-lg w-6 text-center">${item.quantity}</span>
                <button onclick="actualizarCantidad('${item.productId}', 1)" class="btn btn-sm btn-outline">+</button>
            </div>
            <div class="text-center sm:text-right min-w-[100px]">
                <p class="font-black text-lg text-secondary">$${(item.price * item.quantity).toFixed(2)}</p>
                <button onclick="eliminarProducto('${item.productId}')" class="text-error text-xs underline mt-1 block mx-auto sm:ml-auto">Remover artículo</button>
            </div>
        </div>
    `).join('');

    const total = carrito.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    if (resumenPagina) {
        resumenPagina.innerHTML = `
            <div class="max-w-xs ml-auto">
                <p class="text-2xl font-black text-base-content mb-4">Total Compra: $${total.toFixed(2)}</p>
                <div class="flex gap-2 justify-end">
                    <button onclick="vaciarCarrito()" class="btn btn-warning btn-sm">Vaciar todo</button>
                    <button onclick="alert('¡Compra procesada con éxito!')" class="btn btn-success btn-sm">Proceder al Pago</button>
                </div>
            </div>
        `;
    }
}