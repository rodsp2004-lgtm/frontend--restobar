const API_URL = import.meta.env.VITE_API_URL;

export async function solicitarAPI(ruta, metodo = 'GET', datos = null, token = null) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const opciones = {
        method: metodo,
        headers
    };

    if (datos !== null) {
        opciones.body = JSON.stringify(datos);
    }

    const respuesta = await fetch(`${API_URL}${ruta}`, opciones);
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Error en la solicitud');
    }

    return resultado;
}