import { ChevronDown, CircleAlert, History, Info, LoaderCircle, RefreshCw, RotateCw, Sparkles } from 'lucide-react'
import { getErrorAnalisisIa } from '../../utils/erroresIa'
import { formatFechaHoraArgentina } from '../../utils/notificaciones'
import { getAfinidad } from '../../utils/postulaciones'

/** @import { Postulacion } from '../../types/postulaciones' */

const textStrong = 'text-black dark:text-white'
const textSoft = 'text-neutral-800 dark:text-neutral-200'
const textMuted = 'text-neutral-600 dark:text-neutral-400'
// Bloque dentro de la card: tinte sin vidrio, para no apilar una segunda capa
const bloque = 'rounded-control bg-black/[0.035] dark:bg-white/[0.06]'
const tituloSeccion = `text-xs font-medium tracking-wide uppercase ${textMuted}`

const AVISO_IA = 'El puntaje es una recomendación generada por IA; la decisión final es de la empresa.'

function Analizando() {
  return (
    <div className={`flex items-center gap-3 px-4 py-5 ${bloque}`}>
      <LoaderCircle
        size={20}
        strokeWidth={1.75}
        aria-hidden="true"
        className="shrink-0 animate-spin text-brand-700 motion-reduce:animate-none dark:text-brand-300"
      />
      <div className="flex flex-col gap-0.5">
        <p role="status" className={`font-medium ${textStrong}`}>
          Analizando el CV…
        </p>
        <p className={`text-sm ${textMuted}`}>Puede tardar unos segundos.</p>
      </div>
    </div>
  )
}

// Puntaje grande con el tinte y el texto de su franja (los mismos pares que el badge de la bandeja: pasan AA)
function Puntaje({ puntaje, franja }) {
  return (
    <div className={`flex items-center gap-4 rounded-control px-4 py-3 ${franja.className}`}>
      <p className="flex items-baseline gap-1 tabular-nums">
        <span className="text-4xl leading-none font-semibold tracking-tight">{puntaje}</span>
        <span className="text-sm font-medium opacity-80">/100</span>
        <span className="sr-only">: {franja.label.toLowerCase()}</span>
      </p>
      <p aria-hidden="true" className="font-semibold">
        {franja.label}
      </p>
    </div>
  )
}

/*
 * Motivo de un análisis en ERROR: qué pasó y qué hacer, en palabras simples. Si el back guardó el mensaje crudo de la
 * IA, queda plegado en "Detalle técnico" (sirve para soporte, sin ensuciar la ficha)
 */
function ErrorAnalisis({ detalle }) {
  const { mensaje, tecnico } = getErrorAnalisisIa(detalle)
  return (
    <div className="flex gap-3 rounded-control bg-brand-600/[0.06] p-4 ring-1 ring-brand-600/15 ring-inset dark:bg-brand-500/10 dark:ring-brand-400/20">
      <CircleAlert
        size={20}
        strokeWidth={1.75}
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-brand-700 dark:text-brand-300"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold text-brand-700 dark:text-brand-300">No se pudo analizar</p>
        <p className={`text-sm text-pretty ${textSoft}`}>{mensaje}</p>
        {tecnico && (
          <details className="group">
            <summary
              className={`interactive -ml-2 inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-control px-2 text-xs font-medium hover:text-black dark:hover:text-white [&::-webkit-details-marker]:hidden ${textMuted}`}
            >
              Detalle técnico
              <ChevronDown
                size={14}
                strokeWidth={2}
                aria-hidden="true"
                className="transition-transform duration-200 ease-glass group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="rounded-control bg-black/5 px-3 py-2 font-mono text-xs break-all text-neutral-700 dark:bg-white/10 dark:text-neutral-300">
              {tecnico}
            </p>
          </details>
        )}
      </div>
    </div>
  )
}

function Texto({ titulo, children }) {
  if (!children?.trim()) return null
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className={tituloSeccion}>{titulo}</h3>
      <p className={`leading-relaxed text-pretty break-words whitespace-pre-line ${textSoft}`}>{children.trim()}</p>
    </section>
  )
}

/**
 * Bloque "Análisis con IA" de la ficha del postulante, en la columna del CV:
 * - Completado: puntaje grande con el color y la etiqueta de su franja, el resumen de la experiencia, la justificación
 *   y el pie "Analizado el dd/mm/aaaa hh:mm · {modelo}" (hora de Argentina). Si cambiaron los requisitos de la
 *   vacante después del análisis, el badge "Desactualizado".
 * - Pendiente (o sin registro): "Esta postulación todavía no fue analizada" y "Analizar".
 * - Error: "No se pudo analizar" con el motivo en palabras simples (y el detalle técnico plegado) y "Reintentar".
 * - Analizando: spinner en lugar del contenido.
 * La acción (Analizar / Reintentar / Re-analizar, según el estado; las tres son el mismo POST) solo se ve con
 * `canEdit`. El aviso de que el puntaje lo genera la IA está siempre a la vista
 * @param {{ postulacion: Postulacion, canEdit: boolean, analizando: boolean, onAnalizar: () => void }} props
 */
export default function AnalisisIaPostulacion({ postulacion, canEdit, analizando, onAnalizar }) {
  const afinidad = getAfinidad(postulacion)
  const analisis = postulacion.analisis

  let contenido
  if (analizando) {
    contenido = <Analizando />
  } else if (afinidad.tipo === 'puntaje') {
    const pie = [`Analizado el ${formatFechaHoraArgentina(analisis.analizado_en)}`, analisis.modelo?.trim()]
      .filter(Boolean)
      .join(' · ')
    contenido = (
      <>
        <div className="flex flex-col items-start gap-3">
          <Puntaje puntaje={afinidad.puntaje} franja={afinidad.franja} />
          {afinidad.desactualizado && (
            <p className="inline-flex items-start gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-pretty text-neutral-800 ring-1 ring-neutral-500 ring-inset dark:text-neutral-200 dark:ring-neutral-400">
              <History size={14} strokeWidth={2} aria-hidden="true" className="mt-px shrink-0" />
              Desactualizado: cambiaron los requisitos de la vacante
            </p>
          )}
        </div>
        <Texto titulo="Resumen de la experiencia">{analisis.resumen_experiencia}</Texto>
        <Texto titulo="Justificación del puntaje">{analisis.justificacion}</Texto>
        <div className="flex flex-col gap-3 border-t border-black/5 pt-4 dark:border-white/10">
          <p className={`text-sm text-pretty break-words ${textMuted}`}>{pie}</p>
          {canEdit && (
            <button type="button" onClick={onAnalizar} className="btn-tonal w-full px-4 text-sm">
              <RefreshCw size={16} strokeWidth={1.75} aria-hidden="true" />
              Re-analizar
            </button>
          )}
        </div>
      </>
    )
  } else if (afinidad.tipo === 'error') {
    contenido = (
      <div className="flex flex-col gap-3">
        <ErrorAnalisis detalle={afinidad.detalle} />
        {canEdit && (
          <button type="button" onClick={onAnalizar} className="btn-tonal w-full px-4 text-sm">
            <RotateCw size={16} strokeWidth={1.75} aria-hidden="true" />
            Reintentar
          </button>
        )}
      </div>
    )
  } else {
    contenido = (
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <p className={`font-medium ${textStrong}`}>Esta postulación todavía no fue analizada</p>
          <p className={`text-sm text-pretty ${textMuted}`}>
            {canEdit
              ? 'Analizala para ver su puntaje de afinidad, un resumen de su experiencia y la justificación.'
              : 'Cuando alguien con permiso de edición la analice, el resultado va a aparecer acá.'}
          </p>
        </div>
        {canEdit && (
          <button type="button" onClick={onAnalizar} className="btn-primary w-full px-4 text-sm">
            <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
            Analizar
          </button>
        )}
      </div>
    )
  }

  return (
    <section
      aria-labelledby="analisis-ia-postulante"
      aria-busy={analizando}
      className="glass flex flex-col gap-4 p-6 sm:p-8"
    >
      <div className="flex items-center gap-3">
        <span className="icon-badge">
          <Sparkles size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h2 id="analisis-ia-postulante" className="text-lg font-semibold">
          Análisis con IA
        </h2>
      </div>

      {contenido}

      <p className={`flex items-start gap-2 text-xs text-pretty ${textMuted}`}>
        <Info size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
        <span>{AVISO_IA}</span>
      </p>
    </section>
  )
}
