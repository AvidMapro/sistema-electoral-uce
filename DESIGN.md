# DESIGN.md — Sistema de Diseño Editorial Suizo (Electoral UCE)

Inspirado en la artesanía de interfaces de **details.so/inspo** y la metodología de reglas explícitas y auditoría visual de **Elia Kuratli**.

## 1. Principios Rectores
- **Autoridad serena:** Un sistema electoral exige sobriedad institucional, claridad tipográfica y cero distracciones decorativas.
- **95 % neutrales, 5 % señal:** Superficies de papel arquitectónico (`#F6F6F3` y `#FFFFFF`) con líneas de `1px` (`#E4E4DE`). El color solo comunica estado o pertenencia de lista.
- **Alineación tabular y ritmo:** Todos los conteos, porcentajes, códigos (`UCE-XXXX`), cédulas y rangos (`A–C`) usan fuente monoespaciada con `tabular-nums`.

## 2. Tokens de Color
| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F6F6F3` | Fondo general (papel arquitectónico cálido) |
| `--bg-surface` | `#FFFFFF` | Paneles, papeletas y tablas |
| `--bg-subtle` | `#EFEFEA` | Hover sutil, filas alternas, bloques secundarios |
| `--border-hairline` | `#E4E4DE` | Bordes y divisores estructurales de `1px` |
| `--border-strong` | `#141413` | Selección activa, foco, indicador de pestaña |
| `--ink-primary` | `#141413` | Texto principal y botón primario |
| `--ink-secondary` | `#57564F` | Descripciones y subtítulos |
| `--ink-muted` | `#66655D` | Metadatos, etiquetas técnicas y numerales |
| `--accent-crimson` | `#9B1C1C` | Sello institucional puntual y alertas de anulación |
| `--accent-live` | `#15803D` | Exclusivamente punto indicador de proceso abierto y estado electo |

## 3. Tipografía
- **Display Editorial:** `Instrument Serif` (fallback `Georgia, serif`) para títulos principales y números de lista.
- **Interfaz / Cuerpo:** `Inter` (fallback `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) con tracking ajustado (`-0.012em`).
- **Datos / Códigos:** `JetBrains Mono` (fallback `ui-monospace, SFMono-Regular, monospace`) con `font-variant-numeric: tabular-nums`.

## 4. Patrones Prohibidos (Anti-AI-Slop)
- **Prohibido:** Hero oscuro con degradado azul/morado (`bg-gradient-to-br from-slate-900 via-blue-950`).
- **Prohibido:** Tarjetas translúcidas "glassmorphism" flotando dentro del hero.
- **Prohibido:** Cápsulas promocionales con íconos de escudo o estrellas.
- **Prohibido:** Cuadros numerados multicolor (`1` azul, `2` verde, `3` ámbar, `4` morado).
- **Prohibido:** Bordes muy redondeados (`rounded-2xl`, `rounded-3xl`) con sombras difusas genéricas. Usar geometría arquitectónica (`rounded-[4px]` a `rounded-[6px]`) y líneas de `1px`.
- **Prohibido:** Íconos redundantes en cada enlace de navegación, botón o título.
