export function DateValue({ value }: { value: string | null }) {
  return value ? <time dateTime={value}>{value}</time> : <span aria-label="Sin valor">—</span>;
}
