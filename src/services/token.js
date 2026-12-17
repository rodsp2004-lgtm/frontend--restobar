export function tokenVigente(token) {
    if (!token) {
        return false;
    }

    try {
        const payload = token.split('.')[1];
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        const datos = JSON.parse(atob(base64));

        return datos.exp * 1000 > Date.now();
    } catch {
        return false;
    }
}