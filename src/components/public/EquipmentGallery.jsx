import EquipmentPhoto from './EquipmentPhoto'

/*
 * Galería del detalle de un equipo: su foto o, si no tiene o no carga, el ícono del tipo de equipo
 * (como en las tarjetas del catálogo). Por ahora hay una sola foto por equipo.
 * La proporción va en el contenedor para que no se estire a la altura del panel de al lado
 */
export default function EquipmentGallery({ foto, nombre, esAditamento }) {
  return (
    <div className="glass aspect-4/3 overflow-hidden">
      <EquipmentPhoto
        key={foto}
        foto={foto}
        nombre={nombre}
        esAditamento={esAditamento}
        variante="detalle"
        className="size-full"
      />
    </div>
  )
}

// Marcador con la forma de la galería mientras carga el equipo
export function EquipmentGallerySkeleton() {
  return (
    <div aria-hidden="true" className="glass grid aspect-4/3 place-items-center">
      <span className="size-28 animate-pulse rounded-card bg-black/5 sm:size-36 dark:bg-white/10" />
    </div>
  )
}
