/** "12 open slots · 2 booked", leaving out the booked part when there are none. */
export function slotSummary(slots: readonly { isBooked: boolean }[]): string {
  const booked = slots.filter((slot) => slot.isBooked).length;
  const open = slots.length - booked;
  const openPart = `${open} open ${open === 1 ? 'slot' : 'slots'}`;
  return booked > 0 ? `${openPart} · ${booked} booked` : openPart;
}
