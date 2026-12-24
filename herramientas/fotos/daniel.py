"""Recorta la foto real de Daniel (fondo negro puro) y le da la luz del mar.

Sin IA: son los pixeles de la foto. No cambia rostro ni cuerpo; solo quita el
fondo, tiñe las sombras hacia el morado de la escena y enciende el contorno.

    python herramientas/fotos/daniel.py <foto.jpg> public/home/daniel.webp

La foto original no se sube al repositorio (la tiene el propietario).
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

entrada, salida = sys.argv[1:3]
foto = Image.open(entrada).convert("RGB").crop((0, 0, 1478, 2360)).resize((1034, 1651), Image.LANCZOS)

# El fondo es lo negro que toca el borde (la camiseta es oscura, no negra).
negro = Image.fromarray(((np.asarray(foto).max(axis=2) <= 9) * 255).astype(np.uint8))
lienzo = Image.new("L", (foto.width + 2, foto.height + 2), 255)
lienzo.paste(negro, (1, 1))
ImageDraw.floodfill(lienzo, (0, 0), 128)
fondo = np.asarray(lienzo)[1:-1, 1:-1] == 128
figura = Image.fromarray(((~fondo) * 255).astype(np.uint8))
figura = figura.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.3))
alfa = np.asarray(figura).astype(np.float32) / 255

rgb = np.asarray(foto).astype(np.float32) / 255
luz = (rgb @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
sombra = np.clip(1 - luz * 1.9, 0, 1) ** 1.3
rgb = np.clip(rgb, 0, 1) ** 0.9
rgb = rgb * np.array([0.98, 0.93, 1.04]) + sombra * np.array([0.06, 0.02, 0.165])

# Contraluz: arriba y a la derecha llega la luz de la superficie (lila); a la
# izquierda, un resto del atardecer (naranja).
suave = np.asarray(figura.filter(ImageFilter.GaussianBlur(12))).astype(np.float32) / 255
gy, gx = np.gradient(suave)
borde = np.clip(1 - suave, 0, 1) * alfa
lila = np.clip(-gx, 0, None) * 30
arriba = np.clip(gy, 0, None) * 28
naranja = np.clip(gx, 0, None) * 12
rgb += (borde * (lila + arriba))[..., None] * np.array([0.60, 0.42, 1.0])
rgb += (borde * naranja)[..., None] * np.array([1.0, 0.52, 0.22])

out = np.dstack([np.clip(rgb, 0, 1), alfa])
Image.fromarray((out * 255).astype(np.uint8), "RGBA").save(salida, quality=84, method=6)
print(salida, foto.size)
