import { useState, useContext } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import './Login.css';

function Login() {
    const [nombreUsuario, setNombreUsuario] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    const { usuario, token, iniciarSesion } = useContext(AuthContext);
    const navigate = useNavigate();

    if (usuario && token) {
    if (usuario.rol === 1) {
        return <Navigate to="/mozo" replace />;
    }

    if (usuario.rol === 2) {
        return <Navigate to="/cocina" replace />;
    }
}

    const manejarLogin = async (e) => {
        e.preventDefault();
        setError('');
        setCargando(true);

        try {
            const usuario = await iniciarSesion(nombreUsuario, password);

            if (usuario.rol === 1) {
                navigate('/mozo', { replace: true });
            } else if (usuario.rol === 2) {
                navigate('/cocina', { replace: true });
            } else {
                setError('Rol de usuario no autorizado');
            }
        } catch (error) {
            setError(error.message);
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="login">
            <h1 className="login-marca">Peruvian Restobar</h1>
            <h2 className="login-titulo">Inicio de sesión</h2>

            <form className="login-formulario" onSubmit={manejarLogin}>
                <div className="login-campo">
                    <label htmlFor="usuario">Usuario</label>
                    <input
                        id="usuario"
                        type="text"
                        value={nombreUsuario}
                        onChange={(e) => setNombreUsuario(e.target.value)}
                        required
                    />
                </div>

                <div className="login-campo">
                    <label htmlFor="password">Contraseña</label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>

                {error && <p className="mensaje mensaje-error">{error}</p>}

                <button className="btn-principal" type="submit" disabled={cargando}>
                    {cargando ? 'Ingresando...' : 'Iniciar sesión'}
                </button>
            </form>
        </div>
    );
}

export default Login;