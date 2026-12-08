import { CircleAlert, ImageUp, LoaderCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import { useToast } from '../../hooks/useToast'
import { subirFotoEquipo } from '../../services/equiposService'
import { FOTO_EQUIPO, getErrorEquipo, getNombreEquipo, prepararFotoEquipo } from '../../utils/equipos'
import EquipmentPhoto from '../public/EquipmentPhoto'

const DADO_DE_BAJA = 'El equipo está dado de baja: ya no admite cambios.'

/*
 * Bloque "Foto" del detalle de un equipo: la foto que se ve en el catálogo o, si no tiene, el ícono de su tipo.
 * Con `canEdit` suma "Subir foto" o "Cambiar foto". Acepta cualquier imagen: se comprime a JPEG antes de enviarla
 * (prepararFotoEquipo) y, al subirla, `onSubida(equipo)` recibe el equipo que devuelve el back, con la foto nueva.
 * Un error de validación o de conexión se muestra debajo del botón. Un 409 (se dio de baja mientras tanto) o un 404
 * avisan y llaman a `onDesactualizado()` para volver a pedir el equipo. En 401 y 403 apiFetch ya avisó
 */
export default function EquipoFoto({ equipo, canEdit, onSubida, onDesactualizado }) {
  const { showToast } = useToast()
  const inputRef = useRef(null)
  const [isSubiendo, setIsSubiendo] = useState(false)
  const [error, setError] = useState('')
  const tieneFoto = Boolean(equipo.fotoUrl)

  const elegirArchivo = async (event) => {
    const archivo = event.target.files?.[0]
    // Se limpia para que elegir de nuevo el mismo archivo vuelva a disparar el cambio
    event.target.value = ''
    if (!archivo) return

    setError('')
    setIsSubiendo(true)
    try {
      const { foto, error: errorFoto } = await prepararFotoEquipo(archivo)
      if (errorFoto) {
        setError(errorFoto)
        return
      }
      const actualizado = await subirFotoEquipo(equipo.id, foto)
      showToast(tieneFoto ? 'Foto actualizada.' : 'Foto cargada.', { tipo: 'exito' })
      onSubida(actualizado)
    } catch (requestError) {
      const mensaje = getErrorEquipo(requestError)
      if (requestError.status === 409 || requestError.status === 404) {
        showToast(requestError.status === 409 ? DADO_DE_BAJA : mensaje)
        onDesactualizado()
      } else if (mensaje) {
        setError(mensaje)
      }
    } finally {
      setIsSubiendo(false)
    }
  }

  return (
    <section aria-labelledby="foto-equipo" className="glass flex flex-col gap-5 p-6 sm:p-8">
      <h2 id="foto-equipo" className="text-lg font-semibold">
        Foto
      </h2>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
        <div className="relative aspect-4/3 w-full overflow-hidden rounded-control sm:max-w-sm">
          <EquipmentPhoto
            key={equipo.fotoUrl}
            foto={equipo.fotoUrl}
            nombre={getNombreEquipo(equipo)}
            esAditamento={equipo.tipo === 'aditamento'}
            className="size-full"
          />
          {isSubiendo && (
            <div className="absolute inset-0 grid place-items-center bg-white/60 dark:bg-black/50">
              <LoaderCircle size={32} strokeWidth={1.75} aria-hidden="true" className="animate-spin" />
            </div>
          )}
        </div>

        {canEdit && (
          <div className="flex min-w-0 flex-col items-start gap-3">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Es la que se ve en el catálogo. Se ajusta el tamaño automáticamente al subirla.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={isSubiendo}
              className="btn-tonal"
            >
              {isSubiendo ? (
                <LoaderCircle size={18} strokeWidth={1.75} aria-hidden="true" className="animate-spin" />
              ) : (
                <ImageUp size={18} strokeWidth={1.75} aria-hidden="true" />
              )}
              {isSubiendo ? 'Subiendo…' : tieneFoto ? 'Cambiar foto' : 'Subir foto'}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept={FOTO_EQUIPO.accept}
              hidden
              onChange={elegirArchivo}
            />
            <p role="status" className="sr-only">
              {isSubiendo ? 'Subiendo foto…' : ''}
            </p>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-control bg-brand-600/10 px-3.5 py-3 text-sm text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
              >
                <CircleAlert size={18} strokeWidth={1.75} aria-hidden="true" className="mt-px shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
