import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import  './Header.css';


function Header() {
    const { usuario, cerrarSesion } = useContext(AuthContext);
    const navigate = useNavigate();

    const manejarCerrarSesion = () => {
        cerrarSesion();
        navigate('/login', { replace: true });
    };

    return (
        <header className="encabezado">
            <h2 className='titulos2'>Peruvian Restobar</h2>

            <p className="encabezado-usuario">
                {usuario.nombres} {usuario.apellidos}
                {' - '}
                {usuario.rol === 1 ? 'Mozo' : 'Cocinero'}
            </p>

            <button className="btn-salir" onClick={manejarCerrarSesion}>
                Cerrar sesión
            </button>
        </header>
    );
}

export default Header;