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
    <defs>
      <linearGradient id="summit-ice" x2="0" y2="1">
        <stop offset=".55" stopColor="#fffdf3"/><stop offset="1" stopColor="#b4ebff"/>
      </linearGradient>
      <linearGradient id="summit-sun" x2="0" y2="1">
        <stop stopColor="#ffe765"/><stop offset="1" stopColor="#ff8a0b"/>
      </linearGradient>
    </defs>
    <circle cx="244" cy="44" r="38" fill="url(#summit-sun)" stroke="#092340" strokeWidth="5"/>
    <path fill="#092340" stroke="#092340" strokeWidth="6" strokeLinejoin="round"
      d="M28 81 123 32l25 11 52-38 57 46 29-17 94 47Z"/>
    <path fill="url(#summit-ice)" d="m33 80 90-48 24 12-14 10-10-9-26 22 9-16Zm59 0L200 5l58 47-15 10-32-32 14 28-27-17-19 22 10-26-38 34 7-13Z M228 80l58-46 94 47-70-24 11 14-35-24-8 16-5-6Z"/>
    <path fill="#69caf7" d="m201 13 27 44-18-20 6 16-17-12-7 6Zm85 34 11 20-13-9-6 5ZM140 76l30-20-12 17Z"/>
    <path fill="#ffb429" d="M16 81 64 67l-14 11ZM324 65l70 16-39-3Z"/>
    <path fill="#092340" d="M15 84h389l-12 59H17L6 133Zm-9 59h400l-11 14-16 4-53 36H73l-51-36Z"/>
    <g fill="url(#summit-ice)" transform="translate(20 89) skewX(-10)">
      {word('TIMBERPEAK', [0,40,57,105,146,184,227,268,304,348])}
    </g>
    <g fill="url(#summit-sun)">
      <path d="M8 148H108L105 158H23ZM35 165H103L100 175H50ZM62 182H98L95 192H77Z M302 148H402L380 158H300ZM298 165H369L347 175H296ZM294 182H336L314 192H292Z"/>
      <g transform="translate(118 147) skewX(-10) scale(.95 1)">{word('PLOW',[0,41,79,122])}</g>
    </g>
    <path fill="#0a2442" d="m55 147 10 0-7 12H48zm22 0h10l-7 12H70zm258 0h10l7 12h-10zm-22 0h10l7 12h-10z"/>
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
