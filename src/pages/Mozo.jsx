import { useState, useEffect, useContext, useRef } from 'react';
import Header from '../components/Header';
import AuthContext from '../context/AuthContext';
import { solicitarAPI } from '../services/api';
import socket from '../services/socket';
import PedidoCard from '../components/PedidoCard';
import './Mozo.css'


const DURACION_AVISO = 5000;

const estilosAvisos = {
    contenedor: {
        position: 'fixed',
        right: '16px',
        bottom: '16px',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        maxWidth: 'calc(100vw - 32px)'
    },
    aviso: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '10px 12px',
        color: '#222',
        background: '#fff',
        border: '1px solid #ccc',
        borderLeft: '4px solid #333',
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
    }
};

function Mozo() {
    const { usuario, token } = useContext(AuthContext);

    const [mesas, setMesas] = useState([]);
    const [mesaId, setMesaId] = useState('');
    const [platos, setPlatos] = useState([]);
    const [platoId, setPlatoId] = useState('');
    const [cantidad, setCantidad] = useState(1);
    const [detalle, setDetalle] = useState([]);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [registrando, setRegistrando] = useState(false);
    const [pedidos, setPedidos] = useState([]);
    const [pedidoEditandoId, setPedidoEditandoId] = useState(null);
    const [eliminando, setEliminando] = useState(false);
    const [entregando, setEntregando] = useState(false);
    const [avisos, setAvisos] = useState([]);
    const contadorAvisos = useRef(0);

    useEffect(() => {
        const cargarMesas = async () => {
            try {
                const resultado = await solicitarAPI(
                    '/api/mesas', 'GET', null, token
                );

                setMesas(resultado);
            } catch (error) {
                setError(error.message);
            }
        };

        cargarMesas();
    }, [token]);

    useEffect(() => {
        const cargarPlatos = async () => {
            try {
                const resultado = await solicitarAPI(
                    '/api/platos', 'GET', null, token
                );

                setPlatos(resultado);
            } catch (error) {
                setError(error.message);
            }
        };

        cargarPlatos();
    }, [token]);

    useEffect(() => {
        const cargarPedidos = async () => {
            try {
                const resultado = await solicitarAPI(
                    '/api/pedidos', 'GET', null, token
                );

                setPedidos(resultado);
            } catch (error) {
                setError(error.message);
            }
        };

        cargarPedidos();
    }, [token]);

    // Actualizar los pedidos en tiempo real mediante Socket.IO
    useEffect(() => {
        let ultimaConsulta = 0;
        const temporizadores = [];

        const actualizarPedidos = async () => {
            const consulta = ++ultimaConsulta;

            try {
                const resultado = await solicitarAPI(
                    '/api/pedidos', 'GET', null, token
                );

                // Descartar respuestas antiguas si llegaron eventos posteriores
                if (consulta === ultimaConsulta) {
                    setPedidos(resultado);
                }
            } catch (error) {
                if (consulta === ultimaConsulta) {
                    setError(error.message);
                }
            }
        };

        const mostrarNotificacion = (notificacion) => {
            const texto = notificacion.mensaje;
            const id = ++contadorAvisos.current;

            setAvisos((anteriores) => [...anteriores, { id, texto }]);

            temporizadores.push(setTimeout(() => {
                setAvisos((anteriores) =>
                    anteriores.filter((aviso) => aviso.id !== id)
                );
            }, DURACION_AVISO));
        };

        // 'connect' también se emite al restablecerse la conexión
        socket.on('connect', actualizarPedidos);
        socket.on('pedidoCreado', actualizarPedidos);
        socket.on('pedidoModificado', actualizarPedidos);
        socket.on('pedidoEliminado', actualizarPedidos);
        socket.on('pedidoAceptado', actualizarPedidos);
        socket.on('pedidoPreparado', actualizarPedidos);
        socket.on('pedidoEntregado', actualizarPedidos);
        socket.on('notificacionPedido', mostrarNotificacion);

        return () => {
            ultimaConsulta++;

            socket.off('connect', actualizarPedidos);
            socket.off('pedidoCreado', actualizarPedidos);
            socket.off('pedidoModificado', actualizarPedidos);
            socket.off('pedidoEliminado', actualizarPedidos);
            socket.off('pedidoAceptado', actualizarPedidos);
            socket.off('pedidoPreparado', actualizarPedidos);
            socket.off('pedidoEntregado', actualizarPedidos);
            socket.off('notificacionPedido', mostrarNotificacion);

            temporizadores.forEach((temporizador) => clearTimeout(temporizador));
        };
    }, [token]);

    const cerrarAviso = (id) => {
        setAvisos((anteriores) =>
            anteriores.filter((aviso) => aviso.id !== id)
        );
    };

    const agregarPlato = () => {
        setError('');

        if (!platoId) {
            setError('Debe seleccionar un plato');
            return;
        }

        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            setError('Debe ingresar una cantidad válida');
            return;
        }

        const platoExistente = detalle.find(
            (item) => item.platoId === platoId
        );

        if (platoExistente) {
            setDetalle(detalle.map((item) =>
                item.platoId === platoId
                    ? { ...item, cantidad: item.cantidad + cantidad }
                    : item
            ));
        } else {
            setDetalle([...detalle, { platoId, cantidad }]);
        }

        setPlatoId('');
        setCantidad(1);
    };

    const quitarPlato = (id) => {
        setDetalle(detalle.filter((item) => item.platoId !== id));
    };

    const iniciarEdicion = (pedido) => {
        if (
            pedido.mozoId._id !== usuario.id ||
            pedido.estado !== 'Pendiente' ||
            pedido.aceptado ||
            pedido.preparado
        ) {
            setError('Este pedido no puede modificarse');
            return;
        }

        setError('');
        setMensaje('');

        setPedidoEditandoId(pedido._id);
        setMesaId(pedido.mesaId._id);

        setDetalle(pedido.detalle.map((item) => ({
            platoId: item.platoId._id,
            cantidad: item.cantidad
        })));

        setPlatoId('');
        setCantidad(1);
    };

    const cancelarEdicion = () => {
        setPedidoEditandoId(null);
        setMesaId('');
        setPlatoId('');
        setCantidad(1);
        setDetalle([]);
        setError('');
        setMensaje('');
    };

    const total = detalle.reduce((acumulado, item) => {
        const plato = platos.find((p) => p._id === item.platoId);

        return acumulado + (plato ? plato.precio * item.cantidad : 0);
    }, 0);

    const pedidosActivos = pedidos
        .filter((pedido) => pedido.estado === 'Pendiente')
        .sort((a, b) => {
            return Number(b.preparado) - Number(a.preparado);
        });

    const guardarPedido = async () => {
        setError('');
        setMensaje('');

        if (!mesaId) {
            setError('Debe seleccionar una mesa');
            return;
        }

        if (detalle.length === 0) {
            setError('Debe agregar al menos un plato');
            return;
        }

        setRegistrando(true);

        try {
            const ruta = pedidoEditandoId
                ? `/api/pedidos/${pedidoEditandoId}`
                : '/api/pedidos';

            const metodo = pedidoEditandoId ? 'PUT' : 'POST';

            const resultado = await solicitarAPI(
                ruta,
                metodo,
                { mesaId, detalle },
                token
            );

            setMensaje(resultado.mensaje);

            setPedidoEditandoId(null);
            setMesaId('');
            setPlatoId('');
            setCantidad(1);
            setDetalle([]);

            const pedidosActualizados = await solicitarAPI(
                '/api/pedidos', 'GET', null, token
            );

            setPedidos(pedidosActualizados);
        } catch (error) {
            setError(error.message);
        } finally {
            setRegistrando(false);
        }
    };

    const eliminarPedido = async (pedido) => {
        setError('');
        setMensaje('');

        if (
            pedido.mozoId._id !== usuario.id ||
            pedido.estado !== 'Pendiente' ||
            pedido.aceptado ||
            pedido.preparado
        ) {
            setError('Este pedido no puede eliminarse');
            return;
        }

        const confirmar = window.confirm(
            `¿Está seguro de eliminar el pedido de la mesa ${pedido.mesaId.numero}?`
        );

        if (!confirmar) {
            return;
        }

        setEliminando(true);

        try {
            const resultado = await solicitarAPI(
                `/api/pedidos/${pedido._id}`,
                'DELETE',
                null,
                token
            );

            setMensaje(resultado.mensaje);

            const pedidosActualizados = await solicitarAPI(
                '/api/pedidos', 'GET', null, token
            );

            setPedidos(pedidosActualizados);
        } catch (error) {
            setError(error.message);
        } finally {
            setEliminando(false);
        }
    };

    const entregarPedido = async (pedido) => {
        setError('');
        setMensaje('');

        if (
            pedido.estado !== 'Pendiente' ||
            !pedido.aceptado ||
            !pedido.preparado
        ) {
            setError('Este pedido no puede entregarse');
            return;
        }

        if (pedido.mozoId._id !== usuario.id) {
            const confirmar = window.confirm(
                `Este pedido pertenece a ${pedido.mozoId.nombres} ${pedido.mozoId.apellidos}. ¿Desea confirmar su entrega?`
            );

            if (!confirmar) {
                return;
            }
        }

        setEntregando(true);

        try {
            const resultado = await solicitarAPI(
                `/api/pedidos/${pedido._id}/entregar`,
                'PATCH',
                null,
                token
            );

            setMensaje(resultado.mensaje);

            const pedidosActualizados = await solicitarAPI(
                '/api/pedidos', 'GET', null, token
            );

            setPedidos(pedidosActualizados);
        } catch (error) {
            setError(error.message);
        } finally {
            setEntregando(false);
        }
    };

    return (
        <div>
            <Header />

            <main className="contenedor panel-mozo">
                <h1>Panel del mozo</h1>

                <section className="seccion-formulario">
                    <h2>
                        {pedidoEditandoId ? 'Modificar pedido' : 'Nuevo pedido'}
                    </h2>

                    <label htmlFor="mesa">Seleccionar mesa: </label>

                    <select
                        id="mesa"
                        value={mesaId}
                        onChange={(e) => setMesaId(e.target.value)}
                    >
                        <option value="">Seleccione una mesa</option>

                        {mesas.map((mesa) => (
                            <option key={mesa._id} value={mesa._id}>
                                {mesa.numero}
                            </option>
                        ))}
                    </select>

                    <div className="campo">
                        <label htmlFor="plato">Seleccionar plato: </label>

                        <select
                            id="plato"
                            value={platoId}
                            onChange={(e) => setPlatoId(e.target.value)}
                        >
                            <option value="">Seleccione un plato</option>

                            {platos.map((plato) => (
                                <option key={plato._id} value={plato._id}>
                                    {plato.nombre} - S/ {plato.precio.toFixed(2)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="campo campo-cantidad">
                        <label htmlFor="cantidad">Cantidad: </label>

                        <input
                            id="cantidad"
                            type="number"
                            min="1"
                            step="1"
                            value={cantidad}
                            onChange={(e) => setCantidad(Number(e.target.value))}
                        />

                        <button onClick={agregarPlato}>
                            Agregar plato
                        </button>
                    </div>

                    <h3 className="subtitulo-detalle">Detalle del pedido</h3>

                    <table className="tabla-detalle">
                        <thead>
                            <tr>
                                <th>Plato</th>
                                <th>Precio</th>
                                <th>Cantidad</th>
                                <th>Subtotal</th>
                                <th>Acción</th>
                            </tr>
                        </thead>

                        <tbody>
                            {detalle.map((item) => {
                                const plato = platos.find(
                                    (p) => p._id === item.platoId
                                );

                                if (!plato) return null;

                                return (
                                    <tr key={item.platoId}>
                                        <td>{plato.nombre}</td>
                                        <td>S/ {plato.precio.toFixed(2)}</td>
                                        <td>{item.cantidad}</td>
                                        <td>
                                            S/ {(plato.precio * item.cantidad).toFixed(2)}
                                        </td>
                                        <td>
                                            <button className="btn-quitar" onClick={() => quitarPlato(item.platoId)}>
                                                Quitar
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    <h3 className="total-pedido">Total: S/ {total.toFixed(2)}</h3>

                    <button
                        className="btn-principal btn-registrar"
                        onClick={guardarPedido}
                        disabled={registrando}
                    >
                        {registrando
                            ? 'Guardando...'
                            : pedidoEditandoId
                                ? 'Guardar cambios'
                                : 'Registrar pedido'
                        }
                    </button>

                    {pedidoEditandoId && (
                        <button
                            onClick={cancelarEdicion}
                            disabled={registrando}
                        >
                            Cancelar edición
                        </button>
                    )}

                    {mensaje && <p className="mensaje mensaje-exito">{mensaje}</p>}

                    {error && <p className="mensaje mensaje-error">{error}</p>}
                </section>
                <section className="seccion-tarjetas">
                    <h2>Pedidos activos</h2>

                    {pedidosActivos.length === 0 ? (
                        <p className="texto-vacio">No hay pedidos activos</p>
                    ) : (
                        pedidosActivos.map((pedido) => (
                            <PedidoCard
                                key={pedido._id}
                                pedido={pedido}
                            >
                                {pedido.mozoId._id === usuario.id &&
                                    !pedido.aceptado &&
                                    !pedido.preparado && (
                                        <>
                                            <button
                                                onClick={() => iniciarEdicion(pedido)}
                                                disabled={
                                                    registrando ||
                                                    eliminando ||
                                                    entregando ||
                                                    pedidoEditandoId !== null
                                                }
                                            >
                                                Modificar pedido
                                            </button>

                                            <button
                                                className="btn-eliminar"
                                                onClick={() => eliminarPedido(pedido)}
                                                disabled={
                                                    registrando ||
                                                    eliminando ||
                                                    entregando ||
                                                    pedidoEditandoId !== null
                                                }
                                            >
                                                Eliminar pedido
                                            </button>
                                        </>
                                    )}

                                {pedido.aceptado && pedido.preparado && (
                                    <button
                                        className="btn-principal btn-entregar"
                                        onClick={() => entregarPedido(pedido)}
                                        disabled={
                                            registrando ||
                                            eliminando ||
                                            entregando ||
                                            pedidoEditandoId !== null
                                        }
                                    >
                                        Confirmar entrega
                                    </button>
                                )}
                            </PedidoCard>
                        ))
                    )}
                </section>
            </main>

            <div className="avisos" role="status" style={estilosAvisos.contenedor}>
                {avisos.map((aviso) => (
                    <div className="aviso" key={aviso.id} style={estilosAvisos.aviso}>
                        <span>{aviso.texto}</span>

                        <button
                            type="button"
                            aria-label="Cerrar notificación"
                            onClick={() => cerrarAviso(aviso.id)}
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Mozo;
