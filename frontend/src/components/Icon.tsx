import type { CSSProperties } from 'react';

const paths: Record<string, string[]> = {
  image: ['M3 4h18v16H3z','m3 16 5-5 4 4 3-3 6 6','M15 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0'],
  grid: ['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6M8 13h8M8 17h6'],
  building: ['M4 21V5l8-3 8 3v16M2 21h20M9 21v-5h6v5M8 7h1m6 0h1M8 11h1m6 0h1'],
  layers: ['m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5'],
  book: ['M12 6v15M12 6C9 3 5 3 2 5v14c3-2 7-2 10 1 3-3 7-3 10-1V5c-3-2-7-2-10 1Z'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 3a4 4 0 0 1 0 8'],
  shield: ['m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6z', 'm8 12 3 3 5-6'],
  history: ['M3 11a9 9 0 1 1 2.6 7M3 4v7h7M12 7v5l3 2'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2'],
  check: ['M22 11v1a10 10 0 1 1-6-9', 'm9 11 3 3L22 4'],
  arrow: ['M5 12h14m-6-6 6 6-6 6'],
  external: ['M15 3h6v6M10 14 21 3M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'],
  menu: ['M4 6h16M4 12h16M4 18h16'],
  close: ['m6 6 12 12M6 18 18 6'],
  refresh: ['M20 7a9 9 0 0 0-15-2L2 8M2 2v6h6M4 17a9 9 0 0 0 15 2l3-3M22 22v-6h-6'],
  search: ['M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M16 16l5 5'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
  'eye-off': ['m3 3 18 18M10.6 5.1 12 5c6.5 0 10 7 10 7a20 20 0 0 1-3 3.8M6.3 6.3A22 22 0 0 0 2 12s3.5 7 10 7a12 12 0 0 0 5.7-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2'],
  trash: ['M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7'],
  chevron: ['m9 5 7 7-7 7'],
  'chevron-down': ['m6 9 6 6 6-6'],
  'arrow-left': ['M19 12H5m6-6-6 6 6 6'],
  'arrow-up': ['M12 19V5m-6 6 6-6 6 6'],
  location: ['M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z','M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0'],
  link: ['m10 13 4-4M8 15l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M16 9l1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0'],
  archive: ['M4 8h16v12H4zM3 3h18v5H3zM9 12h6'],
  share: ['M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0','m8.5 10.5 7-4M8.5 13.5l7 4'],
};
export default function Icon({ name, size = 20, style, className = "" }: { name: string; size?: number; style?: CSSProperties; className?: string }) {
  return <svg className={"ui-icon "+className} focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>{(paths[name] ?? paths.file).map((path, index) => <path key={index} d={path}/>)}</svg>;
}
