import styles from './SubtractionTake.module.css'

// 同じ座標を手とおはじきに使い、引く数を変えても一緒に運ぶ。
export function SubtractionTake({
  a,
  b,
  animate = false,
  removed = false,
  compact = false,
}: {
  a: number
  b: number
  animate?: boolean
  removed?: boolean
  compact?: boolean
}) {
  const position = (i: number) => ({
    x: 40 + (i % 5) * 27,
    y: 90 + Math.floor(i / 5) * 30,
  })
  const taken = Array.from({ length: b }, (_, i) => position(i))
  const remaining = Array.from({ length: a - b }, (_, i) => position(i + b))
  const handX = b
    ? (Math.min(...taken.map((p) => p.x)) +
        Math.max(...taken.map((p) => p.x))) /
        2 -
      38
    : 0
  const move = animate && b > 0
  return (
    <svg
      key={`${a}-${b}-${animate}-${removed}`}
      className={styles.scene}
      viewBox={compact ? '0 52 420 160' : '0 0 420 220'}
      role="img"
      aria-label={
        move
          ? `${a}このおはじきから、手が${b}こを取って右へ運ぶ見本`
          : removed
            ? `${a}このうち${b}こを右に取り分けたおはじき`
            : `おはじきが${a}こ並んでいます`
      }
    >
      <g aria-hidden="true">
        <rect
          x="12"
          y="62"
          width="176"
          height="116"
          rx="22"
          className={styles.plate}
        />
        <rect
          x="232"
          y="62"
          width="176"
          height="116"
          rx="22"
          className={styles.plate}
        />
        <text x="100" y="202" className={styles.label}>
          {removed ? 'のこり' : `${a}こ`}
        </text>
        <text x="320" y="202" className={styles.label}>
          {b === 0 ? '0こ：とらない' : `${b}こ とる`}
        </text>
        {remaining.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="10" className={styles.bead} />
        ))}
        <g
          className={move ? styles.transport : undefined}
          transform={removed ? 'translate(220 0)' : undefined}
        >
          {move && (
            <g className={styles.hand} transform={`translate(${handX} 35)`}>
              <path
                d="M24 107 24 91C13 84 7 73 4 60 2 52 11 48 16 55L23 65 19 29C18 20 29 18 31 27L35 49 35 16C35 7 47 7 47 16L48 47 51 21C52 12 64 14 63 23L61 52 65 35C67 27 78 30 76 39L72 68C70 80 65 87 59 92L59 107Z"
                fill="#ffd5ad"
                stroke="#9c5430"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M29 73Q40 60 54 66M24 107H59"
                fill="none"
                stroke="#d59160"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M21 104H62V118H21Z"
                fill="#78bcb1"
                stroke="#346d65"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </g>
          )}
          {taken.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="10" className={styles.bead} />
          ))}
        </g>
        {a === 0 && (
          <text x="100" y="120" className={styles.label}>
            0こ
          </text>
        )}
      </g>
    </svg>
  )
}
