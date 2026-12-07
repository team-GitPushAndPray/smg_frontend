import { useCallback, useEffect, useRef, useState } from 'react'

/*
 * Reconocimiento de voz del navegador (Web Speech API). Chrome, Edge y Safari lo traen (algunos con el prefijo
 * webkit); Firefox no. Solo anda en un contexto seguro (https o localhost): fuera de eso el micrófono se rechaza
 * siempre, así que se toma como no soportado y el campo queda para escribir, como siempre
 */
const Reconocimiento =
  typeof window !== 'undefined' && window.isSecureContext
    ? (window.SpeechRecognition ?? window.webkitSpeechRecognition)
    : undefined

const ERRORES = {
  'not-allowed': 'Para dictar, permití el uso del micrófono.',
  // En iPhone también sale si Siri y el Dictado están apagados, o si no se abrió en Safari
  'service-not-allowed':
    'Este navegador no deja dictar. En iPhone, abrilo en Safari y activá Siri o el Dictado. Si no, escribilo a mano.',
  'audio-capture': 'No encontramos el micrófono del dispositivo.',
  'no-speech': 'No te escuchamos. Tocá "Dictar" y hablá cerca del celular.',
  network: 'Para dictar hace falta conexión. Escribilo a mano o probá con señal.',
}
const ERROR_GENERICO = 'No se pudo dictar. Probá de nuevo o escribilo a mano.'

/*
 * Dictado por voz: cada toque en "Dictar" escucha una frase y, cuando se deja de hablar, entrega el texto con
 * `onTexto`. Devuelve:
 * - `soportado`: si el navegador puede dictar (si no, no se muestra el botón);
 * - `escuchando`, y `parcial`: lo que va reconociendo mientras se habla, para mostrarlo en vivo;
 * - `error`: por qué no se pudo dictar, listo para mostrar;
 * - `empezar` y `detener` (detener entrega lo que ya se dijo).
 * Al salir de la pantalla se corta sin entregar nada
 */
export function useDictado(onTexto, idioma = 'es-AR') {
  const [escuchando, setEscuchando] = useState(false)
  const [parcial, setParcial] = useState('')
  const [error, setError] = useState(/** @type {string | null} */ (null))
  const reconocimientoRef = useRef(null)
  // La última versión del callback, para que el texto se sume a lo que haya en el campo al terminar de hablar
  const onTextoRef = useRef(onTexto)

  useEffect(() => {
    onTextoRef.current = onTexto
  })

  // Al salir de la pantalla se corta sin entregar lo que se estaba dictando
  useEffect(
    () => () => {
      const reconocimiento = reconocimientoRef.current
      if (!reconocimiento) return
      reconocimiento.onend = null
      reconocimiento.abort()
    },
    [],
  )

  const detener = useCallback(() => reconocimientoRef.current?.stop(), [])

  const empezar = useCallback(() => {
    if (!Reconocimiento || reconocimientoRef.current) return

    const reconocimiento = new Reconocimiento()
    reconocimiento.lang = idioma
    reconocimiento.continuous = false
    reconocimiento.interimResults = true
    reconocimiento.maxAlternatives = 1

    /*
     * Es una sola frase por toque: `results` la trae entera. Safari en iPhone a veces nunca la marca como final,
     * así que lo último que entendió se entrega igual al terminar. Se entrega una sola vez por toque
     */
    let pendiente = ''
    let entregado = false
    const entregar = (texto) => {
      if (entregado || texto.trim() === '') return
      entregado = true
      onTextoRef.current(texto)
    }

    reconocimiento.onresult = (event) => {
      const resultados = Array.from(event.results)
      const texto = resultados.map((resultado) => resultado[0].transcript).join('')
      if (resultados.every((resultado) => resultado.isFinal)) {
        entregar(texto)
        setParcial('')
      } else {
        pendiente = texto
        setParcial(texto)
      }
    }
    reconocimiento.onerror = (event) => {
      if (event.error !== 'aborted') setError(ERRORES[event.error] ?? ERROR_GENERICO)
    }
    reconocimiento.onend = () => {
      entregar(pendiente)
      reconocimientoRef.current = null
      setEscuchando(false)
      setParcial('')
    }

    reconocimientoRef.current = reconocimiento
    setError(null)
    setParcial('')
    try {
      reconocimiento.start()
      setEscuchando(true)
    } catch {
      reconocimientoRef.current = null
      setError(ERROR_GENERICO)
    }
  }, [idioma])

  return { soportado: Boolean(Reconocimiento), escuchando, parcial, error, empezar, detener }
}
