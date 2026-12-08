import { useCallback, useEffect, useRef, useState } from 'react'
import { obtenerChecklistEquipo } from '../services/historialService'
import { CAMPO_CHECKLIST_ALQUILER, claveComprobante } from '../utils/alquileres'
import { useToast } from './useToast'

/** @import { AlquilerEquipo, TipoChecklistAlquiler } from '../types/alquileres' */

/*
 * Comprobante en PDF de la entrega, la devolución o las dos de un equipo alquilado. `exportar(equipo, tipos)` pide el
 * checklist completo de cada etapa (respuestas, observaciones y fotos; GET del historial del equipo, que pide ver
 * Máquinas) y deja listo el `comprobante` ({ equipo, checklists: { ENTREGA?, DEVOLUCION? }, emitido }) para imprimir.
 * `preparando` es la clave del comprobante pedido (claveComprobante) desde que se pide hasta que se cierra el diálogo:
 * mientras tanto no se puede pedir otro. `terminar` se llama al cerrar el diálogo. Si falla la red se avisa con un
 * toast y se puede volver a intentar
 */
export function useComprobanteAlquiler() {
  const { showToast } = useToast()
  const [preparando, setPreparando] = useState(/** @type {string | null} */ (null))
  const [comprobante, setComprobante] = useState(null)
  const controllerRef = useRef(null)

  // Salir de la pantalla mientras se pide corta los pedidos que falten
  useEffect(() => () => controllerRef.current?.abort(), [])

  const exportar = useCallback(
    /**
     * @param {AlquilerEquipo} equipo
     * @param {TipoChecklistAlquiler[]} tipos En el orden en que van en la hoja
     */
    async (equipo, tipos) => {
      if (preparando) return
      const controller = new AbortController()
      controllerRef.current = controller
      setPreparando(claveComprobante(equipo.id, tipos))

      try {
        const checklists = await Promise.all(
          tipos.map((tipo) =>
            obtenerChecklistEquipo(equipo.id, equipo[CAMPO_CHECKLIST_ALQUILER[tipo]].checklist_id, {
              signal: controller.signal,
            }),
          ),
        )
        if (controller.signal.aborted) return
        setComprobante({
          equipo,
          checklists: Object.fromEntries(tipos.map((tipo, index) => [tipo, checklists[index]])),
          emitido: new Date(),
        })
      } catch {
        if (controller.signal.aborted) return
        setPreparando(null)
        showToast('No pudimos preparar el PDF. Revisá tu conexión e intentá de nuevo.')
      }
    },
    [preparando, showToast],
  )

  const terminar = useCallback(() => {
    setComprobante(null)
    setPreparando(null)
  }, [])

  return { preparando, comprobante, exportar, terminar }
}
