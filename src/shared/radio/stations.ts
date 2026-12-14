/**
 * Emisora que suena en la app.
 *
 * Todo lo que cambia si Zeno.FM renombra o mueve el stream está aquí: el resto
 * del código solo usa `RADIO_STATION`. El `streamUrl` es el MP3 público que
 * entrega Zeno (128 kbps, CORS abierto) y `sourceUrl` la ficha de la emisora,
 * que enlazamos para dar atribución.
 */
export interface RadioStation {
  id: string
  name: string
  subtitle: string
  streamUrl: string
  sourceUrl: string
}

export const RADIO_STATION: RadioStation = {
  id: 'k-dst',
  name: 'K-DST',
  subtitle: 'GTA San Andreas',
  streamUrl: 'https://stream.zeno.fm/tk2wnlyanpstv',
  sourceUrl: 'https://zeno.fm/radio/k-dst-gta-san-andreas/',
}
