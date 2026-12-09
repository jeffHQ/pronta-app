export interface Cliente {
  id: string
  tipo_documento: 'DNI' | 'CE' | 'RUC'
  numero_documento: string
  primer_apellido: string | null
  segundo_apellido: string | null
  nombres: string
  fecha_nacimiento: string | null // AAAA-MM-DD
  ruc: string | null
  razon_social: string | null
  direccion: string | null
  referencias: string | null
  distrito: string | null
  provincia: string | null
  region: string | null
  telefono_fijo: string | null
  celular: string | null
  correo: string | null
  fecha_vencimiento: string | null // vencimiento de la licencia
  /** Clave del portal SEL de SUCAMEC. Solo la ven administradores (RLS). */
  clave_sel: string | null
  notas: string | null
  extra: Record<string, unknown>
  creado_en?: string
  actualizado_en?: string
}

export type ClienteNuevo = Omit<Cliente, 'id' | 'creado_en' | 'actualizado_en'>

/** Campos editables del cliente, en el orden en que se muestran en el formulario. */
export const CAMPOS_CLIENTE: { id: Exclude<keyof ClienteNuevo, 'extra'>; etiqueta: string; tipo?: 'fecha' | 'correo' | 'largo' | 'clave'; requerido?: boolean }[] = [
  { id: 'tipo_documento', etiqueta: 'Tipo de documento', requerido: true },
  { id: 'numero_documento', etiqueta: 'N° de documento', requerido: true },
  { id: 'primer_apellido', etiqueta: 'Primer apellido' },
  { id: 'segundo_apellido', etiqueta: 'Segundo apellido' },
  { id: 'nombres', etiqueta: 'Nombres', requerido: true },
  { id: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'fecha' },
  { id: 'ruc', etiqueta: 'N° de RUC' },
  { id: 'razon_social', etiqueta: 'Razón social de la empresa' },
  { id: 'direccion', etiqueta: 'Dirección' },
  { id: 'referencias', etiqueta: 'Referencias' },
  { id: 'distrito', etiqueta: 'Distrito' },
  { id: 'provincia', etiqueta: 'Provincia' },
  { id: 'region', etiqueta: 'Región' },
  { id: 'telefono_fijo', etiqueta: 'Teléfono fijo' },
  { id: 'celular', etiqueta: 'Celular' },
  { id: 'correo', etiqueta: 'Correo electrónico', tipo: 'correo' },
  { id: 'fecha_vencimiento', etiqueta: 'Vencimiento de licencia', tipo: 'fecha' },
  { id: 'clave_sel', etiqueta: 'Clave SEL', tipo: 'clave' },
  { id: 'notas', etiqueta: 'Notas', tipo: 'largo' },
]

export function clienteVacio(): ClienteNuevo {
  return {
    tipo_documento: 'DNI',
    numero_documento: '',
    primer_apellido: '',
    segundo_apellido: null,
    nombres: '',
    fecha_nacimiento: null,
    ruc: null,
    razon_social: null,
    direccion: null,
    referencias: null,
    distrito: null,
    provincia: null,
    region: null,
    telefono_fijo: null,
    celular: null,
    correo: null,
    fecha_vencimiento: null,
    clave_sel: null,
    notas: null,
    extra: {},
  }
}

export function nombreCompleto(c: Pick<Cliente, 'nombres' | 'primer_apellido' | 'segundo_apellido'>): string {
  return [c.nombres, c.primer_apellido, c.segundo_apellido].filter(Boolean).join(' ')
}
