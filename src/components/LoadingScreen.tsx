const letters: Record<string, string> = {
  T: 'M0 0H36V12H24V50H12V12H0Z',
  I: 'M0 0H13V50H0Z',
  M: 'M0 0H14L22 21L30 0H44V50H32V23L24 41H20L12 23V50H0Z',
  B: 'M0 0H30L36 6V20L31 24L37 28V44L31 50H0ZM13 10V19H23V10ZM13 29V40H24V29Z',
  E: 'M0 0H34V11H13V19H31V30H13V39H34V50H0Z',
  R: 'M0 0H31L37 6V25L30 31L39 50H24L17 32H13V50H0ZM13 11V21H24V11Z',
  P: 'M0 0H31L37 6V28L31 34H13V50H0ZM13 11V23H24V11Z',
  A: 'M0 50L12 0H30L42 50H28L26 41H16L14 50ZM17 31H25L21 12Z',
  K: 'M0 0H13V19L25 0H40L24 24L40 50H24L13 30V50H0Z',
  L: 'M0 0H13V39H34V50H0Z',
  O: 'M0 6L6 0H33L39 6V44L33 50H6L0 44ZM13 11V39H26V11Z',
  W: 'M0 0H13L17 31L24 0H35L41 31L46 0H59L49 50H35L29 24L23 50H9Z',
};
function word(name: string, offsets: number[]) {
  return name.split('').map((char, i) => <path key={i} d={letters[char]} transform={'translate(' + offsets[i] + ' 0)'} />);
}

export function Crest() {
  return <svg viewBox="0 0 410 198" className="crest" role="img" aria-label="Timberpeak Plow" fill="#fff9e9" fillRule="evenodd">
    <circle cx="236" cy="41" r="36" fill="#ffad29"/>
    <path d="M30 81L135 36L153 46L202 6L259 54L281 37L375 81Z" fill="#102c42" stroke="#102c42" strokeWidth="6" strokeLinejoin="round"/>
    <path d="M32 81L135 36L151 46L143 53L133 48L112 66L124 50L74 76Z M103 81L202 6L260 55L246 62L211 32L235 67L200 42L184 55L191 36L142 78L161 55Z M221 81L281 37L374 81L298 56L314 71L280 53L263 72L268 59Z"/>
    <path d="M18 80L63 68L51 77ZM325 65L391 80L352 78Z" fill="#ffb429"/>
    <g transform="translate(20 89) skewX(-10)">
      {word('TIMBERPEAK', [0,40,57,105,146,184,227,268,304,348])}
    </g>
    <g fill="#ffb429">
      <path d="M8 148H108L105 158H23ZM35 165H103L100 175H50ZM62 182H98L95 192H77Z M302 148H402L380 158H300ZM298 165H369L347 175H296ZM294 182H336L314 192H292Z"/>
      <g transform="translate(118 147) skewX(-10) scale(.95 1)">{word('PLOW',[0,41,79,122])}</g>
    </g>
  </svg>;
}

export function LoadingScreen({ progress, label }: {progress: number; label: string}) {
  return <section role="status" className="boot">
    <Crest/>
    <progress aria-label="Loading valley" max={100} value={progress || undefined}/>
    <strong>{label}</strong>
    <p>Drive through snow to fill your truck. Sell the load to upgrade it.</p>
  </section>;
}
