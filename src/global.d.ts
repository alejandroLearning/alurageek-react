import type { CSSProperties, ReactNode } from 'react'

// <lord-icon> es una etiqueta personalizada que define el script del CDN de Lordicon.
// TypeScript no la conoce, así que la declaramos para poder usarla en JSX.
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'lord-icon': {
        src?: string
        trigger?: string
        colors?: string
        stroke?: string
        state?: string
        style?: CSSProperties
        children?: ReactNode
      }
    }
  }
}
