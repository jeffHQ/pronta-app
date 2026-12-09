/**
 * Genera un Excel de prueba por cada plantilla con un cliente ficticio.
 * Uso: npm run test:plantillas  → archivos en salida-pruebas/
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DOMParser, XMLSerializer } from '@xmldom/xmldom'
import { clienteVacio, type Cliente } from '../src/lib/cliente'
import { PLANTILLAS, generarExcel, valoresIniciales } from '../src/plantillas'
import type { XmlDom } from '../src/lib/rellenar-xlsx'

const cliente: Cliente = {
  ...clienteVacio(),
  id: 'prueba',
  numero_documento: '12345678',
  primer_apellido: 'Pérez',
  segundo_apellido: 'Gómez',
  nombres: 'Juan Carlos',
  fecha_nacimiento: '1985-03-07',
  direccion: 'Av. Ejército 123, Dpto. 4',
  referencias: 'Frente al parque',
  distrito: 'Yanahuara',
  provincia: 'Arequipa',
  region: 'Arequipa',
  celular: '987654321',
  correo: 'juan.perez@ejemplo.com',
}

const dom = { DOMParser, XMLSerializer } as unknown as XmlDom
mkdirSync('salida-pruebas', { recursive: true })

for (const p of PLANTILLAS) {
  const bytes = readFileSync(join('public', p.archivo))
  const v = {
    ...valoresIniciales(p, cliente),
    num_operacion: '0123456',
    fecha_operacion: '2026-12-09',
    modalidad: 'defensa',
    doc_adicional: 'no',
    dj_art7: true,
    h1_art7: true,
    servicio_anios: '10',
  }
  const salida = await generarExcel(p, bytes, v, cliente, dom)
  const ruta = join('salida-pruebas', `${p.id}.xlsx`)
  writeFileSync(ruta, salida)
  console.log(`OK ${p.id} → ${ruta}`)
}
