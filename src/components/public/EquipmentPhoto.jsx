import { Hammer, Tractor } from 'lucide-react'
import { useState } from 'react'
import { getUrlFoto, TRANSFORMACION_FOTO } from '../../utils/historial'

/*
 * Tamaño de la foto que se le pide a Cloudinary y del ícono de reemplazo, según dónde se muestra.
 * En la tarjeta la foto se carga diferida (hay muchas en la grilla); en el detalle está arriba de todo y va enseguida
 */
const VARIANTES = Object.freeze({
  tarjeta: {
    transformacion: TRANSFORMACION_FOTO.catalogo,
    loading: 'lazy',
    badgeClass: 'size-20',
    iconSize: 40,
  },
  detalle: {
    transformacion: TRANSFORMACION_FOTO.ampliada,
    loading: 'eager',
    badgeClass: 'size-28 sm:size-36',
    iconSize: 64,
  },
})

/*
 * Foto de un equipo del catálogo; si no tiene o no carga, el ícono de su tipo sobre el tinte del acento.
 * Ocupa todo su contenedor: la proporción (4:3) la define quien la usa.
 * Usarla con key={foto}, así si cambia la foto vuelve a intentar cargarla
 */
export default function EquipmentPhoto({ foto, nombre, esAditamento, variante = 'tarjeta', className = '' }) {
  const [hasError, setHasError] = useState(false)
  const { transformacion, loading, badgeClass, iconSize } = VARIANTES[variante]

  if (foto && !hasError) {
    return (
      <img
        src={getUrlFoto(foto, transformacion)}
        alt={nombre}
        loading={loading}
        decoding="async"
        onError={() => setHasError(true)}
        className={`bg-black/5 object-cover dark:bg-white/10 ${className}`}
      />
    )
  }

  const Icon = esAditamento ? Hammer : Tractor

  return (
    <div aria-hidden="true" className={`grid place-items-center ${className}`}>
      <span
        className={`${badgeClass} grid place-items-center rounded-card bg-brand-600/10 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400`}
      >
        <Icon size={iconSize} strokeWidth={1.25} />
      </span>
    </div>
  )
}
