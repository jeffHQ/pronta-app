import type { Plantilla } from './tipos'

/**
 * FORMATO N°03 (SUCAMEC, DAMMR-FMT-01 v01):
 * Licencias y emisión de tarjeta de propiedad de armas de fuego.
 */
export const formato03: Plantilla = {
  id: 'formato-03',
  nombre: 'FORMATO N°03',
  descripcion: 'Licencias y emisión de tarjeta de propiedad de armas de fuego',
  archivo: 'plantillas/formato-03.xlsx',
  hojaPrincipal: 'FORMATO N°03',
  nombreArchivo: (c) => `FORMATO 03 - ${[c.primer_apellido, c.nombres].filter(Boolean).join(' ')} - ${c.numero_documento}.xlsx`,
  secciones: [
    {
      titulo: 'I. Datos de la solicitud',
      campos: [
        { id: 'num_operacion', etiqueta: 'Número de operación (derecho de trámite)', tipo: 'texto', celda: 'J9' },
        { id: 'fecha_operacion', etiqueta: 'Fecha de operación', tipo: 'fecha', celda: 'AI9' },
        { id: 'tupa', etiqueta: 'N° TUPA', tipo: 'texto', celda: 'E12' },
        { id: 'procedimiento', etiqueta: 'Nombre del procedimiento/servicio', tipo: 'texto', celda: 'H12', multilinea: true },
        {
          id: 'modalidad',
          etiqueta: 'Modalidad solicitada',
          tipo: 'opcion',
          opciones: [
            { valor: 'defensa', etiqueta: 'Defensa personal', celda: 'P16' },
            { valor: 'deporte', etiqueta: 'Deporte y tiro recreativo', celda: 'X16' },
            { valor: 'seguridad', etiqueta: 'Seguridad y vigilancia', celda: 'AL16' },
            { valor: 'caza', etiqueta: 'Caza', celda: 'P19' },
            { valor: 'coleccion', etiqueta: 'Colección', celda: 'X19' },
            { valor: 'resguardo', etiqueta: 'Personal de resguardo / protección de personas', celda: 'AL19' },
            { valor: 'solidaria', etiqueta: 'Solidaria', celda: 'P22' },
            { valor: 'luaspe', etiqueta: 'LUASPE', celda: 'X22' },
          ],
        },
        {
          id: 'doc_adicional',
          etiqueta: '¿Documento adicional o subsanación sobre un trámite en curso?',
          tipo: 'opcion',
          opciones: [
            { valor: 'no', etiqueta: 'No', celda: 'X26' },
            { valor: 'si', etiqueta: 'Sí', celda: 'AA26' },
          ],
        },
        { id: 'num_expediente', etiqueta: 'N° de expediente u oficio (si marcó Sí)', tipo: 'texto', celda: 'AH25' },
        { id: 'constancia_examen', etiqueta: 'N° constancia de examen de manejo y tiro', tipo: 'texto', celda: 'F30' },
        { id: 'constancia_verificacion', etiqueta: 'N° constancia de verificación de datos de armas', tipo: 'texto', celda: 'X30' },
        { id: 'licencia_caza_num', etiqueta: 'N° licencia de caza deportiva', tipo: 'texto', celda: 'F34' },
        { id: 'licencia_caza_fecha', etiqueta: 'Fecha de expedición (licencia de caza)', tipo: 'fecha', celda: 'Q34' },
        { id: 'licencia_caza_depto', etiqueta: 'Departamento de emisión (licencia de caza)', tipo: 'texto', celda: 'AD34' },
        { id: 'club_num', etiqueta: 'N° constancia de club de tiro / asociación', tipo: 'texto', celda: 'F38' },
        { id: 'club_nombre', etiqueta: 'Nombre del club, asociación u organización', tipo: 'texto', celda: 'Y38' },
      ],
    },
    {
      titulo: 'II. Datos del solicitante',
      campos: [
        {
          id: 'sol_tipo_doc',
          etiqueta: 'Tipo de documento',
          tipo: 'opcion',
          opciones: [
            { valor: 'DNI', etiqueta: 'DNI', celda: 'H44' },
            { valor: 'CE', etiqueta: 'CE', celda: 'J44' },
          ],
          desde: (c) => (c.tipo_documento === 'RUC' ? '' : c.tipo_documento),
        },
        { id: 'sol_num_doc', etiqueta: 'N° de documento', tipo: 'texto', celda: 'F45', desde: (c) => (c.tipo_documento === 'RUC' ? '' : c.numero_documento) },
        { id: 'sol_ape1', etiqueta: 'Primer apellido', tipo: 'texto', celda: 'P44', desde: (c) => (c.tipo_documento === 'RUC' && c.razon_social === c.nombres ? '' : c.primer_apellido) },
        { id: 'sol_ape2', etiqueta: 'Segundo apellido', tipo: 'texto', celda: 'X44', desde: (c) => c.segundo_apellido },
        { id: 'sol_nombres', etiqueta: 'Nombres', tipo: 'texto', celda: 'AF44', desde: (c) => (c.tipo_documento === 'RUC' && c.razon_social === c.nombres ? '' : c.nombres) },
        {
          id: 'sol_fecha_nac',
          etiqueta: 'Fecha de nacimiento',
          tipo: 'fecha',
          partes: { dia: 'J47', mes: 'K47', anio: 'M47' },
          desde: (c) => c.fecha_nacimiento,
        },
        { id: 'sol_ruc', etiqueta: 'N° de RUC', tipo: 'texto', celda: 'E51', desde: (c) => c.ruc || (c.tipo_documento === 'RUC' ? c.numero_documento : '') },
        { id: 'sol_razon', etiqueta: 'Razón social de la empresa', tipo: 'texto', celda: 'P51', desde: (c) => c.razon_social },
      ],
    },
    {
      titulo: 'II. Personal operativo (agente de seguridad) o menor de edad',
      campos: [
        {
          id: 'op_tipo_doc',
          etiqueta: 'Tipo de documento',
          tipo: 'opcion',
          opciones: [
            { valor: 'DNI', etiqueta: 'DNI', celda: 'H56' },
            { valor: 'OTRO', etiqueta: 'Otro' },
          ],
        },
        { id: 'op_otro_doc', etiqueta: 'Otro documento (especificar)', tipo: 'texto', celda: 'J56' },
        { id: 'op_num_doc', etiqueta: 'N° de documento', tipo: 'texto', celda: 'F57' },
        { id: 'op_ape1', etiqueta: 'Primer apellido', tipo: 'texto', celda: 'P56' },
        { id: 'op_ape2', etiqueta: 'Segundo apellido', tipo: 'texto', celda: 'X56' },
        { id: 'op_nombres', etiqueta: 'Nombres', tipo: 'texto', celda: 'AF56' },
        { id: 'op_fecha_nac', etiqueta: 'Fecha de nacimiento', tipo: 'fecha', partes: { dia: 'J59', mes: 'K59', anio: 'M59' } },
      ],
    },
    {
      titulo: 'III. Dirección y datos de contacto',
      campos: [
        { id: 'direccion', etiqueta: 'Dirección', tipo: 'texto', celda: 'E64', multilinea: true, desde: (c) => c.direccion },
        { id: 'referencias', etiqueta: 'Referencias', tipo: 'texto', celda: 'AD64', multilinea: true, desde: (c) => c.referencias },
        { id: 'distrito', etiqueta: 'Distrito', tipo: 'texto', celda: 'E68', desde: (c) => c.distrito },
        { id: 'provincia', etiqueta: 'Provincia', tipo: 'texto', celda: 'R68', desde: (c) => c.provincia },
        { id: 'region', etiqueta: 'Región', tipo: 'texto', celda: 'AD68', desde: (c) => c.region },
        { id: 'telefono_fijo', etiqueta: 'Teléfono fijo', tipo: 'texto', celda: 'E73', desde: (c) => c.telefono_fijo },
        { id: 'celular', etiqueta: 'Celular', tipo: 'texto', celda: 'L73', desde: (c) => c.celular },
        { id: 'correo', etiqueta: 'Correo electrónico', tipo: 'texto', celda: 'T73', desde: (c) => c.correo },
      ],
    },
    {
      titulo: 'Autorización de notificación',
      campos: [
        {
          id: 'aut_correo',
          etiqueta: 'Notificaciones al correo electrónico registrado',
          tipo: 'marca',
          celda: 'E84',
          desde: (c) => !!c.correo,
        },
        {
          id: 'aut_celular',
          etiqueta: 'Avisos/alertas al celular registrado',
          tipo: 'marca',
          celda: 'E87',
          desde: (c) => !!c.celular,
        },
      ],
    },
    {
      titulo: 'Declaración jurada',
      campos: [
        { id: 'dj_art7', etiqueta: 'Cumplo con el Art. 7 de la Ley 30299 y su reglamento', tipo: 'marca', celda: 'E93' },
        { id: 'dj_posesion', etiqueta: 'Mantengo la efectiva posesión de mis armas (colección)', tipo: 'marca', celda: 'E94' },
        { id: 'dj_condiciones', etiqueta: 'Mantengo las condiciones de la licencia otorgada', tipo: 'marca', celda: 'E95' },
        { id: 'dj_menor', etiqueta: 'El menor cumple con el literal e) del Art. 7 (solidaria)', tipo: 'marca', celda: 'E96' },
        { id: 'dj_medidas', etiqueta: 'Adoptaré medidas de seguridad para mi hijo menor (solidaria)', tipo: 'marca', celda: 'E97' },
        { id: 'dj_ffaa', etiqueta: 'Soy o he sido miembro de las FF.AA. o la PNP', tipo: 'marca', celda: 'E98' },
        { id: 'dj_retiro', etiqueta: 'No he pasado al retiro por medida disciplinaria', tipo: 'marca', celda: 'E99' },
        {
          id: 'dj_situacion',
          etiqueta: 'Situación (FF.AA./PNP)',
          tipo: 'opcion',
          opciones: [
            { valor: 'actividad', etiqueta: 'Actividad', celda: 'P101' },
            { valor: 'retiro', etiqueta: 'Retiro', celda: 'Y101' },
            { valor: 'disponibilidad', etiqueta: 'Disponibilidad', celda: 'AH101' },
          ],
        },
        { id: 'servicio_anios', etiqueta: 'Tiempo de servicio: años', tipo: 'texto', celda: '' },
        { id: 'servicio_meses', etiqueta: 'Tiempo de servicio: meses', tipo: 'texto', celda: '' },
        { id: 'servicio_dias', etiqueta: 'Tiempo de servicio: días', tipo: 'texto', celda: '' },
      ],
    },
    {
      titulo: 'VI. Información adicional',
      campos: [{ id: 'info_adicional', etiqueta: 'Información adicional', tipo: 'texto', celda: 'E106', multilinea: true }],
    },
    {
      titulo: 'Hoja 2: Declaración jurada',
      campos: [
        { id: 'h1_art7', etiqueta: '1. Cumplo con el Art. 7 de la Ley 30299', tipo: 'marca', celda: 'Hoja1!T3' },
        { id: 'h1_posesion', etiqueta: '2. Mantengo la efectiva posesión de mis armas (colección)', tipo: 'marca', celda: 'Hoja1!T6' },
        { id: 'h1_oficial', etiqueta: '3. Brindo o brindé servicios como oficial o suboficial (FF.AA./PNP)', tipo: 'marca', celda: 'Hoja1!T12' },
      ],
    },
  ],
  extras: (v) => {
    const a = String(v.servicio_anios ?? '').trim()
    const m = String(v.servicio_meses ?? '').trim()
    const d = String(v.servicio_dias ?? '').trim()
    if (!a && !m && !d) return []
    const hueco = (x: string, n: number) => x || '_'.repeat(n)
    return [
      {
        hoja: 'FORMATO N°03',
        celda: 'E103',
        valor: `\n     * QUE TENGO O TUVE ${hueco(a, 5)} AÑOS ${hueco(m, 5)} MESES Y ${hueco(d, 4)} DÍAS DE SERVICIOS EFECTIVOS PRESTADOS A LA INSTITUCIÓN.\n`,
      },
    ]
  },
}
