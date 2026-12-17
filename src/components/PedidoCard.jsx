import "./PedidoCard.css";


function PedidoCard({ pedido, children }) {

    const obtenerEstado = () => {
        if (pedido.estado === 'Cerrado') {
            return 'Entregado';
        }

        if (pedido.preparado) {
            return 'Listo para servir';
        }

        if (pedido.aceptado) {
            return 'En preparación';
        }

        return 'Pendiente';
    };

    const total = pedido.detalle.reduce((acumulado, item) => {
        return acumulado + item.platoId.precio * item.cantidad;
    }, 0);

    return (
        <article>
            <h3>
    Pedido #{String(pedido.numeroPedido).padStart(3, '0')}
    {' - '}
    Mesa {pedido.mesaId.numero}
</h3>

<p>Fecha: {pedido.fechaCorrelativo.split('-').reverse().join('/')}</p>

            <p>
                Estado: <strong>{obtenerEstado()}</strong>
            </p>

            <p>
                Mozo: {pedido.mozoId.nombres} {pedido.mozoId.apellidos}
            </p>

            <ul>
                {pedido.detalle.map((item, index) => (
                    <li key={index}>
                        {item.cantidad} x {item.platoId.nombre}
                    </li>
                ))}
            </ul>

            <p>Total: S/ {total.toFixed(2)}</p>

            <div>
                {children}
            </div>
        </article>
    );
}

export default PedidoCard;