export const AI_BOT_NAMES = ['Rohan', 'Sai', 'Sasidhar', 'Navadeep'] as const;

export type AiBotName = (typeof AI_BOT_NAMES)[number];
