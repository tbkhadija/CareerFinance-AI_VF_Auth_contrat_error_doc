'use client'

type StatVariant =
  | 'emerald'   // vert, pour salaire brut
  | 'teal'      // bleu-vert, pour salaire net
  | 'amber'     // orange, pour cotisations
  | 'indigo'    // violet/indigo, pour impôts ou contrat
  | 'violet'
  | 'blue'
  | 'fuchsia'

const bgMap: Record<StatVariant, string> = {
  emerald: 'from-emerald-500 to-emerald-600',
  teal:    'from-teal-500 to-teal-600',
  amber:   'from-amber-500 to-amber-600',
  indigo:  'from-indigo-500 to-indigo-600',
  violet:  'from-violet-500 to-violet-600',
  blue:    'from-blue-500 to-blue-600',
  fuchsia: 'from-fuchsia-500 to-fuchsia-600',
}

export function StatCard({
  label,
  value,
  variant,
}: {
  label: string
  value: string
  variant: StatVariant
}) {
  return (
    <div
      className={`bg-gradient-to-r ${bgMap[variant]} rounded-xl p-4 text-white shadow-md`}
    >
      <h3 className="text-sm font-medium opacity-90">{label}</h3>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  )
}
