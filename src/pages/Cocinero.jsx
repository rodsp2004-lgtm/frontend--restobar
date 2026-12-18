import { useState, useEffect, useContext, useRef } from 'react';
import Header from '../components/Header';
import AuthContext from '../context/AuthContext';
import { solicitarAPI } from '../services/api';
import socket from '../services/socket';
import PedidoCard from '../components/PedidoCard';
import "./Cocinero.css";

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

function Cocinero() {
    const { token } = useContext(AuthContext);
    const [pedidos, setPedidos] = useState([]);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [procesando, setProcesando] = useState(false);
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
    const [avisos, setAvisos] = useState([]);
    const contadorAvisos = useRef(0);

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

        // 'connect' también se emite al restablecerse la conexión
        socket.on('connect', actualizarPedidos);
        socket.on('pedidoCreado', actualizarPedidos);
        socket.on('pedidoModificado', actualizarPedidos);
        socket.on('pedidoEliminado', actualizarPedidos);
        socket.on('pedidoAceptado', actualizarPedidos);
        socket.on('pedidoPreparado', actualizarPedidos);
        socket.on('pedidoEntregado', actualizarPedidos);

        return () => {
            ultimaConsulta++;

            socket.off('connect', actualizarPedidos);
            socket.off('pedidoCreado', actualizarPedidos);
            socket.off('pedidoModificado', actualizarPedidos);
            socket.off('pedidoEliminado', actualizarPedidos);
            socket.off('pedidoAceptado', actualizarPedidos);
            socket.off('pedidoPreparado', actualizarPedidos);
            socket.off('pedidoEntregado', actualizarPedidos);
        };
    }, [token]);

    // Mostrar avisos visuales al recibir eventos de pedidos
    useEffect(() => {
        const temporizadores = [];

        const mostrarAviso = (texto) => {
            const id = ++contadorAvisos.current;

            setAvisos((anteriores) => [...anteriores, { id, texto }]);

            temporizadores.push(setTimeout(() => {
                setAvisos((anteriores) =>
                    anteriores.filter((aviso) => aviso.id !== id)
                );
            }, DURACION_AVISO));
        };

        const avisarPedidoCreado = () => {
            mostrarAviso('Nuevo pedido recibido');
        };

        const avisarPedidoModificado = () => {
            mostrarAviso('Un pedido ha sido modificado');
        };

        const avisarPedidoEliminado = () => {
            mostrarAviso('Un pedido ha sido eliminado');
        };

        socket.on('pedidoCreado', avisarPedidoCreado);
        socket.on('pedidoModificado', avisarPedidoModificado);
        socket.on('pedidoEliminado', avisarPedidoEliminado);

        return () => {
            socket.off('pedidoCreado', avisarPedidoCreado);
            socket.off('pedidoModificado', avisarPedidoModificado);
            socket.off('pedidoEliminado', avisarPedidoEliminado);

            temporizadores.forEach((temporizador) => clearTimeout(temporizador));
        };
    }, []);

    const cerrarAviso = (id) => {
        setAvisos((anteriores) =>
            anteriores.filter((aviso) => aviso.id !== id)
        );
    };

    const pedidosPendientes = pedidos.filter(
        (pedido) =>
            pedido.estado === 'Pendiente' &&
            !pedido.aceptado &&
            !pedido.preparado
    );

    const pedidosEnPreparacion = pedidos.filter(
        (pedido) =>
            pedido.estado === 'Pendiente' &&
            pedido.aceptado &&
            !pedido.preparado
    );

    const fechaActual = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Lima',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date());

    const pedidosFinalizados = pedidos.filter(
        (pedido) =>
            pedido.fechaCorrelativo === fechaActual &&
            pedido.aceptado &&
            pedido.preparado
    );

    const aceptarPedido = async (pedido) => {
        setError('');
        setMensaje('');
        setProcesando(true);

        try {
            const resultado = await solicitarAPI(
                `/api/pedidos/${pedido._id}/aceptar`,
                'PATCH',
                null,
                token
            );

            setMensaje(resultado.mensaje);

            const pedidosActualizados = await solicitarAPI(
                '/pedidos', 'GET', null, token
            );

            setPedidos(pedidosActualizados);
        } catch (error) {
            setError(error.message);
        } finally {
            setProcesando(false);
        }
    };

    const finalizarPreparacion = async (pedido) => {
        setError('');
        setMensaje('');
        setProcesando(true);

        try {
            const resultado = await solicitarAPI(
                `/api/pedidos/${pedido._id}/finalizar-preparacion`,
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
            setProcesando(false);
        }
    };

    return (
        <div>
            <Header />

            <main className="contenedor panel-cocinero">
                <h1>Panel del cocinero</h1>

                {mensaje && <p className="mensaje mensaje-exito">{mensaje}</p>}
                {error && <p className="mensaje mensaje-error">{error}</p>}

                <section className="seccion-tarjetas seccion-pendientes">
                    <h2>
                        Pendientes de aceptación ({pedidosPendientes.length})
                    </h2>

                    {pedidosPendientes.length === 0 ? (
                        <p className="texto-vacio">No hay pedidos pendientes de aceptación</p>
                    ) : (
                        pedidosPendientes.map((pedido) => (
                            <PedidoCard
                                key={pedido._id}
                                pedido={pedido}
                            >
                                <button
                                    className="btn-principal"
                                    onClick={() => aceptarPedido(pedido)}
                                    disabled={procesando}
                                >
                                    Aceptar pedido
                                </button>
                            </PedidoCard>
                        ))
                    )}
                </section>

                <section className="seccion-tarjetas seccion-preparacion">
                    <h2>
                        En preparación ({pedidosEnPreparacion.length})
                    </h2>

                    {pedidosEnPreparacion.length === 0 ? (
                        <p className="texto-vacio">No hay pedidos en preparación</p>
                    ) : (
                        pedidosEnPreparacion.map((pedido) => (
                            <PedidoCard
                                key={pedido._id}
                                pedido={pedido}
                            >
                                <button
                                    className="btn-principal"
                                    onClick={() => finalizarPreparacion(pedido)}
                                    disabled={procesando}
                                >
                                    Finalizar preparación
                                </button>
                            </PedidoCard>
                        ))
                    )}
                </section>

                <section className="seccion-finalizados">
                    <h2>
                        Pedidos finalizados del día ({pedidosFinalizados.length})
                    </h2>

                    {pedidosFinalizados.length === 0 ? (
                        <p className="texto-vacio">No hay pedidos finalizados durante el día</p>
                    ) : (
                        <table className="tabla-finalizados">
                            <thead>
                                <tr>
                                    <th>Pedido</th>
                                    <th>Mesa</th>
                                    <th>Mozo</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {pedidosFinalizados.map((pedido) => (
                                    <tr key={pedido._id}>
                                        <td>
                                            #{String(pedido.numeroPedido).padStart(3, '0')}
                                        </td>
                                        <td>{pedido.mesaId.numero}</td>
                                        <td>
                                            {pedido.mozoId.nombres} {pedido.mozoId.apellidos}
                                        </td>
                                        <td>
                                            {pedido.estado === 'Cerrado'
                                                ? 'Entregado'
                                                : 'Listo para servir'}
                                        </td>
                                        <td>
                                            <button className="btn-detalle" onClick={() => setPedidoSeleccionado(pedido)}>
                                                Ver detalle
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>
                
                {pedidoSeleccionado && (
                    <section className="seccion-tarjetas seccion-detalle">
                        <h2>Detalle del pedido</h2>

                        <PedidoCard pedido={pedidoSeleccionado}>
                            <button onClick={() => setPedidoSeleccionado(null)}>
                                Cerrar detalle
                            </button>
                        </PedidoCard>
                    </section>
                )}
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

export default Cocinero;
