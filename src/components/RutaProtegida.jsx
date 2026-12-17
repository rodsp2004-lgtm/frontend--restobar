import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

function RutaProtegida({ children, rolPermitido }) {
    const { usuario, token } = useContext(AuthContext);

    if (!usuario || !token) {
        return <Navigate to="/login" replace />;
    }

    if (usuario.rol !== rolPermitido) {
        if (usuario.rol === 1) {
            return <Navigate to="/mozo" replace />;
        }

        if (usuario.rol === 2) {
            return <Navigate to="/cocina" replace />;
        }

        return <Navigate to="/login" replace />;
    }

    return children;
}

export default RutaProtegida;