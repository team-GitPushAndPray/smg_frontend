import { useCallback, useEffect, useRef, useState } from 'react'
import { analizarPostulacion } from '../services/postulacionesService'
import { getErrorAnalisisIa } from '../utils/erroresIa'
import { getAnalisisGuardado, getErrorAnalizarPostulacion } from '../utils/postulaciones'
import { useToast } from './useToast'

/** @import { Postulacion } from '../types/postulaciones' */

/*
 * "Analizar" / "Reintentar" / "Re-analizar" de la ficha: POST /postulaciones/:id/analizar, que responde recién al
 * terminar (de 5 a 40 s). Al volver, el análisis se escribe en la postulación en pantalla con `actualizar` (la de
 * usePostulacion), sin recargar la página:
 * - COMPLETADO: aviso de éxito con el puntaje.
 * - ERROR (el back responde 200 con `error_detalle`): aviso rojo con el motivo en palabras simples (getErrorAnalisisIa,
 *   nunca el texto crudo de la IA); el bloque muestra el error.
 * - El pedido falla (sin conexión, back caído o cortado por tiempo, 404): aviso rojo y el análisis anterior queda como
 *   estaba. 401 y 403 los avisa apiFetch.
 * `analizando(id)` dice si esa postulación tiene un análisis en curso (un segundo clic no manda otro POST). Si
 * mientras tanto se abre otra postulación, el resultado no pisa la nueva ni se avisa: al volver, la ficha lo pide de
 * nuevo y el bloque sigue "Analizando" hasta que termine
 * @param {{
 *   postulacionId: number | null,
 *   actualizar: (cambio: (actual: Postulacion) => Postulacion) => void,
 * }} opciones
 */
export function useAnalizarPostulacion({ postulacionId, actualizar }) {
  const { showToast } = useToast()
  // La ref es la fuente de verdad (dos clics seguidos); el estado, la copia para pintar
  const enCursoRef = useRef(/** @type {Set<number>} */ (new Set()))
  const [enCurso, setEnCurso] = useState(/** @type {Set<number>} */ (new Set()))
  const actualRef = useRef(postulacionId)
  const montadoRef = useRef(true)

  useEffect(() => {
    actualRef.current = postulacionId
  }, [postulacionId])

  useEffect(() => {
    montadoRef.current = true
    return () => {
      montadoRef.current = false
    }
  }, [])

  const marcar = useCallback((id, activo) => {
    if (activo) enCursoRef.current.add(id)
    else enCursoRef.current.delete(id)
    if (montadoRef.current) setEnCurso(new Set(enCursoRef.current))
  }, [])

  const analizar = useCallback(
    async (id) => {
      if (enCursoRef.current.has(id)) return
      marcar(id, true)
      const sigueEnPantalla = () => montadoRef.current && actualRef.current === id

      try {
        const analisis = getAnalisisGuardado(await analizarPostulacion(id))
        actualizar((actual) => (actual.id === id ? { ...actual, analisis } : actual))
        if (!sigueEnPantalla()) return
        if (analisis.estado === 'COMPLETADO') {
          showToast(`Análisis listo: ${analisis.puntaje ?? '—'} de 100`, { tipo: 'exito' })
        } else {
          showToast(`No se pudo analizar el CV. ${getErrorAnalisisIa(analisis.error_detalle).mensaje}`)
        }
      } catch (error) {
        if (!sigueEnPantalla()) return
        const mensaje = getErrorAnalizarPostulacion(error)
        if (mensaje) showToast(mensaje)
      } finally {
        marcar(id, false)
      }
    },
    [actualizar, marcar, showToast],
  )

  const analizando = useCallback((id) => enCurso.has(id), [enCurso])

  return { analizar, analizando }
}
