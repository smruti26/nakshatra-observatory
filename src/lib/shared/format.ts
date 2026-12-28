/** Human-readable length of a period given in days. */
export const span = (days: number) => { if (days < 2) return `${(days * 24).toFixed(1)} hours`; if (days < 62) return `${Math.round(days)} days`; const m = Math.round(days / 30.4375); return m < 12 ? `${m} months` : `${Math.floor(m / 12)}y${m % 12 ? ` ${m % 12}m` : ""}`; };
