import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import Mozo from './pages/Mozo';
import Cocinero from './pages/Cocinero';
import RutaProtegida from './components/RutaProtegida';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />

                <Route path="/login" element={<Login />} />

                <Route path="/mozo" element={
                    <RutaProtegida rolPermitido={1}>
                        <Mozo />
                    </RutaProtegida>
                } />

                <Route path="/cocina" element={
                    <RutaProtegida rolPermitido={2}>
                        <Cocinero />
                    </RutaProtegida>
                } />

                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;