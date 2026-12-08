import { contacto, ubicacion } from '../../data/empresa'
import {
  formatFechaAlquiler,
  horasDeUso,
  TIPOS_CHECKLIST_ALQUILER,
  TIPOS_EQUIPO_ALQUILER,
  tituloComprobante,
} from '../../utils/alquileres'
import { describirAnormales, formatFechaChecklist, formatHorasChecklist } from '../../utils/historial'
import { ContenidoChecklist } from './InformeChecklistDetalle'

/** @import { AlquilerDetalle, AlquilerEquipo, TipoChecklistAlquiler } from '../../types/alquileres' */

// Teléfono de la empresa en el comprobante: el de logística, que es quien coordina entregas y devoluciones
const TELEFONO_EMPRESA = contacto.find(({ icono }) => icono === 'logistica')?.telefonos[0]?.numero

/*
 * Bloque de conformidad de cada etapa. En la entrega la empresa entrega y el cliente recibe; en la devolución, al revés.
 * La firma de la empresa lleva precargada la aclaración con el responsable del checklist
 */
const CONFORMIDAD = Object.freeze({
  ENTREGA: {
    texto:
      'El cliente recibe el equipo detallado en este comprobante en las condiciones registradas en la entrega, incluidas las observaciones y las fotos.',
    firmas: [
      { rol: 'Entregó', parte: 'Por la empresa', empresa: true },
      { rol: 'Recibió', parte: 'Por el cliente', empresa: false },
    ],
  },
  DEVOLUCION: {
    texto:
      'La empresa recibe de vuelta el equipo detallado en este comprobante en las condiciones registradas en la devolución, incluidas las observaciones y las fotos.',
    firmas: [
      { rol: 'Entregó', parte: 'Por el cliente', empresa: false },
      { rol: 'Recibió', parte: 'Por la empresa', empresa: true },
    ],
  },
})

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : ''
}

function unir(partes, separador) {
  return partes.map(texto).filter(Boolean).join(separador)
}

// Un dato en papel. Sin valor, "—": el comprobante deja ver qué no se cargó. `span` ocupa más de una columna
function Dato({ label, value, span = '' }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${span}`}>
      <dt className="text-xs text-neutral-700">{label}</dt>
      <dd className={value ? 'font-medium break-words tabular-nums' : 'text-neutral-700'}>{value || '—'}</dd>
    </div>
  )
}

// Encabezado: la empresa con su dirección y teléfono, la fecha de emisión, el título y el número de alquiler
function Encabezado({ titulo, alquilerId, emitido }) {
  const momento = formatFechaChecklist(emitido.toISOString())
  const direccion = `${ubicacion.direccion}, ${ubicacion.localidad} (${ubicacion.codigoPostal})`

  return (
    <header className="flex flex-col gap-3 border-b-2 border-black pb-4">
      <div className="flex items-start justify-between gap-4 text-xs text-neutral-700">
        <div className="flex flex-col gap-0.5">
          <p>
            <span className="font-semibold text-brand-700">SGM</span> · Sistema Integral de Gestión de Maquinaria
          </p>
          <p>{unir([direccion, TELEFONO_EMPRESA && `Tel. ${TELEFONO_EMPRESA}`], ' · ')}</p>
        </div>
        {momento && (
          <p className="shrink-0 tabular-nums">
            Emitido el {momento.fecha} a las {momento.hora}
          </p>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        <p className="shrink-0 text-lg font-semibold tabular-nums">Alquiler N.º {alquilerId}</p>
      </div>
    </header>
  )
}

// Cliente y obra: a quién se le alquila, dónde queda el equipo, con quién hablar allá y por cuánto tiempo
function DatosAlquiler({ alquiler }) {
  const cliente = alquiler.cliente ?? {}
  const coordenadas =
    alquiler.latitud != null && alquiler.longitud != null ? `${alquiler.latitud}, ${alquiler.longitud}` : ''

  return (
    <section className="flex flex-col gap-2">
      <h2 className="impresion-titulo">Cliente y obra</h2>
      <dl className="grid grid-cols-3 gap-x-4 gap-y-3">
        <Dato label="Cliente" value={texto(cliente.razon_social)} />
        <Dato label="CUIT" value={texto(cliente.cuit)} />
        <Dato label="Teléfono" value={texto(cliente.telefono)} />
        <Dato label="Dirección" value={unir([cliente.direccion, cliente.localidad], ', ')} span="col-span-2" />
        <Dato label="Email" value={texto(cliente.email)} />
        <Dato label="Ubicación de la obra" value={texto(alquiler.ubicacion_referencia)} span="col-span-2" />
        <Dato label="Coordenadas" value={coordenadas} />
        <Dato
          label="Contacto en obra"
          value={unir([alquiler.contacto_obra_nombre, alquiler.contacto_obra_telefono], ' · ')}
        />
        <Dato label="Inicio" value={formatFechaAlquiler(alquiler.fecha_inicio)} />
        <Dato label="Fin prevista" value={formatFechaAlquiler(alquiler.fecha_fin_prevista)} />
      </dl>
    </section>
  )
}

/*
 * El equipo. Con las dos etapas y si es máquina, también las horas de motor al entregar y al devolver y las que se
 * usaron durante el alquiler
 */
function DatosEquipo({ equipo, checklists, esMaquina }) {
  const { ENTREGA: entrega, DEVOLUCION: devolucion } = checklists
  const conHoras = esMaquina && entrega && devolucion
  const uso = conHoras ? horasDeUso(entrega.horasMotor, devolucion.horasMotor) : null

  return (
    <section className="flex flex-col gap-2">
      <h2 className="impresion-titulo">Equipo</h2>
      <dl className="grid grid-cols-4 gap-x-4 gap-y-3">
        <Dato label="Código interno" value={texto(equipo.codigo_interno)} />
        <Dato label="Tipo" value={TIPOS_EQUIPO_ALQUILER[equipo.tipo] ?? texto(equipo.tipo)} />
        <Dato label="Categoría" value={texto(equipo.categoria)} />
        <Dato label="Marca" value={texto(equipo.marca)} />
        {conHoras && (
          <>
            <Dato label="Horas al entregar" value={horas(entrega.horasMotor)} />
            <Dato label="Horas al devolver" value={horas(devolucion.horasMotor)} />
            <Dato label="Horas de uso" value={uso != null ? formatHorasChecklist(uso, true) : ''} />
          </>
        )}
      </dl>
    </section>
  )
}

function horas(valor) {
  return valor != null ? formatHorasChecklist(valor, true) : ''
}

// Un renglón para completar a mano; `valor` lo deja escrito (la aclaración de la empresa)
function Renglon({ label, valor = '' }) {
  return (
    <p className="flex items-end gap-2">
      <span className="shrink-0 text-xs text-neutral-700">{label}</span>
      <span className="min-h-6 flex-1 border-b border-neutral-500 pb-0.5 font-medium">{valor}</span>
    </p>
  )
}

// Conformidad de una etapa: el texto y una firma por cada parte (firma, aclaración y DNI), sin cortarse entre hojas
function Conformidad({ tipo, responsable }) {
  const { texto: leyenda, firmas } = CONFORMIDAD[tipo]
  return (
    <section className="flex break-inside-avoid flex-col gap-2">
      <h3 className="impresion-titulo">Conformidad</h3>
      <p className="leading-relaxed text-pretty">{leyenda}</p>
      <div className="grid grid-cols-2 gap-10 pt-14">
        {firmas.map(({ rol, parte, empresa }) => (
          <div key={rol} className="flex flex-col gap-3">
            <div className="border-t border-black pt-1.5">
              <p className="font-semibold">
                {rol} <span className="font-normal text-neutral-700">· {parte}</span>
              </p>
              <p className="text-xs text-neutral-700">Firma</p>
            </div>
            <Renglon label="Aclaración" valor={empresa ? responsable : ''} />
            <Renglon label="DNI" />
          </div>
        ))}
      </div>
    </section>
  )
}

/*
 * Una etapa (entrega o devolución): título con el número de checklist (y, por si la hoja se separa, el alquiler y el
 * equipo), sus datos, el checklist completo y la conformidad. `nuevaHoja` la empieza en otra hoja
 */
function Etapa({ tipo, checklist, esMaquina, alquilerId, codigo, nuevaHoja }) {
  const momento = formatFechaChecklist(checklist.fecha)

  return (
    <section className={`flex flex-col gap-6 ${nuevaHoja ? 'break-before-page' : ''}`}>
      <div className="flex items-baseline justify-between gap-4 border-b border-neutral-400 pb-1.5">
        <h2 className="text-xl font-semibold tracking-tight break-after-avoid">{TIPOS_CHECKLIST_ALQUILER[tipo]}</h2>
        <p className="text-xs text-neutral-700 tabular-nums">
          {unir([`Alquiler N.º ${alquilerId}`, codigo, checklist.id != null && `Checklist N.º ${checklist.id}`], ' · ')}
        </p>
      </div>

      <dl className={`grid gap-4 ${esMaquina ? 'grid-cols-4' : 'grid-cols-3'}`}>
        <Dato label="Fecha y hora" value={momento ? `${momento.fecha} · ${momento.hora}` : ''} />
        {esMaquina && <Dato label="Horas de motor" value={horas(checklist.horasMotor)} />}
        <Dato label="Responsable" value={checklist.responsable} />
        <Dato label="Resultado" value={describirAnormales(checklist.respuestas)} />
      </dl>

      <ContenidoChecklist checklist={checklist} titulo="h3" />

      <Conformidad tipo={tipo} responsable={checklist.responsable} />
    </section>
  )
}

/**
 * Comprobante de la entrega, la devolución o las dos de un equipo alquilado, para imprimir o guardar como PDF y que lo
 * firmen las partes: sirve de constancia en papel. Lleva la empresa, el alquiler (cliente, obra y fechas), el equipo y,
 * por cada etapa, el checklist completo (con fotos) y la conformidad con las firmas. Con las dos etapas, la devolución
 * arranca en otra hoja. Va dentro de HojaImpresion, que espera a que carguen las fotos antes de abrir el diálogo
 * @param {{
 *   alquiler: AlquilerDetalle,
 *   equipo: AlquilerEquipo,
 *   checklists: Partial<Record<TipoChecklistAlquiler, object>>,
 *   emitido: Date,
 * }} props
 */
export default function ComprobanteAlquiler({ alquiler, equipo, checklists, emitido }) {
  const esMaquina = equipo.tipo === 'MAQUINA'
  const tipos = Object.keys(CONFORMIDAD).filter((tipo) => checklists[tipo])

  return (
    <>
      <Encabezado titulo={tituloComprobante(tipos)} alquilerId={alquiler.id} emitido={emitido} />
      <DatosAlquiler alquiler={alquiler} />
      <DatosEquipo equipo={equipo} checklists={checklists} esMaquina={esMaquina} />
      {tipos.map((tipo, index) => (
        <Etapa
          key={tipo}
          tipo={tipo}
          checklist={checklists[tipo]}
          esMaquina={esMaquina}
          alquilerId={alquiler.id}
          codigo={equipo.codigo_interno}
          nuevaHoja={index > 0}
        />
      ))}
    </>
  )
}
