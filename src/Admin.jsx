
import { useState, useEffect } from 'react';
import { ID } from 'appwrite';
import { account, tablesDB, storage } from './appwrite';

const DB = '6b19446a000fb8d146b4';
const TABLE = 'productos';
const CAT = 'categorias';
const BUCKET = 'imagenes';

const formularioVacio = { nombre: '', categoria: '', precio: '', descripcion: '', etiqueta: '', imagen: '', stock: 'disponible' };
const nombreStock = { disponible: 'En stock', pocas: 'Pocas unidades', agotado: 'Sin stock' };

export default function Admin({ onClose }) {
  const [usuario, setUsuario] = useState(null);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [form, setForm] = useState(formularioVacio);
  const [foto, setFoto] = useState(null);
  const [editar, setEditar] = useState(null);
  const [error, setError] = useState('');

  const cargar = async () => {
    const [p, c] = await Promise.all([
      tablesDB.listRows({ databaseId: DB, tableId: TABLE }),
      tablesDB.listRows({ databaseId: DB, tableId: CAT })
    ]);
    setProductos(p.rows);
    setCategorias(c.rows);
  };

  useEffect(() => {
    account.get()
      .then(u => {
        console.log('ASTERIA - USUARIO AL ABRIR ADMIN:', u.$id);
        console.log('ASTERIA - CORREO:', u.email);
        setUsuario(u);
      })
      .catch(() => setUsuario(null));
  }, []);

  useEffect(() => {
    if (usuario) cargar().catch(e => setError(e.message));
  }, [usuario]);

  const cambiar = e => setForm({ ...form, [e.target.name]: e.target.value });

  const agregarCategoria = async e => {
    e.preventDefault();
    const nombre = nuevaCategoria.trim();
    if (!nombre) return;
    try {
      if (categorias.some(c => c.nombre.toLowerCase() === nombre.toLowerCase())) {
        setError('Esa categoría ya existe.');
        return;
      }
      await tablesDB.createRow({
        databaseId: DB, tableId: CAT, rowId: ID.unique(), data: { nombre }
      });
      setNuevaCategoria('');
      setError('');
      await cargar();
    } catch (e) {
      console.error('ERROR AL CREAR CATEGORÍA:', e);
      setError(e.message);
    }
  };

  const eliminarCategoria = async c => {
    if (productos.some(p => p.categoria === c.nombre)) {
      setError('No podés eliminar una categoría que tiene productos asignados.');
      return;
    }
    if (!confirm(`¿Eliminar la categoría ${c.nombre}?`)) return;
    try {
      await tablesDB.deleteRow({ databaseId: DB, tableId: CAT, rowId: c.$id });
      setError('');
      await cargar();
    } catch (e) {
      setError(e.message);
    }
  };

  const guardar = async e => {
    e.preventDefault();

    try {
      const usuarioActual = await account.get();

      console.log('========== ASTERIA DIAGNÓSTICO ==========');
      console.log('ID DE SESIÓN ANTES DE GUARDAR:', usuarioActual.$id);
      console.log('CORREO DE SESIÓN:', usuarioActual.email);
      console.log('ID ESPERADO DE CANDE: 6b19d7a3000e77baa47d');
      console.log('=========================================');

      let imagen = form.imagen;

      if (foto) {
        const archivo = await storage.createFile({
          bucketId: BUCKET,
          fileId: ID.unique(),
          file: foto
        });
        imagen = archivo.$id;
      }

      const datos = { ...form, precio: Number(form.precio), imagen };

      if (editar) {
        await tablesDB.updateRow({
          databaseId: DB,
          tableId: TABLE,
          rowId: editar,
          data: datos
        });
      } else {
        await tablesDB.createRow({
          databaseId: DB,
          tableId: TABLE,
          rowId: ID.unique(),
          data: datos
        });
      }

      setForm({ ...formularioVacio, categoria: categorias[0]?.nombre || '' });
      setFoto(null);
      setEditar(null);
      setError('');
      await cargar();

    } catch (e) {
      console.error('========== ERROR APPWRITE ==========');
      console.error('MENSAJE:', e.message);
      console.error('TIPO:', e.type);
      console.error('CÓDIGO:', e.code);
      console.error('RESPUESTA:', e.response);
      console.error('ERROR COMPLETO:', e);
      console.error('====================================');

      setError(e.message);
    }
  };

  const eliminar = async p => {
    if (!confirm(`¿Eliminar ${p.nombre}?`)) return;
    try {
      await tablesDB.deleteRow({ databaseId: DB, tableId: TABLE, rowId: p.$id });
      if (p.imagen && !p.imagen.startsWith('http')) {
        await storage.deleteFile({ bucketId: BUCKET, fileId: p.imagen }).catch(() => {});
      }
      await cargar();
    } catch (e) {
      setError(e.message);
    }
  };

  const seleccionar = p => {
    setEditar(p.$id);
    setForm({
      nombre: p.nombre, categoria: p.categoria, precio: p.precio,
      descripcion: p.descripcion || '', etiqueta: p.etiqueta || '',
      imagen: p.imagen || '', stock: p.stock || 'disponible'
    });
    setFoto(null);
  };

  if (usuario === null) return (
    <section className="admin-panel">
      <h2>Administrar Asteria</h2>
      <form onSubmit={async e => {
        e.preventDefault();
        try {
          await account.createEmailPasswordSession({
            email: e.target.email.value,
            password: e.target.password.value
          });

          const usuarioActual = await account.get();

          console.log('ASTERIA - ID DESPUÉS DEL LOGIN:', usuarioActual.$id);
          console.log('ASTERIA - CORREO DESPUÉS DEL LOGIN:', usuarioActual.email);

          setUsuario(usuarioActual);
        } catch (err) {
          console.error('ERROR DE LOGIN:', err);
          setError(err.message);
        }
      }}>
        <input name="email" type="email" placeholder="Correo" required />
        <input name="password" type="password" placeholder="Contraseña" required />
        <button>Ingresar</button>
      </form>
      {error && <p>{error}</p>}
      <button onClick={onClose}>Volver</button>
    </section>
  );

  return (
    <section className="admin-panel">
      <h2>Panel de administración</h2>
<p style={{ padding: '10px', background: '#eee', color: '#222' }}>
  ID DE SESIÓN: {usuario?.$id || 'No identificado'}
</p>
      <button onClick={onClose}>Volver al catálogo</button>
      <button onClick={async () => {
        await account.deleteSession({ sessionId: 'current' });
        setUsuario(null);
      }}>Cerrar sesión</button>

      <h3>Categorías</h3>
      <form onSubmit={agregarCategoria}>
        <input value={nuevaCategoria} onChange={e => setNuevaCategoria(e.target.value)} placeholder="Nueva categoría" required />
        <button>Agregar categoría</button>
      </form>
      {categorias.map(c => (
        <article key={c.$id}>
          <strong>{c.nombre}</strong>
          <button onClick={() => eliminarCategoria(c)}>Eliminar</button>
        </article>
      ))}

      <h3>{editar ? 'Editar producto' : 'Nuevo producto'}</h3>
      <form onSubmit={guardar}>
        <input name="nombre" placeholder="Nombre" value={form.nombre} onChange={cambiar} required />
        <select name="categoria" value={form.categoria} onChange={cambiar} required disabled={!categorias.length}>
          <option value="">Seleccionar categoría</option>
          {categorias.map(c => <option key={c.$id} value={c.nombre}>{c.nombre}</option>)}
        </select>
        <input name="precio" type="number" placeholder="Precio" value={form.precio} onChange={cambiar} required />
        <input name="etiqueta" placeholder="Etiqueta (NUEVO, DESTACADO...)" value={form.etiqueta} onChange={cambiar} />
        <label>Disponibilidad</label>
        <select name="stock" value={form.stock} onChange={cambiar}>
          <option value="disponible">En stock</option>
          <option value="pocas">Pocas unidades</option>
          <option value="agotado">Sin stock</option>
        </select>
        <textarea name="descripcion" placeholder="Descripción" value={form.descripcion} onChange={cambiar} />
        <input type="file" accept="image/*" onChange={e => setFoto(e.target.files[0])} />
        <button disabled={!categorias.length}>{editar ? 'Guardar cambios' : 'Agregar producto'}</button>
        {editar && <button type="button" onClick={() => {
          setEditar(null);
          setForm({ ...formularioVacio, categoria: categorias[0]?.nombre || '' });
          setFoto(null);
        }}>Cancelar</button>}
      </form>

      <h3>Productos ({productos.length})</h3>
      {productos.map(p => (
        <article key={p.$id}>
          <strong>{p.nombre}</strong> — ${p.precio} · {p.categoria} · {nombreStock[p.stock] || 'En stock'}
          <button onClick={() => seleccionar(p)}>Editar</button>
          <button onClick={() => eliminar(p)}>Eliminar</button>
        </article>
      ))}
      {error && <p>{error}</p>}
    </section>
  );
}
