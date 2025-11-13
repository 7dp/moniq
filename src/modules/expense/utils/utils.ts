export function getFriendlyDay(diff: number) {
  if (diff === 0) return "Hari ini";
  if (diff === -1) return "Kemarin";
  if (diff === -2) return "Kemarin lusa";
  if (diff === -7) return "Seminggu lalu";
  if (diff === 1) return "Besok";
  if (diff === 2) return "Lusa";
  return null;
}

export function getFormattedAmount(amount: number) {
  return Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}
