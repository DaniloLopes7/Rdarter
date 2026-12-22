/** Junta nomes de classe e ignora os que não valem. */
export const classes = (...nomes: (string | false | null | undefined)[]) => nomes.filter(Boolean).join(' ');
