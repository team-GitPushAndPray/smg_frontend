import { apiFetch, toQuery } from './api'

/*
 * Equipos del panel (módulo máquinas): a diferencia del catálogo, llegan todos, sin importar estado ni actividad.
 * El DELETE no borra: da de baja. Errores: 400 si el body o los filtros no pasan la validación; 404 si el equipo
 * no existe; 409 si choca con otro equipo o si está dado de baja (no admite cambios).
 * Para mostrarlos se usa getErrorEquipo() (utils/equipos.js).
 */

/*
 * Listado paginado, ordenado por código interno (lo define el back). `filtros`, todos opcionales:
 * { search, tipo, estado, categoriaId, activo, page, limit }. Devuelve { equipos, meta: { total, page, limit } }
 */
export async function listarEquipos(filtros, { signal } = {}) {
  const respuesta = await apiFetch(`/equipos${toQuery(filtros)}`, { signal })
  return {
    equipos: Array.isArray(respuesta?.data) ? respuesta.data : [],
    meta: { total: respuesta?.meta?.total ?? 0, page: respuesta?.meta?.page ?? 1, limit: respuesta?.meta?.limit ?? 0 },
  }
}

export function obtenerEquipo(id, { signal } = {}) {
  return apiFetch(`/equipos/${id}`, { signal })
}

export function crearEquipo(datos) {
  return apiFetch('/equipos', { method: 'POST', body: datos })
}

// `cambios`: solo los campos a modificar
export function editarEquipo(id, cambios) {
  return apiFetch(`/equipos/${id}`, { method: 'PATCH', body: cambios })
}

// Horas de motor de una máquina: un entero que no puede ser menor a las actuales (si no, 400). Devuelve el equipo
export function actualizarHoras(id, horas) {
  return apiFetch(`/equipos/${id}/horas`, { method: 'PATCH', body: { horasMotorActual: horas } })
}

// `estado`: una de las claves de ESTADOS_EQUIPO (utils/equipos.js). Devuelve el equipo
export function cambiarEstado(id, estado) {
  return apiFetch(`/equipos/${id}/estado`, { method: 'PATCH', body: { estado } })
}

// Baja lógica: el equipo se conserva con su historial, pero sale del inventario y del catálogo. Responde 204
export function darDeBaja(id) {
  return apiFetch(`/equipos/${id}`, { method: 'DELETE' })
}

/*
 * Foto del equipo (una sola: la nueva reemplaza a la anterior). `archivo` es el JPEG ya comprimido por
 * prepararFotoEquipo (utils/equipos.js): el back acepta JPG, PNG o WEBP de hasta 4 MB (si no, 400). Devuelve el
 * equipo con su nueva `fotoUrl`
 */
export function subirFotoEquipo(id, archivo) {
  const datos = new FormData()
  datos.append('foto', archivo)
  return apiFetch(`/equipos/${id}/foto`, { method: 'PATCH', body: datos })
}
