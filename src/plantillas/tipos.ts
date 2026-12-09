import type { Cliente } from '../lib/cliente'
import type { Escritura } from '../lib/rellenar-xlsx'

/**
 * Una plantilla describe un Excel original y en qué celdas va cada dato.
 * Para agregar un formato nuevo: copia el .xlsx a public/plantillas/, crea un
 * archivo como formato-03.ts y regístralo en plantillas/index.ts.
 *
 * Una celda se escribe como "J9" (hoja principal) o "Hoja1!T3" (otra hoja).
 */

interface CampoBase {
  id: string
  etiqueta: string
  ayuda?: string
}

export interface CampoTexto extends CampoBase {
  tipo: 'texto'
  celda: string
  /** Valor inicial a partir del cliente. */
  desde?: (c: Cliente) => string | null | undefined
  /** Se escribe en mayúsculas (letra imprenta). Por defecto: sí. */
  mayusculas?: boolean
  multilinea?: boolean
}

export interface CampoFecha extends CampoBase {
  tipo: 'fecha'
  /** Fecha completa "DD/MM/AAAA" en una sola celda... */
  celda?: string
  /** ...o día, mes y año en celdas separadas. */
  partes?: { dia: string; mes: string; anio: string }
  desde?: (c: Cliente) => string | null | undefined // AAAA-MM-DD
}

/** Casilla que se marca con "X". */
export interface CampoMarca extends CampoBase {
  tipo: 'marca'
  celda: string
  desde?: (c: Cliente) => boolean
}

/** Elección única: se escribe "X" en la celda de la opción elegida. */
export interface CampoOpcion extends CampoBase {
  tipo: 'opcion'
  opciones: { valor: string; etiqueta: string; celda?: string }[]
  desde?: (c: Cliente) => string | null | undefined
}

export type Campo = CampoTexto | CampoFecha | CampoMarca | CampoOpcion

export interface Seccion {
  titulo: string
  campos: Campo[]
}

export type Valores = Record<string, string | boolean>

export interface Plantilla {
  id: string
  nombre: string
  descripcion?: string
  /** Ruta dentro de public/, p. ej. "plantillas/formato-03.xlsx". */
  archivo: string
  hojaPrincipal: string
  secciones: Seccion[]
  nombreArchivo: (c: Cliente) => string
  /** Escrituras adicionales que dependen de varios campos. */
  extras?: (v: Valores, c: Cliente) => Escritura[]
}
