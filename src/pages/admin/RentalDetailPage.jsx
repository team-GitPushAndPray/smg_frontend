import { ArrowLeft, Ban, CalendarPlus, CloudOff, KeyRound, MapPinned, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import AlquilerAccionModal from '../../components/admin/AlquilerAccionModal'
import AlquilerDetail, { AlquilerDetailSkeleton } from '../../components/admin/AlquilerDetail'
import ComprobanteAlquiler from '../../components/admin/ComprobanteAlquiler'
import HojaImpresion from '../../components/admin/HojaImpresion'
import PanelMessage from '../../components/admin/PanelMessage'
import { MODULOS, RUTAS_ALQUILERES } from '../../config/rutasPanel'
import { useAlquiler } from '../../hooks/useAlquiler'
import { useComprobanteAlquiler } from '../../hooks/useComprobanteAlquiler'
import { usePermiso } from '../../hooks/usePermiso'
import { ACCIONES_ALQUILER, getAccionesAlquiler, tituloComprobante } from '../../utils/alquileres'
import { getNombreArchivo } from '../../utils/historial'

const iconProps = { size: 18, strokeWidth: 1.75, 'aria-hidden': true }
const botonClass = 'flex-1 whitespace-nowrap sm:flex-none'

// Botones del encabezado: los que habilita getAccionesAlquiler (según el estado y la edición en Alquileres)
function AccionesAlquiler({ acciones: { prorrogar, ubicacion, anular }, onAccion }) {
  return (
    <>
      {prorrogar && (
        <button
          type="button"
          onClick={() => onAccion(ACCIONES_ALQUILER.PRORROGAR)}
          className={`btn-secondary ${botonClass}`}
        >
          <CalendarPlus {...iconProps} />
          Prorrogar
        </button>
      )}
      {ubicacion && (
        <button
          type="button"
          onClick={() => onAccion(ACCIONES_ALQUILER.UBICACION)}
          className={`btn-secondary ${botonClass}`}
        >
          <MapPinned {...iconProps} />
          Cambiar ubicación
        </button>
      )}
      {anular && (
        <button
          type="button"
          onClick={() => onAccion(ACCIONES_ALQUILER.ANULAR)}
          className={`btn-tonal ${botonClass}`}
        >
          <Ban {...iconProps} />
          Anular
        </button>
      )}
    </>
  )
}

/*
 * Nombre que el navegador propone para el PDF: "Comprobante de entrega 007 Alquiler 14 2026-12-07", con la fecha de
 * la última etapa que lleva
 */
function nombreComprobante(alquiler, { equipo, checklists }) {
  const tipos = Object.keys(checklists)
  const fecha = checklists[tipos.at(-1)]?.fecha
  return getNombreArchivo([tituloComprobante(tipos), equipo.codigo_interno, `Alquiler ${alquiler.id}`], fecha)
}

/*
 * /admin/alquileres/:id: todo un alquiler en una pantalla (GET /alquileres/:id): datos, cliente y, equipo por equipo,
 * qué ya se entregó, qué ya volvió y qué falta. Con edición en Alquileres y el alquiler en curso, cada equipo tiene
 * "Completar entrega" o "Completar devolución", que llevan a su checklist; sin edición se ve todo, de solo lectura.
 * Con edición, el encabezado tiene las únicas tres acciones que modifican un alquiler, cada una en su modal: Prorrogar
 * y Cambiar ubicación (PENDIENTE o ACTIVO) y Anular (solo PENDIENTE). Al terminar, el detalle se refresca sin pasar
 * por la carga. Si se llega desde el alta, el detalle viene en el state de la navegación y se muestra sin esperar.
 * Cada entrega o devolución hecha se puede exportar en PDF como comprobante para firmar (y las dos juntas): arma la
 * hoja y abre el diálogo de impresión. Como el checklist completo sale del historial del equipo, solo con Máquinas
 */
export default function RentalDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const { puedeEditar } = usePermiso(MODULOS.ALQUILERES)
  const { puedeVer: veMaquinas } = usePermiso(MODULOS.MAQUINAS)
  const { preparando, comprobante, exportar, terminar } = useComprobanteAlquiler()
  const { status, alquiler, retry, reload } = useAlquiler(id, location.state?.alquiler ?? null)
  // Modal abierto (una de ACCIONES_ALQUILER) o null
  const [accion, setAccion] = useState(/** @type {string | null} */ (null))

  // Fecha contra la que se calcula el vencimiento: la de cuando se abrió la pantalla
  const [hoy] = useState(() => new Date())

  // Desde el listado se llega con la página scrolleada: cada alquiler se ve desde arriba
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  let content
  if (status === 'loading') {
    content = (
      <div aria-busy="true">
        <p role="status" className="sr-only">
          Cargando alquiler…
        </p>
        <AlquilerDetailSkeleton />
      </div>
    )
  } else if (status === 'not-found') {
    content = (
      <PanelMessage
        titleAs="h1"
        icon={KeyRound}
        title="Alquiler no encontrado"
        description="El alquiler que buscás no existe. Revisá el enlace o buscalo en el listado."
      >
        <Link to={RUTAS_ALQUILERES.listado} className="btn-tonal">
          Volver a alquileres
        </Link>
      </PanelMessage>
    )
  } else if (status === 'error') {
    content = (
      <PanelMessage
        role="alert"
        titleAs="h1"
        icon={CloudOff}
        title="No pudimos cargar el alquiler"
        description="Revisá tu conexión o intentá de nuevo en unos minutos."
      >
        <button type="button" onClick={retry} className="btn-tonal">
          <RotateCw size={18} strokeWidth={1.75} aria-hidden="true" />
          Reintentar
        </button>
      </PanelMessage>
    )
  } else {
    const acciones = getAccionesAlquiler(alquiler.estado, puedeEditar)
    const hayAcciones = acciones.prorrogar || acciones.ubicacion || acciones.anular
    content = (
      <>
        <AlquilerDetail
          alquiler={alquiler}
          puedeEditar={puedeEditar}
          hoy={hoy}
          acciones={
            hayAcciones ? <AccionesAlquiler acciones={acciones} onAccion={setAccion} /> : null
          }
          comprobante={veMaquinas ? { preparando, exportar } : null}
        />
        <AlquilerAccionModal accion={accion} alquiler={alquiler} onClose={() => setAccion(null)} onDone={reload} />
      </>
    )
  }

  return (
    <article className="flex flex-col gap-4">
      <Link
        to={RUTAS_ALQUILERES.listado}
        className="interactive -ml-3 inline-flex min-h-11 items-center gap-2 self-start rounded-control px-3 text-sm font-medium text-neutral-700 hover:bg-black/5 hover:text-black dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
      >
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        Volver a alquileres
      </Link>

      {content}

      {alquiler && comprobante && (
        <HojaImpresion titulo={nombreComprobante(alquiler, comprobante)} onTerminar={terminar}>
          <ComprobanteAlquiler alquiler={alquiler} {...comprobante} />
        </HojaImpresion>
      )}
    </article>
  )
}
