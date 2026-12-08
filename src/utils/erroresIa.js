/*
 * Errores del análisis de CV con IA, en palabras del usuario.
 * Cuando un análisis falla, el back responde 200 con `estado: 'ERROR'` y guarda el motivo en `error_detalle`. Con
 * Claude, el back siempre guarda un mensaje propio ("La IA está saturada en este momento.", "La cuenta de IA no tiene
 * saldo.", etc.), que se reconoce por su frase.
 * Los análisis viejos, hechos con Gemini, pueden tener además el mensaje crudo de Google, por ejemplo:
 *   {"error":{"code":503,"message":"This model is currently experiencing high demand…","status":"UNAVAILABLE"}}
 * Esos se reconocen por el código HTTP o el `status` de Google que trae el texto. Esas reglas se mantienen mientras
 * queden análisis de Gemini en ERROR en la base.
 * Acá se lleva cualquiera de los dos a un mensaje claro y accionable. Lo que no se reconoce queda como un error
 * inesperado, con el texto original como detalle técnico
 */

const REINTENTAR = 'Intentá de nuevo en unos minutos.'
const AVISAR_ADMIN = 'Avisale al administrador del sistema.'

/*
 * Causas conocidas, en orden: gana la primera que coincide. `test` recibe el detalle en minúsculas y los códigos que
 * trae (el HTTP de "code": 503 y el de Google de "status": "UNAVAILABLE")
 */
const CAUSAS = [
  {
    test: ({ texto }) => texto.includes('descargar el cv'),
    mensaje: 'No pudimos abrir el CV del postulante para analizarlo. Revisá con "Ver CV" que el archivo abra.',
  },
  {
    test: ({ texto }) => texto.includes('ia no configurada') || texto.includes('no tiene saldo'),
    mensaje: `El análisis con IA no está disponible en este momento. ${AVISAR_ADMIN}`,
  },
  {
    test: ({ texto, codigo, status }) =>
      codigo === 429 || status === 'RESOURCE_EXHAUSTED' || /límite de consultas|quota|rate limit/.test(texto),
    mensaje: 'Se alcanzó el límite de consultas de la IA. Esperá un minuto y volvé a intentarlo.',
  },
  {
    test: ({ texto, codigo, status }) =>
      codigo === 504 || status === 'DEADLINE_EXCEEDED' || /tardó demasiado|timeout|timed out|aborted/.test(texto),
    mensaje: `La IA tardó demasiado en responder. ${REINTENTAR}`,
  },
  {
    test: ({ texto, codigo, status }) =>
      codigo === 503 ||
      status === 'UNAVAILABLE' ||
      /la ia está saturada|overloaded|high demand|unavailable/.test(texto),
    mensaje: `La IA está saturada por la demanda en este momento. ${REINTENTAR}`,
  },
  {
    test: ({ texto, codigo, status }) =>
      [401, 403].includes(codigo) ||
      ['UNAUTHENTICATED', 'PERMISSION_DENIED'].includes(status) ||
      /api key|api_key/.test(texto),
    mensaje: `La IA rechazó la consulta por un problema de configuración. ${AVISAR_ADMIN}`,
  },
  {
    test: ({ codigo, status }) => codigo === 404 || status === 'NOT_FOUND',
    mensaje: `El modelo de IA configurado no está disponible. ${AVISAR_ADMIN}`,
  },
  {
    test: ({ texto, codigo, status }) =>
      codigo === 400 ||
      ['INVALID_ARGUMENT', 'FAILED_PRECONDITION'].includes(status) ||
      texto.includes('la ia rechazó la consulta'),
    mensaje:
      'La IA no pudo leer el CV. Puede que el PDF esté dañado, protegido con contraseña o sea solo una imagen.',
  },
  {
    test: ({ texto }) => texto.includes('respuesta inválida'),
    mensaje: 'La IA devolvió una respuesta que no se pudo interpretar. Volvé a intentarlo.',
  },
  {
    test: ({ texto }) =>
      /no se pudo conectar con la ia|fetch failed|econnreset|enotfound|etimedout|network|socket/.test(texto),
    mensaje: `El servidor no pudo comunicarse con la IA. ${REINTENTAR}`,
  },
  {
    test: ({ codigo, status }) => (codigo !== null && codigo >= 500) || status === 'INTERNAL',
    mensaje: `El servicio de IA tuvo un error interno. ${REINTENTAR}`,
  },
]

const SIN_MOTIVO = 'La IA no informó el motivo.'
const INESPERADO = `Ocurrió un error inesperado al analizar el CV. ${REINTENTAR}`

// Mensajes propios del back que ya se leen bien: no hace falta mostrarlos además como detalle técnico
const PROPIOS_DEL_BACK = [
  'no se pudo descargar el cv',
  'ia no configurada',
  'la ia tardó demasiado en responder',
  'se alcanzó el límite de consultas',
  'la ia devolvió una respuesta inválida',
  'error desconocido al analizar',
  'la ia está saturada',
  'no se pudo conectar con la ia',
  'no tiene saldo',
  'la ia rechazó la consulta',
]

// Código HTTP ("code": 503, "status: 503", "got status: 503") y status de Google ("status": "UNAVAILABLE"), si vienen
function getCodigos(detalle) {
  const codigo = detalle.match(/"?(?:code|status)"?\s*:\s*(\d{3})\b/i)?.[1]
  const status = detalle.match(/"status"\s*:\s*"([A-Z_]+)"/)?.[1]
  return { codigo: codigo ? Number(codigo) : null, status: status ?? null }
}

/**
 * Motivo de un análisis en ERROR, para mostrar en la ficha, en la bandeja y en los avisos:
 * - `mensaje`: qué pasó y qué hacer, sin texto técnico.
 * - `tecnico`: el `error_detalle` tal cual, solo cuando aporta algo más que el mensaje (lo que respondió la IA); null
 *   si vino vacío o es un mensaje propio del back.
 * @param {string | null | undefined} detalle
 * @returns {{ mensaje: string, tecnico: string | null }}
 */
export function getErrorAnalisisIa(detalle) {
  const original = detalle?.trim()
  if (!original) return { mensaje: SIN_MOTIVO, tecnico: null }

  const texto = original.toLowerCase()
  const causa = CAUSAS.find(({ test }) => test({ texto, ...getCodigos(original) }))
  const esPropio = PROPIOS_DEL_BACK.some((frase) => texto.includes(frase))

  return { mensaje: causa?.mensaje ?? INESPERADO, tecnico: esPropio ? null : original }
}
