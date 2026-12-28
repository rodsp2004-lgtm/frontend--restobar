# Peruvian-Restobar: Frontend

Aplicación web para gestionar los pedidos de un restobar. Ofrece un panel para los **mozos**, que toman y entregan los pedidos, y otro para los **cocineros**, que los aceptan y preparan. Ambos se actualizan al instante, sin recargar la página.

Proyecto desarrollado como **evaluación integral**. Este repositorio contiene el frontend; los datos los obtiene del backend, que tiene su propio README.

## Credenciales para probar el sistema

MOZOS:

Usuario: cramirez
Contraseña prueba4321

Usuario: lgarcia
Contraseña: prueba8765

COCINERO:

Usuario: mtorres
Contraseña: prueba1234

## Contenido

- [Para qué sirve](#para-qué-sirve)
- [Tecnologías](#tecnologías)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Instalación y puesta en marcha](#instalación-y-puesta-en-marcha)
- [Pantallas y rutas](#pantallas-y-rutas)
- [Estados de un pedido](#estados-de-un-pedido)
- [Cómo funciona por dentro](#cómo-funciona-por-dentro)
- [Diseño visual](#diseño-visual)
- [Publicación](#publicación)

## Para qué sirve

Sustituye la comanda en papel y los avisos de palabra entre el salón y la cocina:

1. El mozo inicia sesión, elige la mesa, agrega los platos y registra el pedido.
2. El pedido aparece al instante en la pantalla de cocina, con un aviso.
3. El cocinero lo acepta y, al terminar, finaliza la preparación. El mozo que lo registró recibe un aviso en cada paso.
4. Un mozo confirma la entrega y el pedido queda cerrado.

## Tecnologías

| Tecnología | Versión | Uso |
|---|---|---|
| Node.js | 20.19 o superior, o 22.13 o superior | Entorno de desarrollo y compilación |
| React | 19 | Interfaz de usuario |
| React Router | 7 | Navegación y rutas protegidas |
| Socket.IO Client | 4 | Actualizaciones en tiempo real |
| Vite | 8 | Servidor de desarrollo y compilación |
| ESLint | 10 | Revisión del código |

Las peticiones a la API usan `fetch` y los estilos son CSS propio, sin librerías de componentes.

## Estructura del proyecto

```text
frontend/
├── index.html                  Página base
├── vite.config.js              Configuración de Vite
├── eslint.config.js            Reglas de ESLint
├── public/
│   ├── favicon.svg             Icono de la pestaña
│   └── icons.svg               Iconos
└── src/
    ├── main.jsx                Punto de entrada
    ├── App.jsx                 Definición de las rutas
    ├── index.css               Colores, tipografías y estilos globales
    ├── App.css                 Estilos compartidos: mensajes, avisos, etc.
    ├── pages/
    │   ├── Login.jsx           Inicio de sesión
    │   ├── Mozo.jsx            Panel del mozo
    │   └── Cocinero.jsx        Panel del cocinero
    ├── components/
    │   ├── Header.jsx          Encabezado con el usuario y el cierre de sesión
    │   ├── PedidoCard.jsx      Tarjeta con los datos de un pedido
    │   └── RutaProtegida.jsx   Control de acceso por sesión y rol
    ├── context/
    │   ├── AuthContext.js      Contexto de autenticación
    │   └── AuthProvider.jsx    Sesión del usuario y conexión del socket
    └── services/
        ├── api.js              Función para hacer peticiones
        ├── socket.js           Cliente de Socket.IO
        └── token.js            Comprueba si el token sigue vigente
```

Cada página, y los componentes `Header` y `PedidoCard`, tienen su propio archivo `.css`.

## Instalación y puesta en marcha

### Requisitos

- Node.js 20.19 o superior de la versión 20, 22.13 o superior de la versión 22, o 24 en adelante
- El backend de Peruvian-Restobar en ejecución (consulta su README)

Ejecuta todos los comandos desde la carpeta raíz del frontend.

### 1. Instalar las dependencias

```powershell
npm install
```

### 2. Crear el archivo `.env`

Créalo en la carpeta raíz, junto a `package.json`:

```env
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```

| Variable | Obligatoria | Descripción |
|---|---|---|
| `VITE_API_URL` | Sí | Dirección del backend, **sin `/api` ni barra al final** |
| `VITE_SOCKET_URL` | Sí | Dirección para el tiempo real; normalmente, la misma |

Si cambias estas variables, reinicia el servidor de desarrollo.

> Las variables `VITE_` quedan visibles en el código que recibe el navegador: no pongas en ellas claves ni contraseñas. Añade `node_modules/`, `dist/` y `.env` a tu `.gitignore`.

### 3. Iniciar la aplicación

Con el backend ya iniciado:

```powershell
npm run dev
```

Abre la dirección que aparece en la consola, normalmente `http://localhost:5173`.

La sesión es independiente en cada pestaña, así que puedes probar el flujo completo con el mozo en una y el cocinero en otra.

### Comandos disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Compila la versión de producción en `dist/` |
| `npm run preview` | Muestra en local la versión compilada |
| `npm run lint` | Revisa el código con ESLint |

## Pantallas y rutas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/login` | Inicio de sesión | Público |
| `/mozo` | Panel del mozo | Solo mozos |
| `/cocina` | Panel del cocinero | Solo cocineros |
| `/` y cualquier otra | Redirige a `/login` | |

Sin sesión, las rutas protegidas llevan a `/login`. Con sesión, el usuario va siempre al panel de su rol, aunque escriba la dirección del otro.

### Inicio de sesión

Pide usuario y contraseña y, según el rol, abre el panel correspondiente.

### Panel del mozo

**Formulario de pedido**

- Selección de mesa, plato y cantidad.
- Tabla con precios, subtotales y total, y opción de quitar platos.
- Si se agrega un plato que ya está en el detalle, se suman las cantidades.
- El mismo formulario sirve para registrar y para modificar.

**Pedidos activos**

- Muestra los pedidos sin entregar de todos los mozos, con los listos para servir primero.
- **Modificar** y **Eliminar** aparecen solo en los pedidos propios que cocina no ha aceptado. Eliminar pide confirmación.
- **Confirmar entrega** aparece en los pedidos listos. Si el pedido es de otro mozo, pide confirmación.
- Mientras se edita un pedido, las acciones de las tarjetas quedan bloqueadas.

### Panel del cocinero

| Sección | Contenido | Acción |
|---|---|---|
| Pendientes de aceptación | Pedidos nuevos | Aceptar pedido |
| En preparación | Pedidos aceptados | Finalizar preparación |
| Pedidos finalizados del día | Pedidos preparados o entregados cuya fecha es hoy, en hora de Lima | Ver detalle |

### Avisos

Aparecen abajo a la derecha, se cierran solos a los 5 segundos y también se pueden cerrar a mano.

| Panel | Avisos |
|---|---|
| Mozo | Cocina aceptó uno de sus pedidos, o ya está listo para servir |
| Cocinero | Se registró, modificó o eliminó un pedido |

## Estados de un pedido

Cada tarjeta muestra en qué etapa está el pedido:

| Texto en pantalla | Significado |
|---|---|
| Pendiente | El mozo lo registró y cocina aún no lo acepta |
| En preparación | Cocina lo aceptó y lo está preparando |
| Listo para servir | Cocina terminó y falta entregarlo |
| Entregado | Un mozo confirmó la entrega |

## Cómo funciona por dentro

```mermaid
flowchart LR
    C[AuthProvider] -->|usuario y token| R[RutaProtegida]
    R -->|según el rol| P[Panel del mozo o del cocinero]
    P -->|muestra los pedidos| T[PedidoCard]
    P -->|consultas y acciones| A[services/api.js]
    S[services/socket.js] -->|avisa de los cambios| P
    C -->|conecta y desconecta| S
```

### Sesión

- `AuthProvider` guarda el usuario y el token en `sessionStorage`: la sesión se mantiene al recargar y termina al cerrar la pestaña.
- Cada segundo se comprueba si el token venció. Cuando ocurre, la sesión se cierra y se vuelve al login.
- `RutaProtegida` revisa la sesión y el rol antes de mostrar cada panel.

### Obtención de datos

Las páginas usan la función `solicitarAPI`, de `src/services/api.js`, para cargar las mesas, los platos y los pedidos, y para enviar cada acción. Esta función añade el token de la sesión y convierte los datos a JSON.

### Tiempo real

- `src/services/socket.js` crea la conexión, que se abre al iniciar sesión y se cierra al salir.
- Cuando cambia un pedido, los paneles vuelven a cargar la lista y muestran el aviso que corresponda.
- Al recuperar la conexión, la lista también se actualiza.
- Si llegan varios cambios seguidos, se conserva solo la respuesta más reciente.

## Diseño visual

Estilo oscuro y elegante, definido con variables CSS en `src/index.css`:

| Variable | Valor | Uso |
|---|---|---|
| `--ground`, `--ink` | `#171514` | Fondo y tono oscuro base |
| `--panel` | `#231F1D` | Tarjetas y paneles |
| `--panel2` | `#93111B` | Rojo oscuro |
| `--red` | `#B3171E` | Rojo principal |
| `--cream` | `#F8F3EF` | Texto principal |
| `--muted` | `#C9BFB8` | Texto secundario |
| `--line` | `rgba(248, 243, 239, .2)` | Bordes y separadores |

Los títulos usan **Cormorant Garamond** y los textos **DM Sans**, que se cargan desde Google Fonts y necesitan internet. El diseño se adapta a móviles, tabletas y escritorio.

## Publicación

1. Define `VITE_API_URL` y `VITE_SOCKET_URL` con la dirección pública del backend. Los valores se fijan al compilar.
2. Compila con `npm run build`.
3. Sube el contenido de `dist/` a un servidor web.
4. Configura el servidor para que cualquier ruta devuelva `index.html`. Así se pueden abrir y recargar directamente `/mozo` y `/cocina`.
