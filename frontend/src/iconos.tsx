import type { SVGProps } from 'react'

type NombreIcono =
  | 'grafico'
  | 'flecha'
  | 'externo'
  | 'chevron'
  | 'buscar'
  | 'libro'
  | 'contexto'
  | 'reloj'
  | 'informacion'

type PropsIcono = SVGProps<SVGSVGElement> & { nombre: NombreIcono }

export default function Icono({ nombre, ...props }: PropsIcono) {
  const trazos = {
    grafico: (
      <>
        <path d="M4 18V6M4 18h16" />
        <path d="m8 13 4-5 4 3 4-7" />
      </>
    ),
    flecha: (
      <>
        <path d="M4 12h15M13 6l6 6-6 6" />
      </>
    ),
    externo: (
      <>
        <path d="M14 4h6v6M20 4 10 14" />
        <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" />
      </>
    ),
    chevron: <path d="m8 5 7 7-7 7" />,
    buscar: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    libro: (
      <>
        <path d="M12 5v15M12 5C9 3 5 3 3 4v14c3-1 6-1 9 2 3-3 6-3 9-2V4c-2-1-6-1-9 1Z" />
      </>
    ),
    contexto: (
      <>
        <path d="M4 5h16v11H9l-5 4V5Z" />
        <path d="M8 9h8M8 12h5" />
      </>
    ),
    reloj: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    informacion: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7v.1" />
      </>
    ),
  }

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {trazos[nombre]}
    </svg>
  )
}
