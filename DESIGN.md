# DESIGN.md — Sistema Visual Contemporáneo (Inspirado en details.so/inspo)

Reconstrucción visual completa siguiendo los patrones observados directamente en **details.so/inspo** (*Details.so*, *Emblematica*, *PDA*, *Delta Cafés*) y el flujo de reglas + auditoría visual de **Elia Kuratli**.

## 1. Dirección Visual
- **Lienzo de galería puro (`#FFFFFF`)** combinado con **marcos estructurales gris humo (`#F4F4F5`, `rounded-[22px]`)** y piezas interiores blancas (`#FFFFFF`, `rounded-[16px]`) o **escenarios de alto contraste negro puro (`#0A0A0A`)** con acento puntual **lima técnico (`#D9F99D`)** para estado activo, selección confirmada y verificación.
- **Geometría de controles:** botones y filtros en **cápsula completa (`rounded-full`)** emparejados con botones circulares de dirección (`→`, `↗`), evitando rectángulos genéricos de plantilla SaaS.

## 2. Tipografía con Carácter Propio (Sin Inter ni Serif genérico)
- **Display / Titulares escultóricos:** `Bricolage Grotesque` (pesos `600`/`700`, tracking cerrado `-0.04em`, interlineado `0.96–1.05`).
- **Interfaz / Lectura:** `DM Sans` (`400`/`500`/`600`, tracking `-0.01em`).
- **Metadatos, códigos, cédulas y conteos:** `IBM Plex Mono` con `tabular-nums`.

## 3. Tokens de Color
| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--surface-page` | `#FFFFFF` | Lienzo principal de galería |
| `--surface-frame` | `#F4F4F5` | Contenedores marco de sección, inputs rellenos y cápsulas inactivas |
| `--surface-obsidian` | `#0A0A0A` | Escenarios destacados, tarjetas seleccionadas y botones primarios |
| `--accent-lime` | `#D9F99D` | Micro-señal de jornada abierta, cuadratura verificada y selección activa sobre negro |
| `--ink-primary` | `#0A0A0A` | Texto principal |
| `--ink-secondary` | `#52525B` | Texto de apoyo |
| `--ink-muted` | `#71717A` | Micro-etiquetas y metadatos |
