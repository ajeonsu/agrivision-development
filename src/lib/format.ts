export function peso(n: number, fraction = 0) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: fraction,
  }).format(n);
}

export function kg(n: number) {
  return `${n.toLocaleString()} kg`;
}
