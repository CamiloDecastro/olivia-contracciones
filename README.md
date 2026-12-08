# Olivia · Contracciones

Reloj de contracciones para Carolina y Camilo, en Bogotá. La interfaz está en español de Colombia. No tiene servidor: todo queda en el teléfono. No es un dispositivo médico y no reemplaza a la obstetra.

Olivia está en la ventana del 10 al 27 de diciembre de 2026, con 37 semanas o más.

## Abrirla

Hace falta un sitio estático. En esta carpeta:

```bash
python3 -m http.server 8765
```

Entra a `http://127.0.0.1:8765` desde el teléfono (misma red) o desde el computador. También sirve en cualquier hosting de archivos estáticos: la carpeta completa, con `index.html`, `sw.js`, el manifest y los íconos.

## Instalar en el iPhone

1. Ábrela en Safari.
2. Compartir → Agregar a inicio.
3. Ábrela desde el ícono. Queda a pantalla completa y sigue funcionando sin señal.

En Android, el navegador ofrece «Instalar» o «Agregar a la pantalla principal».

## Un solo archivo

`dist/contracciones.html` trae el CSS y el JavaScript adentro. Se puede abrir directo o subir ese único archivo. El registro también se guarda en el navegador. La versión instalable, con ícono y modo sin conexión, es la carpeta completa, no el archivo suelto.

Para regenerarlo:

```bash
node scripts/build-single.mjs
```

## Qué hace

- Un botón grande para empezar y terminar cada contracción. Muestra la duración y el tiempo desde la anterior.
- Registro con hora de inicio, duración e intervalo de inicio a inicio. Se puede corregir o borrar. Un toque de menos de 5 segundos no se guarda, y se puede deshacer.
- Promedios de la última hora y un gráfico simple.
- Alerta de la regla configurada. Por defecto es 5-1-1 (cada 5 minutos, de 1 minuto, durante 1 hora). Hay 4-1-1, 3-1-1 y valores propios. Avisa con «Se está acercando» y, cuando se cumple, con «Es hora de ir al hospital», sonido y vibración si el teléfono la tiene.
- ¿Qué está sintiendo?: tres salidas, «Ve al hospital / urgencias ahora», «Llama al médico» o «Puedes esperar en casa y seguir midiendo». Cruza lo que marcan con los tiempos. El botón Llamar usa el teléfono que guarden en Ajustes. En una emergencia, el 123.
- La pantalla se queda despierta mientras hay una contracción o contracciones recientes. Se puede apagar en Ajustes.
- Compartir o copiar un resumen para WhatsApp o para el médico.

## Modo prueba

Ajustes → Modo prueba. Ahí se simula una serie 5-1-1 (dispara la alerta), una serie que solo se acerca, o un ejemplo. Hay que borrar la simulación antes del parto de verdad. También se abre con `?prueba=1`.

## Pruebas

```bash
node --test test/logic.test.js
```

Cubre la regla 5-1-1, los presets, el promedio de inicio a inicio y el triaje de síntomas.
