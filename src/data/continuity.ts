/** Build-time narrative vocabulary. Never infer an official ending from the fan edition. */
export type StoryEdition = 'unofficial' | 'original'
export const STORY_EDITION: StoryEdition = import.meta.env?.VITE_STORY_EDITION === 'original' ? 'original' : 'unofficial'
const vocabularies = {
  unofficial: { assassin: 'Kiyan', channel: 'Eara', homeland: 'Berkel', order: 'Shadow Tribe', channelTitle: 'Channel of Light' },
  original: { assassin: 'Kael Veyr', channel: 'Aelia Venn', homeland: 'Veyrholm', order: 'Ashen Covenant', channelTitle: 'Dawn Channel' },
} as const
export function lore(text: string, edition: StoryEdition = STORY_EDITION): string {
  return text.replace(/\{(assassin|channel|homeland|order|channelTitle)\}/g, (_, key: keyof typeof vocabularies.original) => vocabularies[edition][key])
}
export const EDITION_LABEL = STORY_EDITION === 'unofficial' ? 'Unofficial imagined continuation' : 'Original-world edition'
export const EDITION_NOTICE = STORY_EDITION === 'unofficial'
  ? 'An unofficial, imagined continuation inspired by Inotia 4. The seven-year interval and every event in this game are fan inventions, not official canon. Not affiliated with or endorsed by Com2uS. No franchise art, music or dialogue is used.'
  : 'An original dark-fantasy chronicle. All characters, factions and events in this edition belong to the world of Eclipse of the Veil.'
export const PROTAGONIST = 'An adult courier. A broken commission. A sibling the world no longer remembers. Your training taught you to deliver an order without reading it. This time, you will ask who pays for it.'
