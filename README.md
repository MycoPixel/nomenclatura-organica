# Nomenclatura orgánica

Juego de nomenclatura orgánica en español de Chile. Se escribe el nombre IUPAC de un compuesto a partir de su estructura, se elige el nombre correcto entre cuatro alternativas o se elige la estructura que corresponde a un nombre. Incluye alcanos y haloalcanos, cicloalcanos, alquenos y cicloalquenos, con explicaciones paso a paso de cadena principal, numeración, sustituyentes y geometría cis/trans y E/Z.

Hecho con Vite, React y TypeScript. Funciona en celular y en pantallas grandes, incluso sin conexión. Tiene temas claro, oscuro y variantes de color, y se distribuye bajo licencia MIT.

## Comandos

```bash
npm install        # instalar dependencias
npm run dev        # servidor de desarrollo (http://localhost:5173)
npm test           # pruebas de la lógica y de la interfaz (Vitest)
npm run build      # compila a dist/ (incluye el service worker)
npm run preview    # sirve dist/ para revisar el build
```

## Estructura

```
src/
├── lib/                 Lógica pura, sin React (aquí se agregan familias y reglas)
│   ├── types.ts         Configuración, categorías, niveles y modos
│   ├── config.ts        Valores por defecto y limpieza de la configuración
│   ├── chem.ts          Motor orgánico: moléculas, nombres IUPAC, aceptación y diagnóstico
│   ├── math.ts          Semillas deterministas y azar
│   ├── questions.ts     Generador de preguntas y alternativas; ítems guardados
│   ├── explain.ts       Explicación paso a paso del nombre
│   ├── scoring.ts       Puntaje: base, rapidez, racha y multiplicador de nivel
│   ├── stats.ts         Contadores de lo jugado (de aquí salen los logros)
│   ├── achievements.ts  Lista de logros por nivel, avance y desbloqueo
│   ├── progress.ts      Respaldo: crear, leer, validar y combinar
│   ├── challenge.ts     Enlaces de desafío con semilla (?reto=…)
│   ├── theme.ts         Temas, colores de muestra y persistencia
│   └── storage.ts       localStorage tolerante a fallos
├── hooks/useGame.ts     Estado de la partida (puntaje, vidas, tiempo, errores)
├── hooks/useProgress.ts Estadísticas, logros y avisos
├── hooks/useTheme.ts    Tema activo y cambio automático del sistema
├── components/          Home, Game, Results, Guide, Achievements, Backup, Mol, ThemePicker y los tipos de respuesta
├── constants.ts         Textos de categorías, niveles, modos, tipos, reglas y puntaje
├── styles.css           Estilos, paletas de temas y dibujo de moléculas
└── *.test.ts(x)         Pruebas
```

## Cómo se juega

En el inicio se elige **categoría**, **nivel**, **modo**, **tipos de pregunta** (se pueden combinar), los **sustituyentes que entran en el temario** y la forma de dibujar las moléculas: fórmula condensada o esqueleto. La selección de sustituyentes se guarda en el dispositivo y permite adaptar los ejercicios a cada curso.

| Categoría | Qué incluye |
| --- | --- |
| Alcanos y haloalcanos | Cadena saturada con los sustituyentes seleccionados: metil, etil, n-propil, isopropil, sec-butil, isobutil, ter-butil y halógenos |
| Cicloalcanos | Anillo saturado con sustituyentes |
| Alquenos | Doble enlace en la cadena y geometría cis/trans o E/Z |
| Cicloalquenos | Doble enlace dentro del anillo |

| Nivel | Dificultad |
| --- | --- |
| Básico | Un sustituyente y cadenas cortas |
| Intermedio | Dos sustituyentes y más halógenos |
| Avanzado | Ramificaciones y geometría cis/trans o E/Z |

| Modo | Reglas |
| --- | --- |
| Práctica | 10 preguntas sin reloj ni récords |
| Clásico | 10 preguntas, con bono por rapidez y récord |
| Contrarreloj | 60 segundos, todas las preguntas que se puedan |
| Supervivencia | 3 vidas; termina al fallar la tercera |

Los **tipos de pregunta** son tres: escribir el nombre, elegir el nombre y elegir la estructura. Al menos uno debe quedar activo. Las respuestas escritas se comparan sin importar mayúsculas, tildes ni guiones, y aceptan variantes válidas (por ejemplo, cis/trans o E/Z cuando corresponden).

Después de cada respuesta se muestran los puntos obtenidos y la explicación paso a paso, con la parte de la molécula que corresponde a cada paso. Las preguntas falladas se guardan para **Repasar errores** desde el inicio; al acertarlas en el repaso se descuentan de la lista. Al terminar una partida se revisan los errores y se guarda el récord del modo.

### Puntaje

- Acierto: 100 puntos.
- Rapidez: hasta +50, baja con los segundos (no se aplica en Práctica).
- Racha: +10 por cada acierto seguido, hasta +100.
- Pista: −30 por pista; hay dos pistas visuales por pregunta.
- Nivel: Básico ×1, Intermedio ×1,25 y Avanzado ×1,5.
- Práctica no guarda récords; el desafío con semilla tampoco.

Los récords se guardan por modo (`classic`, `time` y `survival`) y se muestran en el inicio.

## Desafíos con semilla

El botón **Crear desafío del curso** copia un enlace con diez preguntas fijas:

```
https://tu-app/?reto=ABC123&c=0&l=1&k=0-1-2&s=metil,etil,ter-butil
```

- `reto` es la semilla: la misma semilla genera siempre las mismas preguntas y alternativas.
- `c` es la categoría (`all`, `0`, `1`, `2`, `3`).
- `l` es el nivel (`all`, `0`, `1`, `2`).
- `k` son los tipos de pregunta separados por guion (`0` escribir, `1` elegir nombre, `2` elegir estructura).
- `s` es la lista de sustituyentes permitidos, separados por coma. Si se abre un enlace antiguo sin `s`, se habilitan todos los sustituyentes.

Al abrir el enlace se juega directamente el desafío de 10 preguntas en modo Clásico. La configuración del enlace se usa solo para esa partida y no se guarda en el dispositivo. Los desafíos no cuentan para récords, pero sí para estadísticas y logros.

## Temas

El selector **Tema** del inicio guarda la elección en `no:theme` y la aplica antes del primer pintado para que no haya destellos. Las opciones son:

| Tema | Apariencia |
| --- | --- |
| Sistema | Claro u oscuro según el dispositivo |
| Claro / Oscuro | La paleta clásica de laboratorio |
| Océano | Azul profundo con cian |
| Bosque | Verde de invernadero |
| Atardecer | Malva cálido y durazno |
| Lavanda | Lila claro |
| Arena | Papel cálido y terracota |

Cada tema define las variables CSS de `:root`: fondos, texto, bordes y los colores de sustituyentes, cadena principal, aciertos y errores. Para agregar uno:

1. Añade el identificador a `ThemeId` y una entrada a `THEMES` en `src/lib/theme.ts` (nombre, ayuda y colores de la muestra).
2. Agrega el bloque `:root[data-theme="tu-tema"]` en `src/styles.css` con todas las variables y su `color-scheme`.
3. Suma el color de fondo al mapa de `index.html` para la barra del navegador.
4. `src/App.test.tsx` revisa que el tema se aplique y se recuerde; `npm test` avisa si algo queda mal.

## Guía de nomenclatura

La pantalla **Guía** reúne las reglas que usa la app: reglas por familia, prefijos de cadena principal, sustituyentes frecuentes, multiplicadores y orden alfabético, y geometría cis/trans y E/Z. Se abre desde el inicio y queda registrada en las estadísticas para el logro correspondiente.

## Dónde agregar cosas

- **Un sustituyente nuevo:** agrégalo al tipo `Sub`, al constructor de ramas y al generador de `src/lib/chem.ts`; incorpóralo a `SUB_VALUES` en `src/lib/config.ts`, a la lista de selección en `src/components/Home.tsx`, a la guía y a la validación de `src/lib/questions.ts`. Las pruebas de `chem.test.ts` revisan nombres y aceptación.
- **Una familia nueva:** amplía `Spec`, `chem.ts` (generación, nombre, opciones), `CatId`/`CAT_VALUES` en `types.ts` y `config.ts`, `CAT_INFO` y `RULES` en `constants.ts`, y las estadísticas/logros por categoría.
- **Un nivel nuevo:** `LevelId`/`LEVEL_VALUES`, `LEVEL_INFO` y la generación en `chem.ts`; el multiplicador de puntaje está en `scoring.ts`.
- **Un tipo de pregunta nuevo:** amplía `kinds` en `types.ts`/`config.ts`/`constants.ts`, la generación en `questions.ts`, el componente de respuesta en `src/components/` y su uso en `Game.tsx`.
- **Cualquier idea de química:** conviene partir por `lib/` y recién después la interfaz.

## Logros

Los logros son opcionales: el usuario los activa en la pantalla **Logros**. Hay cuatro niveles al estilo de los trofeos (bronce, plata, oro y platino), tres logros secretos y un platino que se desbloquea al conseguir todos los demás.

Las estadísticas se registran siempre en el navegador, así que lo jugado antes de activar los logros también cuenta. Al activarlos se desbloquea lo que ya estaba cumplido y los avisos aparecen como notificaciones breves.

Para agregar un logro:

1. Si necesita un contador nuevo, súmalo en `src/lib/stats.ts` (`Stats`, `emptyStats`, `sanitizeStats`, `mergeStats` y donde se actualice, normalmente `recordAnswer` o `recordGame`).
2. Agrega una entrada a `ACHIEVEMENTS` en `src/lib/achievements.ts` con su nivel y su `goal`, que devuelve `[avance, meta]`.
3. `npm test` revisa que todos los logros se puedan alcanzar y que el platino llegue al final.

## Copia de progreso

La pantalla **Copia de progreso** exporta e importa récords, errores por repasar, estadísticas y logros, para pasar de un dispositivo a otro. Se puede usar un archivo `.json` o un código de texto para copiar y pegar. La configuración del juego no se incluye.

La misma pantalla permite **borrar todo el avance** del dispositivo. Pide confirmación con una advertencia y elimina récords, errores, estadísticas y logros; la configuración del juego, la preferencia de logros y el tema se conservan.

Al importar se combina con lo que ya hay: se conserva el mejor valor de cada récord y de cada contador, se juntan los errores y los logros, y no se borra nada. Importar el mismo respaldo dos veces no duplica nada.

El formato lleva `app: "nomenclatura-organica"` y `v: 2`. Acepta respaldos v1 antiguos migrando sus contadores. Si el formato cambia, sube `SNAPSHOT_VERSION` en `src/lib/progress.ts` y migra los respaldos antiguos en `parseSnapshot`.

Claves de `localStorage`: `no:cfg`, `no:best`, `no:err`, `no:stats`, `no:ach`, `no:achOn` y `no:theme`.

## Sin conexión

El build genera `dist/sw.js` con la lista de archivos y una versión derivada de su contenido (`vite.config.ts` y `sw.template.js`). El primer visitante en línea deja todo en caché; después la app abre sin red. Las fuentes van incluidas en el paquete, no se piden a Google.

## Licencia

[MIT](LICENSE) © 2026 MycoPixel. Puedes usar, modificar y compartir el proyecto citando el aviso de copyright.

## Subir a GitHub

```bash
git init
git add .
git commit -m "Nomenclatura orgánica: versión inicial"
git branch -M main
git remote add origin https://github.com/MycoPixel/nomenclatura-organica.git
git push -u origin main
```

Antes, crea el repositorio vacío `nomenclatura-organica` en GitHub (sin README ni .gitignore, que ya vienen en el proyecto).

## Publicar en Vercel

1. En vercel.com, **Add New → Project** e importa el repositorio de GitHub.
2. Vercel detecta Vite solo: comando `npm run build`, carpeta de salida `dist`. No hace falta configurar nada más.
3. Cada `git push` a `main` publica una versión nueva; las ramas generan vistas previas.

Los récords, los errores a repasar, las estadísticas y los logros se guardan en el navegador de cada estudiante (localStorage); no hay servidor ni cuentas.
