import { useState, useEffect } from 'react';
import AuthContext from './AuthContext';
import { solicitarAPI } from '../services/api';
import { tokenVigente } from '../services/token';
import socket from '../services/socket';

function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(() => {
        const tokenGuardado = sessionStorage.getItem('token');

        if (!tokenVigente(tokenGuardado)) {
            return null;
        }

        try {
            return JSON.parse(sessionStorage.getItem('usuario') || 'null');
        } catch {
            return null;
        }
    });

    const [token, setToken] = useState(() => {
        const tokenGuardado = sessionStorage.getItem('token');

        return tokenVigente(tokenGuardado) ? tokenGuardado : null;
    });

    useEffect(() => {
        if (!token) {
            return;
        }

        const verificarToken = () => {
            if (!tokenVigente(token)) {
                sessionStorage.removeItem('usuario');
                sessionStorage.removeItem('token');

                setUsuario(null);
                setToken(null);
            }
        };

        const intervalo = setInterval(verificarToken, 1000);

        return () => clearInterval(intervalo);
    }, [token]);

    useEffect(() => {
        if (!token || !usuario) {
            socket.disconnect();
            return;
        }

        socket.auth = {
            token: token
        };

        socket.connect();

        return () => {
            socket.disconnect();
        };
    }, [token, usuario]);

    const iniciarSesion = async (nombreUsuario, password) => {
        const resultado = await solicitarAPI('/api/auth/login', 'POST', {
            usuario: nombreUsuario,
            password
        });

        sessionStorage.setItem('usuario', JSON.stringify(resultado.usuario));
        sessionStorage.setItem('token', resultado.token);

        setUsuario(resultado.usuario);
        setToken(resultado.token);

        return resultado.usuario;
    };

    const cerrarSesion = () => {
        sessionStorage.removeItem('usuario');
        sessionStorage.removeItem('token');

        setUsuario(null);
        setToken(null);
    };

    return (
        <AuthContext.Provider value={{
            usuario,
            token,
            iniciarSesion,
            cerrarSesion
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;
