import { ChevronRight, CircleAlert, Mic, Square, TriangleAlert } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useChecklist } from '../../../hooks/useChecklist'
import { useDictado } from '../../../hooks/useDictado'
import {
  agregarDictado,
  getAyudaObservaciones,
  getItemsAnormales,
  LARGO_NOMBRE,
  MAX_FOTOS,
  MAX_OBSERVACIONES,
  textoAvisoAnormales,
  textoFaltaCierre,
  validarNombre,
} from '../../../utils/checklists'
import EnvioAlert from '../EnvioAlert'
import FieldScreen from '../FieldScreen'
import FotoSlot from '../FotoSlot'
import MainAction from '../MainAction'

/*
 * Nombre o apellido del responsable: con mayúscula automática y el teclado de nombres. "Muy corto" se muestra al
 * salir del input (o de entrada, si vuelve del borrador), para no marcar error con la primera letra
 */
function NombreInput({ ref, label, autoComplete, enterKeyHint, onEnter, value, onChange }) {
  const inputId = useId()
  const errorId = useId()
  const [salioDelInput, setSalioDelInput] = useState(() => value.trim() !== '')
  const validacion = validarNombre(value)

  let error = null
  if (validacion === 'corto' && salioDelInput) error = `Escribí al menos ${LARGO_NOMBRE.min} letras.`
  else if (validacion === 'largo') error = `Escribí hasta ${LARGO_NOMBRE.max} letras.`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-lg font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        type="text"
        autoCapitalize="words"
        autoComplete={autoComplete}
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint={enterKeyHint}
        maxLength={LARGO_NOMBRE.max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => setSalioDelInput(true)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          onEnter(event.currentTarget)
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className="campo-input text-lg"
      />
      <p id={errorId} aria-live="polite" className="flex items-start gap-2 font-medium text-brand-700">
        {error && (
          <>
            <CircleAlert size={22} strokeWidth={2} aria-hidden="true" className="mt-px shrink-0" />
            {error}
          </>
        )}
      </p>
    </div>
  )
}

/*
 * Último paso: observaciones (opcionales), fotos y quién hizo la revisión. Si hay ítems Anormales y las observaciones
 * están vacías, un aviso pide contar qué les pasa, sin frenar. Sin la foto o sin nombre y apellido no se avanza.
 * Si el responsable ya se sabe (el usuario de la sesión, en un alquiler), no se pide.
 * Las observaciones también se pueden dictar con la voz, si el navegador lo permite: cada frase se suma en un
 * renglón nuevo y se puede corregir a mano.
 * Los datos van al borrador; las fotos quedan solo en memoria (si se retoma un borrador, se piden de nuevo).
 * El botón lleva a la revisión, desde donde se envía
 */
export default function CierreStep({ header }) {
  const { opcion, datos, pideResponsable, actualizarDatos, avanzar, fotos, fotosPerdidas, ponerFoto, quitarFoto } =
    useChecklist()
  const observacionesId = useId()
  const ayudaId = useId()
  const contadorId = useId()
  const responsableId = useId()
  const apellidoRef = useRef(null)
  const dictado = useDictado((texto) =>
    actualizarDatos({ observaciones: agregarDictado(datos.observaciones, texto) }),
  )

  const anormales = getItemsAnormales(opcion?.items ?? [], datos.respuestas)
  const mostrarAviso = anormales.length > 0 && datos.observaciones.trim() === ''
  const nombreOk = !pideResponsable || validarNombre(datos.nombre) === 'ok'
  const apellidoOk = !pideResponsable || validarNombre(datos.apellido) === 'ok'
  const fotoOk = fotos.length > 0

  const accion =
    fotoOk && nombreOk && apellidoOk ? (
      <MainAction label="Revisar y enviar" icon={ChevronRight} onClick={avanzar} />
    ) : (
      <MainAction label={textoFaltaCierre({ fotoOk, nombreOk, apellidoOk })} disabled />
    )

  return (
    <FieldScreen header={header} footer={accion}>
      <h1 className="text-2xl font-semibold text-balance">Terminá y enviá</h1>
      <EnvioAlert />

      <section className="flex flex-col gap-2">
        <label htmlFor={observacionesId} className="text-lg font-medium">
          Observaciones <span className="font-normal text-neutral-700">(opcional)</span>
        </label>
        <p id={ayudaId} className="text-pretty text-neutral-700">
          {getAyudaObservaciones(opcion?.tipo)}
        </p>
        <textarea
          id={observacionesId}
          rows={5}
          maxLength={MAX_OBSERVACIONES}
          value={datos.observaciones}
          onChange={(event) => actualizarDatos({ observaciones: event.target.value })}
          aria-describedby={`${ayudaId} ${contadorId}`}
          className="campo-input block resize-y py-3"
        />
        <div className="flex items-center gap-3">
          {dictado.soportado && (
            <button
              type="button"
              onClick={dictado.escuchando ? dictado.detener : dictado.empezar}
              data-escuchando={dictado.escuchando || undefined}
              className="campo-dictar"
            >
              {dictado.escuchando ? (
                <Square size={18} strokeWidth={2} fill="currentColor" aria-hidden="true" />
              ) : (
                <Mic size={22} strokeWidth={2} aria-hidden="true" />
              )}
              {dictado.escuchando ? 'Detener' : 'Dictar'}
            </button>
          )}
          <p id={contadorId} className="ml-auto text-neutral-700 tabular-nums">
            {datos.observaciones.length}/{MAX_OBSERVACIONES}
          </p>
        </div>

        {/* Mientras escucha muestra lo que va entendiendo; al terminar la frase, pasa al campo */}
        <div aria-live="polite" className="empty:hidden">
          {dictado.escuchando && (
            <p className="flex items-start gap-2 font-medium text-brand-700">
              <Mic size={22} strokeWidth={2} aria-hidden="true" className="mt-px shrink-0 motion-safe:animate-pulse" />
              Escuchando… Al terminar, tocá "Detener".
            </p>
          )}
          {!dictado.escuchando && dictado.error && (
            <p className="flex items-start gap-2 font-medium text-brand-700">
              <CircleAlert size={22} strokeWidth={2} aria-hidden="true" className="mt-px shrink-0" />
              {dictado.error}
            </p>
          )}
        </div>
        {dictado.escuchando && dictado.parcial && (
          <p className="text-pretty text-neutral-700 italic">{dictado.parcial}</p>
        )}

        {mostrarAviso && (
          <p role="status" className="campo-card flex items-start gap-3 border-brand-200 bg-brand-50 p-4 text-pretty">
            <TriangleAlert size={22} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0 text-brand-700" />
            {textoAvisoAnormales(anormales)}
          </p>
        )}
      </section>

      {/* Un lugar por foto posible: con una foto, el de agregar desaparece y queda "Sacar otra" */}
      <section aria-label="Fotos" className="flex flex-col gap-4">
        {Array.from({ length: MAX_FOTOS }, (_, indice) => (
          <FotoSlot
            key={indice}
            foto={fotos[indice] ?? null}
            nombre={`foto-${indice + 1}.jpg`}
            perdida={fotosPerdidas}
            onFoto={(foto) => ponerFoto(indice, foto)}
            onQuitar={() => quitarFoto(indice)}
          />
        ))}
      </section>

      {pideResponsable && (
        <section aria-labelledby={responsableId} className="flex flex-col gap-3">
          <h2 id={responsableId} className="text-xl font-semibold text-balance">
            ¿Quién hizo la revisión?
          </h2>
          {/* "Siguiente" del teclado pasa al apellido; en el apellido, lo cierra */}
          <NombreInput
            label="Nombre"
            autoComplete="given-name"
            enterKeyHint="next"
            onEnter={() => apellidoRef.current?.focus()}
            value={datos.nombre}
            onChange={(nombre) => actualizarDatos({ nombre })}
          />
          <NombreInput
            ref={apellidoRef}
            label="Apellido"
            autoComplete="family-name"
            enterKeyHint="done"
            onEnter={(input) => input.blur()}
            value={datos.apellido}
            onChange={(apellido) => actualizarDatos({ apellido })}
          />
        </section>
      )}
    </FieldScreen>
  )
}
