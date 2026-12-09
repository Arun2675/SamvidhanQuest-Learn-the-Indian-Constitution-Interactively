// Level ids must match client/src/data/content.json.
// `focus` tells Claude what the AI bonus round should cover.
export const LEVELS = {
  preamble: {
    title: 'The Preamble',
    focus:
      'the Preamble of the Indian Constitution: its text and key words, the Objectives Resolution, the 42nd Amendment changes, and cases on whether it is part of the Constitution',
  },
  parts: {
    title: 'Parts & Schedules',
    focus:
      'the structure of the Indian Constitution: its Parts, the Articles they contain, the 12 Schedules, and the making of the Constitution by the Constituent Assembly',
  },
  fr: {
    title: 'Fundamental Rights',
    focus: 'Fundamental Rights in Part III (Articles 12 to 35), including writs and key Supreme Court interpretations',
  },
  dpsp: {
    title: 'Directive Principles of State Policy',
    focus: 'Directive Principles of State Policy in Part IV (Articles 36 to 51) and their relationship with Fundamental Rights',
  },
  duties: {
    title: 'Fundamental Duties',
    focus: 'Fundamental Duties under Article 51A (Part IVA), their origin and the amendments that added them',
  },
  union: {
    title: 'Union Government',
    focus:
      'the Union executive and legislature in Part V: President, Vice-President, Prime Minister and Council of Ministers, Parliament, Lok Sabha, Rajya Sabha and law-making',
  },
  state: {
    title: 'State Government & Judiciary',
    focus:
      'state governments in Part VI (Governor, Chief Minister, state legislature), the High Courts and Supreme Court, and local self-government under the 73rd and 74th Amendments',
  },
  amendments: {
    title: 'Amendments & Landmark Cases',
    focus:
      'the amendment procedure under Article 368, major constitutional amendments, and landmark Supreme Court judgments such as Kesavananda Bharati, Maneka Gandhi and Minerva Mills',
  },
};
