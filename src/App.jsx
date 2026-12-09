
import { useState, useEffect } from 'react';
import { Query } from 'appwrite';
import './App.css';
import Admin from './Admin';
import { tablesDB, storage } from './appwrite';

const DB = '6b19446a000fb8d146b4';
const TABLE = 'productos';
const CAT = 'categorias';
const BUCKET = 'imagenes';
const WHATSAPP = '5493624088148';

const productosIniciales = [
  { id: 1, nombre: 'Gargantilla Aurora', categoria: 'Bijouterie', precio: 12500, etiqueta: 'DESTACADO', imagen: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=900&auto=format&fit=crop&q=85', descripcion: 'Una gargantilla delicada que podés usar sola o combinar con otros collares.' },
  { id: 2, nombre: 'Set Glow Beauty', categoria: 'Maquillaje', precio: 18900, etiqueta: 'NUEVO', imagen: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=900&auto=format&fit=crop&q=85', descripcion: 'Un set con productos de maquillaje para renovar tu neceser y probar nuevos looks.' },
  { id: 3, nombre: 'Aros Elegance', categoria: 'Bijouterie', precio: 9800, etiqueta: '', imagen: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=900&auto=format&fit=crop&q=85', descripcion: 'Aros fáciles de combinar, ideales para usar durante el día o en una salida.' },
  { id: 4, nombre: 'Collar Minimal', categoria: 'Bijouterie', precio: 14500, etiqueta: '', imagen: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=900&auto=format&fit=crop&q=85', descripcion: 'Un collar sencillo y delicado que queda bien con distintos estilos de ropa.' },
  { id: 5, nombre: 'Beauty Essentials', categoria: 'Maquillaje', precio: 15900, etiqueta: 'DESTACADO', imagen: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=900&auto=format&fit=crop&q=85', descripcion: 'Productos para sumar a tu rutina de maquillaje y tener siempre a mano.' },
  { id: 6, nombre: 'Pulsera Shine', categoria: 'Accesorios', precio: 8900, etiqueta: 'NUEVO', imagen: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=900&auto=format&fit=crop&q=85', descripcion: 'Una pulsera delicada para acompañar tus accesorios favoritos.' }
];

const formatoPrecio = precio => new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', maximumFractionDigits: 0
}).format(precio);

const enlaceWhatsApp = producto => {
  const mensaje = `¡Hola! Me interesa el producto ${producto.nombre} (${formatoPrecio(producto.precio)}). ¿Está disponible?`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
};

const textoStock = stock => ({
  disponible: 'EN STOCK',
  pocas: 'POCAS UNIDADES',
  agotado: 'AGOTADO'
}[stock] || 'EN STOCK');

const claseStock = stock => ({
  disponible: 'stock-in',
  pocas: 'stock-low',
  agotado: 'stock-out'
}[stock] || 'stock-in');

function App() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [categoria, setCategoria] = useState('Todos');
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [productos, setProductos] = useState(productosIniciales);
  const [administrar, setAdministrar] = useState(false);
  const [estadoCarga, setEstadoCarga] = useState('Conectando con Appwrite...');

  const cargarProductos = async () => {
    try {
      setEstadoCarga('Consultando Appwrite...');

      const [r, c] = await Promise.all([
        tablesDB.listRows({
          databaseId: DB,
          tableId: TABLE,
          queries: [Query.limit(100)]
        }),
        tablesDB.listRows({
          databaseId: DB,
          tableId: CAT,
          queries: [Query.limit(100)]
        })
      ]);

      const nuevos = r.rows.map(p => ({
        ...p,
        imagen: p.imagen?.startsWith('http')
          ? p.imagen
          : p.imagen
            ? storage.getFileView({
                bucketId: BUCKET,
                fileId: p.imagen
              }).toString()
            : ''
      }));

      const nombresCategorias = [
        ...new Set(c.rows.map(item => item.nombre).filter(Boolean))
      ];

      setProductos([...productosIniciales, ...nuevos]);
      setCategorias(nombresCategorias);

      const brunoExiste = nuevos.some(
        p => p.nombre?.toLowerCase() === 'bruno'
      );

      setEstadoCarga(
        `Conexión correcta. Productos de Appwrite: ${nuevos.length}. Bruno: ${brunoExiste ? 'RECIBIDO' : 'NO RECIBIDO'}.`
      );

      console.table(nuevos.map(p => ({
        id: p.$id,
        nombre: p.nombre,
        categoria: p.categoria,
        precio: p.precio
      })));

      setCategoria(actual =>
        actual === 'Todos' || nombresCategorias.includes(actual)
          ? actual
          : 'Todos'
      );

    } catch (e) {
      console.error('Error al cargar catálogo:', e);
      setEstadoCarga(`ERROR DE APPWRITE: ${e.message || e}`);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  const productosFiltrados = productos.filter(p =>
    (categoria === 'Todos' || p.categoria === categoria) &&
    p.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  const cerrarMenu = () => setMenuAbierto(false);

  if (administrar) {
    return (
      <Admin onClose={() => {
        setAdministrar(false);
        cargarProductos();
      }} />
    );
  }

  console.log('PRODUCTOS FILTRADOS:', productosFiltrados.map(p => p.nombre));

  return (
    <main>
      <header className="header">
        <a href="#inicio" className="logo" onClick={cerrarMenu}>
          ASTERIA<span>.</span>
        </a>
        <nav className="navigation">
          <a href="#inicio">Inicio</a>
          <a href="#catalogo">Colección</a>
          <a href="#nosotros">Nosotros</a>
          <a href="#contacto">Contacto</a>
        </nav>
        <a href="#catalogo" className="header-button">
          DESCUBRIR <span>↗</span>
        </a>
        <button
          className="mobile-menu-button"
          onClick={() => setMenuAbierto(!menuAbierto)}
          aria-label="Abrir menú"
        >
          {menuAbierto ? '×' : '☰'}
        </button>
        {menuAbierto && (
          <nav className="mobile-menu">
            <a href="#inicio" onClick={cerrarMenu}>Inicio</a>
            <a href="#catalogo" onClick={cerrarMenu}>Colección</a>
            <a href="#nosotros" onClick={cerrarMenu}>Nosotros</a>
            <a href="#contacto" onClick={cerrarMenu}>Contacto</a>
          </nav>
        )}
      </header>

      <section className="hero" id="inicio">
        <div className="hero-content">
          <span className="eyebrow">BIJOUTERIE · MAQUILLAJE · ACCESORIOS</span>
          <h1>Encontrá algo<br /><span>que te guste.</span></h1>
          <p>
            Maquillajes, collares, gargantillas, aros y accesorios para todos
            los días. Mirá la colección y elegí tus favoritos.
          </p>
          <a href="#catalogo" className="primary-button">
            VER PRODUCTOS <span>↗</span>
          </a>
          <div className="hero-index">
            <span>01 — 06</span>
            <span>ASTERIA BEAUTY</span>
          </div>
        </div>
        <div className="hero-image">
          <img
            src="https://www.catchrhys.co.uk/cdn/shop/files/mega-menu-shop-all.jpg?v=1623064065&width=1000"
            alt="Anillos, aros y cadenas Asteria"
          />
          <span className="image-caption">BIJOUTERIE & BEAUTY</span>
        </div>
      </section>

      <section className="intro-strip" id="nosotros">
        <span>UN POCO SOBRE ASTERIA</span>
        <div className="instagram-info">
          <p>
            Seguinos en Instagram para conocer nuestros productos,
            novedades y nuevas publicaciones.
          </p>
          <a
            className="instagram-button"
            href="https://www.instagram.com/asteria.accesorios/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visitar Instagram de Asteria"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none"
              stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="18" cy="6" r="0.8" fill="currentColor" />
            </svg>
            VISITAR INSTAGRAM ↗
          </a>
        </div>
      </section>

      <section className="catalog" id="catalogo">
        <div className="section-heading">
          <div>
            <span className="eyebrow">NUESTROS PRODUCTOS</span>
            <h2>Encontrá tus favoritos<span>.</span></h2>
            <p>Recorré el catálogo y consultanos por lo que te guste.</p>
          </div>
          <span className="product-count">
            {productosFiltrados.length.toString().padStart(2, '0')} PRODUCTOS
          </span>
        </div>

        <div className="catalog-toolbar">
          <div className="filters">
            {['Todos', ...categorias].map(item => (
              <button
                key={item}
                className={categoria === item ? 'filter active' : 'filter'}
                onClick={() => setCategoria(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="search-box">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Buscar productos..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        <div className="product-grid">
          {productosFiltrados.map(producto => (
            <article className="product-card" key={producto.$id || producto.id}>
              <button
                className="product-image"
                onClick={() => setProductoSeleccionado(producto)}
                aria-label={`Ver ${producto.nombre}`}
              >
                <img src={producto.imagen} alt={producto.nombre} />
                {producto.etiqueta && (
                  <span className="product-tag">{producto.etiqueta}</span>
                )}
                <span className={`stock-tag ${claseStock(producto.stock)}`}>
                  {textoStock(producto.stock)}
                </span>
                <span className="quick-view">VER PRODUCTO ↗</span>
              </button>
              <div className="product-info">
                <div>
                  <span className="product-category">{producto.categoria}</span>
                  <h3>{producto.nombre}</h3>
                </div>
                <span className="product-price">
                  {formatoPrecio(producto.precio)}
                </span>
              </div>
              <a
                className="product-whatsapp"
                href={enlaceWhatsApp(producto)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Consultar por WhatsApp ↗
              </a>
            </article>
          ))}
        </div>

        <p style={{ padding: '12px', fontSize: '13px', color: '#9b3970' }}>
          {estadoCarga}
        </p>

        {productosFiltrados.length === 0 && (
          <div className="empty-results">
            No encontramos productos. Probá con otra búsqueda.
          </div>
        )}
      </section>

      <section className="statement" id="contacto">
        <span>CONTACTO / ASTERIA</span>
        <h2>¿Tenés alguna<br /><span>consulta?</span></h2>
        <p>
          Contactate con nosotros por WhatsApp y te ayudamos con lo que necesites.
        </p>
        <a
          href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('¡Hola! Quisiera hacer una consulta.')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="contact-whatsapp"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M20.52 3.48A11.87 11.87 0 0 0 12.07 0C5.5 0 .16 5.34.16 11.91c0 2.1.55 4.15 1.6 5.96L0 24l6.28-1.65a11.9 11.9 0 0 0 5.78 1.48h.01c6.56 0 11.9-5.34 11.91-11.91a11.83 11.83 0 0 0-3.46-8.44ZM12.07 21.8a9.9 9.9 0 0 1-5.05-1.39l-.36-.21-3.73.98.99-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.26c0-5.47 4.45-9.92 9.92-9.92a9.86 9.86 0 0 1 7.02 2.91 9.87 9.87 0 0 1 2.9 7.02c0 5.47-4.45 9.92-9.93 9.92Zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.8-1.49-1.78-1.66-2.08-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.5 1.7.64.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
          </svg>
          CONTACTAR POR WHATSAPP ↗
        </a>
      </section>

      <footer className="footer">
        <div>
          <a href="#inicio" className="logo footer-logo">
            ASTERIA<span>.</span>
          </a>
          <p>Bijouterie, maquillaje y accesorios. Consultanos por tu favorito.</p>
        </div>
        <div className="footer-right">
          <span>BIJOUTERIE & BEAUTY</span>
          <span>© 2026 ASTERIA. TODOS LOS DERECHOS RESERVADOS.</span>
          <button onClick={() => setAdministrar(true)}>Administrar</button>
        </div>
      </footer>

      <nav className="bottom-navigation">
        <a href="#inicio"><span>⌂</span>Inicio</a>
        <a href="#catalogo"><span>▦</span>Colección</a>
        <a href="#nosotros"><span>◇</span>Nosotros</a>
        <a href="#contacto"><span>○</span>Contacto</a>
      </nav>

      {productoSeleccionado && (
        <div
          className="modal-backdrop"
          onClick={() => setProductoSeleccionado(null)}
        >
          <div className="product-modal" onClick={e => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setProductoSeleccionado(null)}
              aria-label="Cerrar"
            >
              ×
            </button>
            <img
              src={productoSeleccionado.imagen}
              alt={productoSeleccionado.nombre}
            />
            <div className="modal-info">
              <span className="eyebrow">{productoSeleccionado.categoria}</span>
              <h2>{productoSeleccionado.nombre}</h2>
              <strong>{formatoPrecio(productoSeleccionado.precio)}</strong>
              <span className={`stock-tag modal-stock ${claseStock(productoSeleccionado.stock)}`}>
                {textoStock(productoSeleccionado.stock)}
              </span>
              <p>{productoSeleccionado.descripcion}</p>
              <span className="modal-note">
                Si te interesa, escribinos y te contamos más.
              </span>
              <a
                className="modal-whatsapp"
                href={enlaceWhatsApp(productoSeleccionado)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Consultar por WhatsApp ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
