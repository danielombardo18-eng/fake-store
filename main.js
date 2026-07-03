document.addEventListener("DOMContentLoaded", iniciarApp);

function iniciarApp() {
    obtenerProductos();
}

// 🔌 Consumir API
async function obtenerProductos() {
    try {
        const respuesta = await fetch("https://fakestoreapi.com/products");

        if (!respuesta.ok) {
            throw new Error("Error al obtener productos");
        }

        const productos = await respuesta.json();

        renderizarProductos(productos);

    } catch (error) {
        console.error("Error en la API:", error);
    }
}

// 🧱 Pintar productos en tu contenedor HTML
function renderizarProductos(productos) {
    const contenedor = document.getElementById("contenedor-productos");

    contenedor.innerHTML = "";

    productos.forEach(producto => {
        const card = document.createElement("div");

        card.classList.add(
            "card",
            "bg-base-100",
            "shadow-xl"
        );

        card.innerHTML = `
            <figure class="p-4">
                <img 
                    src="${producto.image}" 
                    alt="${producto.title}" 
                    class="h-40 object-contain"
                >
            </figure>

            <div class="card-body">
                <h2 class="card-title text-sm">
                    ${producto.title}
                </h2>

                <p class="font-bold text-lg">
                    $${producto.price}
                </p>

                <div class="card-actions justify-end">
                    <button class="btn btn-info btn-sm">
                        Agregar al carrito
                    </button>
                </div>
            </div>
        `;

        contenedor.appendChild(card);
    });
}