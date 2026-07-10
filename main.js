// 1. Inicialización del estado
let carrito = JSON.parse(localStorage.getItem('cart-anonymous')) || [];

document.addEventListener("DOMContentLoaded", () => {
    iniciarApp();
    renderizarCarrito(); // Carga el carrito al iniciar
});

function iniciarApp() {
    obtenerProductos();
}

// 🔌 Consumir API (Mantiene tu funcionalidad original)
async function obtenerProductos() {
    try {
        const respuesta = await fetch("https://fakestoreapi.com/products");
        if (!respuesta.ok) throw new Error("Error al obtener productos");
        const productos = await respuesta.json();
        renderizarProductos(productos);
    } catch (error) {
        console.error("Error en la API:", error);
    }
}

// 🧱 Pintar productos (Mantiene tu UI y añade evento de agregar)
function renderizarProductos(productos) {
    const contenedor = document.getElementById("contenedor-productos");
    contenedor.innerHTML = "";

    productos.forEach(producto => {
        const card = document.createElement("div");
        card.classList.add("card", "bg-base-100", "shadow-xl");
        card.innerHTML = `
            <figure class="p-4"><img src="${producto.image}" alt="${producto.title}" class="h-40 object-contain"></figure>
            <div class="card-body">
                <h2 class="card-title text-sm">${producto.title}</h2>
                <p class="font-bold text-lg">$${producto.price}</p>
                <div class="card-actions justify-end">
                    <button class="btn btn-info btn-sm btn-agregar" 
                        data-id="${producto.id}" data-title="${producto.title}" 
                        data-price="${producto.price}" data-image="${producto.image}">
                        Agregar al carrito
                    </button>
                </div>
            </div>
        `;
        contenedor.appendChild(card);
    });

    // Evento de agregar
    document.querySelectorAll('.btn-agregar').forEach(btn => {
        btn.addEventListener('click', (e) => {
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

// 🛒 Lógica de Operaciones (ADD, UPDATE, DELETE, CLEAR)
function agregarAlCarrito(producto) {
    const existe = carrito.find(item => item.productId === producto.productId);
    if (existe) {
        if (existe.quantity < 100) existe.quantity++;
    } else {
        carrito.push(producto);
    }
    guardarYRenderizar();
}

function eliminarProducto(id) {
    carrito = carrito.filter(item => item.productId !== id);
    guardarYRenderizar();
}

function actualizarCantidad(id, delta) {
    const item = carrito.find(item => item.productId === id);
    if (item) {
        item.quantity += delta;
        if (item.quantity < 1) eliminarProducto(id);
        if (item.quantity > 100) item.quantity = 100;
        guardarYRenderizar();
    }
}

function vaciarCarrito() {
    carrito = [];
    guardarYRenderizar();
}

function guardarYRenderizar() {
    localStorage.setItem('cart-anonymous', JSON.stringify(carrito));
    renderizarCarrito();
}

// 🎨 Renderizado del Drawer (Interfaz en tiempo real)
function renderizarCarrito() {
    const contenedor = document.getElementById("contenedor-carrito");
    const resumen = document.getElementById("resumen-carrito");
    
    if (carrito.length === 0) {
        contenedor.innerHTML = "<p>Tu carrito está vacío</p>";
        resumen.innerHTML = "";
        return;
    }

    contenedor.innerHTML = carrito.map(item => `
        <div class="flex items-center gap-2 mb-4 border-b pb-2">
            <img src="${item.image}" class="w-12 h-12 object-contain">
            <div class="flex-1">
                <p class="text-xs font-bold truncate">${item.title}</p>
                <div class="flex items-center gap-2">
                    <button onclick="actualizarCantidad('${item.productId}', -1)" class="btn btn-xs">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="actualizarCantidad('${item.productId}', 1)" class="btn btn-xs">+</button>
                    <button onclick="eliminarProducto('${item.productId}')" class="btn btn-xs btn-error">x</button>
                </div>
            </div>
        </div>
    `).join('');

    const total = carrito.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    resumen.innerHTML = `
        <p class="text-lg font-bold">Total: $${total.toFixed(2)}</p>
        <button onclick="vaciarCarrito()" class="btn btn-warning w-full mt-2">Vaciar Carrito</button>
    `;
}