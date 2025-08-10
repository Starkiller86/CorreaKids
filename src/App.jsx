import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";

const API = import.meta.env.VITE_API_URL;

export default function App() {
  const [ninos, setNinos] = useState([]);
  const [nombre, setNombre] = useState("");
  const [edad, setEdad] = useState("");
  const [mesa, setMesa] = useState("");
  const [editId, setEditId] = useState(null);
  const [filtroMesa, setFiltroMesa] = useState("");
  const socketRef = useRef(null);

  useEffect(() => {
    axios.get(`${API}/api/ninos`)
      .then(res => setNinos(res.data))
      .catch(err => console.error(err));

    socketRef.current = io(API);

    socketRef.current.on("ninoAdded", (nuevo) => {
      setNinos(prev => [nuevo, ...prev]);
    });

    socketRef.current.on("ninoUpdated", (actualizado) => {
      setNinos(prev => prev.map(n => (n._id === actualizado._id ? actualizado : n)));
    });

    socketRef.current.on("ninoDeleted", ({ id }) => {
      setNinos(prev => prev.filter(n => n._id !== id));
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre || !edad || !mesa) return alert("Completa todos los campos");
    try {
      const datos = { nombre, edad: Number(edad), mesa: Number(mesa) };
      if (editId) {
        await axios.put(`${API}/api/ninos/${editId}`, datos);
      } else {
        await axios.post(`${API}/api/ninos`, datos);
      }
      setNombre("");
      setEdad("");
      setMesa("");
      setEditId(null);
    } catch (err) {
      console.error(err);
      alert("Error al guardar");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("¿Eliminar este niño?")) return;
    try {
      await axios.delete(`${API}/api/ninos/${id}`);
    } catch (err) {
      console.error(err);
      alert("Error al eliminar");
    }
  };

  const handleEdit = (n) => {
    setNombre(n.nombre);
    setEdad(n.edad);
    setMesa(n.mesa);
    setEditId(n._id);
  };

  const ninosFiltrados = filtroMesa
    ? ninos.filter(n => n.mesa === Number(filtroMesa))
    : ninos;

  return (
    <div className="container">
      <h1>Guardería Temporal - Restaurante Los Correa</h1>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="form">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre" />
        <input value={edad} onChange={(e) => setEdad(e.target.value)} placeholder="Edad" type="number" />
        <select value={mesa} onChange={(e) => setMesa(e.target.value)}>
          <option value="">Selecciona mesa</option>
          {Array.from({ length: 15 }, (_, i) => (
            <option key={i + 1} value={i + 1}>Mesa {i + 1}</option>
          ))}
        </select>
        <button type="submit">{editId ? "Actualizar" : "Agregar"}</button>
        {editId && (
          <button type="button" onClick={() => { setEditId(null); setNombre(""); setEdad(""); setMesa(""); }}>
            Cancelar
          </button>
        )}
      </form>

      {/* Filtro */}
      <div className="form" style={{ marginTop: 10 }}>
        <select value={filtroMesa} onChange={(e) => setFiltroMesa(e.target.value)}>
          <option value="">Todas las mesas</option>
          {Array.from({ length: 15 }, (_, i) => (
            <option key={i + 1} value={i + 1}>Mesa {i + 1}</option>
          ))}
        </select>
        <button type="button" onClick={() => setFiltroMesa("")}>Quitar filtro</button>
      </div>

      {/* Lista */}
      <ul className="lista">
        {ninosFiltrados.map(n => (
          <li key={n._id} className="item">
            <div>
              <strong>{n.nombre}</strong> — {n.edad} años — Mesa {n.mesa}
              <div className="hora">
                Ingreso: {new Date(n.horaIngreso).toLocaleString()}
              </div>
            </div>
            <div className="acciones">
              <button onClick={() => handleEdit(n)}>Editar</button>
              <button onClick={() => handleDelete(n._id)}>Eliminar</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
