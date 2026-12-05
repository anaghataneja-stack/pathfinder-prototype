// WhatsApp/SMS messages sent back to RapidPro, in English, Naija Pidgin, Hausa and Yoruba.
// Copied from the web app's text where it exists. Needs a native-speaker review before real users, like the web app's.
const M = {
  en: {
    urgent: "It sounds like you might not be safe. If you're in danger right now, call 112. It's free.\n\nA facilitator will contact you today. Your case number is {id}. You're not alone, and you did the right thing by telling me.",
    planTitle: '*Your Pathfinder plan* ({n} steps)', start: 'Start here', learn: 'Learn here', apply: 'Apply here', hrs: '{n} hrs', closes: 'closes {d}',
    applyTitleBest: 'Apply to one or more of these', applyTitleNow: 'Apply now: you already have the skills', applyTitleLater: 'Apply after your courses', applyTitleEarn: 'Earn while you learn',
    neverPay: '⚠️ Never pay to apply. Real openings are free. If anyone asks you for money, reply REPORT.',
    ageRange: 'Pathfinder is for young people aged 15 to 24.', noMatch: "I couldn't find an opening that fits your answers today. A facilitator will contact you.",
    handoff: 'Learning Plan (plan step: complete a P2E course): {title}',
    bpYoung: 'Skills Backpacks on YoID start at 16, so your plan stays here in this chat for now.',
    bpYes: '🎒 Your Skills Backpack is ready!\n\nAdded to your Skills Backpack (YoID): your {n}-step Pathfinder plan. Every step you finish can be added to it.',
    bpNo: "That's fine. Nothing goes in a Skills Backpack. Your plan is still here in this chat.",
    added: '🎒 Added to your Skills Backpack (YoID): step {n} finished.', next: 'Well done! Next is:',
    finished: 'Well done, you finished your plan!', finishedBp: 'Your achievements are in your Skills Backpack.', again: 'Reply PLAN to make your next plan.',
    doing: 'Good. Try one short lesson today, about 30 minutes. You can download lessons on Wi-Fi and study without data.',
    smaller: "That's okay. Let's make it smaller: just the first lesson this week.",
    facilitator: 'A facilitator will message you within 2 working days. Your case number is {id}.',
    reported: 'Thank you. A facilitator will check step {n} within 2 working days. Your case number is {id}. Never pay anyone to apply.',
    deleted: 'Done. Your answers and plan have been deleted. Reply PLAN to start again.'
  },
  pcm: {
    urgent: 'E be like say you no dey safe. If danger dey now now, call 112. E free.\n\nFacilitator go reach you today. Your case number na {id}. You no dey alone, and you do well say you tell me.',
    planTitle: '*Your Pathfinder plan* ({n} steps)', start: 'Start here', learn: 'Learn here', apply: 'Apply here', hrs: '{n} hrs', closes: 'e go close {d}',
    applyTitleBest: 'Apply for one or more of these', applyTitleNow: 'Apply now: you don get the skills', applyTitleLater: 'Apply after your courses', applyTitleEarn: 'Make money while you dey learn',
    neverPay: '⚠️ No pay money to apply. Real openings dey free. If anybody ask you for money, send REPORT.',
    ageRange: 'Pathfinder na for young people wey dey 15 reach 24.', noMatch: 'I no see opening wey fit your answers today. Facilitator go contact you.',
    handoff: 'Learning Plan (plan step: finish one P2E course): {title}',
    bpYoung: 'Skills Backpack for YoID na from 16 years, so your plan go stay for this chat for now.',
    bpYes: '🎒 Your Skills Backpack don ready!\n\nE don enter your Skills Backpack (YoID): your {n}-step Pathfinder plan. Every step wey you finish fit enter am.',
    bpNo: 'No wahala. Nothing go enter Skills Backpack. Your plan still dey for this chat.',
    added: '🎒 E don enter your Skills Backpack (YoID): step {n} don finish.', next: 'Well done! The next one na:',
    finished: 'Well done, you don finish your plan!', finishedBp: 'Everything wey you achieve dey your Skills Backpack.', again: 'Send PLAN make we do your next plan.',
    doing: 'Good. Try do one small lesson today, like 30 minutes. You fit download lessons when you get Wi-Fi and read am without data.',
    smaller: 'No wahala. Make we make am small: just the first lesson this week.',
    facilitator: 'Facilitator go message you inside 2 working days. Your case number na {id}.',
    reported: 'Thank you. Facilitator go check step {n} inside 2 working days. Your case number na {id}. No pay anybody money to apply.',
    deleted: 'E don do. I don delete your answers and plan. Send PLAN to start again.'
  },
  ha: {
    urgent: 'Da alama ba ka cikin aminci. Idan kana cikin haɗari yanzu, kira 112. Kyauta ne.\n\nWani mai taimako zai tuntuɓe ka yau. Lambar shari\'arka ita ce {id}. Ba kai kaɗai ba ne, kuma ka yi daidai da ka faɗa min.',
    planTitle: '*Shirinka na Pathfinder* (matakai {n})', start: 'Fara a nan', learn: 'Koyi a nan', apply: 'Nema a nan', hrs: 'awanni {n}', closes: 'zai rufe {d}',
    applyTitleBest: 'Nemi ɗaya ko fiye daga cikin waɗannan', applyTitleNow: 'Nema yanzu: kana da ƙwarewar', applyTitleLater: 'Nema bayan kwasa-kwasanka', applyTitleEarn: 'Samun kuɗi yayin da kake koyo',
    neverPay: '⚠️ Kada ka biya kuɗi don nema. Damammaki na gaskiya kyauta ne. Idan wani ya nemi kuɗi, aika REPORT.',
    ageRange: 'Pathfinder na matasa ne masu shekaru 15 zuwa 24.', noMatch: 'Ban sami damar da ta dace da amsoshinka yau ba. Wani mai taimako zai tuntuɓe ka.',
    handoff: 'Learning Plan (matakin shiri: kammala kwas na P2E): {title}',
    bpYoung: 'Jakar Ƙwarewa a YoID tana farawa daga shekara 16, don haka shirinka zai kasance a nan cikin wannan hira a yanzu.',
    bpYes: '🎒 Jakar Ƙwarewarka ta shirya!\n\nAn ƙara a Jakar Ƙwarewarka (YoID): shirinka na Pathfinder mai matakai {n}. Duk matakin da ka gama za a iya ƙara shi a ciki.',
    bpNo: 'Ba komai. Ba abin da zai shiga Jakar Ƙwarewa. Shirinka yana nan a cikin wannan hira.',
    added: '🎒 An ƙara a Jakar Ƙwarewarka (YoID): ka gama mataki na {n}.', next: 'Madalla! Na gaba shi ne:',
    finished: 'Madalla, ka gama shirinka!', finishedBp: 'Nasarorinka suna cikin Jakar Ƙwarewarka.', again: 'Aika PLAN don yin shirinka na gaba.',
    doing: 'Da kyau. Gwada ɗan darasi guda yau, kusan minti 30. Kana iya sauke darussa idan kana da Wi-Fi ka karanta ba tare da data ba.',
    smaller: 'Ba komai. Bari mu rage shi: darasi na farko kawai a wannan makon.',
    facilitator: 'Wani mai taimako zai aiko maka da saƙo cikin kwanakin aiki 2. Lambar shari\'arka ita ce {id}.',
    reported: 'Na gode. Wani mai taimako zai duba mataki na {n} cikin kwanakin aiki 2. Lambar shari\'arka ita ce {id}. Kada ka biya kowa don nema.',
    deleted: 'An gama. An goge amsoshinka da shirinka. Aika PLAN don sake farawa.'
  },
  yo: {
    urgent: 'Ó dà bí ẹni pé o kò wà láìléwu. Tí ewu bá wà báyìí, pe 112. Ọ̀fẹ́ ni.\n\nOlùrànlọ́wọ́ kan yóò kàn sí ọ lónìí. Nọ́ńbà ọ̀rọ̀ rẹ ni {id}. O kò dá wà, o sì ṣe dáadáa bí o ṣe sọ fún mi.',
    planTitle: '*Ètò Pathfinder rẹ* (ìgbésẹ̀ {n})', start: 'Bẹ̀rẹ̀ níbí', learn: 'Kọ́ níbí', apply: 'Béèrè níbí', hrs: 'wákàtí {n}', closes: 'yóò parí {d}',
    applyTitleBest: 'Béèrè fún ọ̀kan tàbí jù bẹ́ẹ̀ lọ nínú ìwọ̀nyí', applyTitleNow: 'Béèrè báyìí: o ti ní àwọn ọgbọ́n náà', applyTitleLater: 'Béèrè lẹ́yìn àwọn ẹ̀kọ́ rẹ', applyTitleEarn: 'Rí owó nígbà tí o ń kọ́ ẹ̀kọ́',
    neverPay: '⚠️ Má ṣe sanwó láti béèrè. Àwọn àǹfààní tòótọ́ jẹ́ ọ̀fẹ́. Tí ẹnikẹ́ni bá béèrè owó, fi REPORT ránṣẹ́.',
    ageRange: 'Pathfinder wà fún àwọn ọ̀dọ́ tí ọjọ́ orí wọn wà láàrin 15 sí 24.', noMatch: 'Mi ò rí àǹfààní tó bá ìdáhùn rẹ mu lónìí. Olùrànlọ́wọ́ kan yóò kàn sí ọ.',
    handoff: 'Learning Plan (ìgbésẹ̀ ètò: parí ẹ̀kọ́ P2E kan): {title}',
    bpYoung: 'Àpò Ọgbọ́n lórí YoID bẹ̀rẹ̀ láti ọmọ ọdún 16, nítorí náà ètò rẹ yóò wà nínú ìjíròrò yìí fún báyìí.',
    bpYes: '🎒 Àpò Ọgbọ́n rẹ ti ṣetán!\n\nA ti fi kún Àpò Ọgbọ́n rẹ (YoID): ètò Pathfinder rẹ oní ìgbésẹ̀ {n}. A lè fi gbogbo ìgbésẹ̀ tí o bá parí kún un.',
    bpNo: 'Kò burú. Kò sí ohun tí yóò wọ Àpò Ọgbọ́n. Ètò rẹ ṣì wà nínú ìjíròrò yìí.',
    added: '🎒 A ti fi kún Àpò Ọgbọ́n rẹ (YoID): o parí ìgbésẹ̀ {n}.', next: 'O ṣeun! Èyí tó kàn ni:',
    finished: 'O ṣeun, o ti parí ètò rẹ!', finishedBp: 'Àwọn àṣeyọrí rẹ wà nínú Àpò Ọgbọ́n rẹ.', again: 'Fi PLAN ránṣẹ́ láti ṣe ètò rẹ tókàn.',
    doing: 'Ó dára. Gbìyànjú ẹ̀kọ́ kúkúrú kan lónìí, bí ìṣẹ́jú 30. O lè gba àwọn ẹ̀kọ́ sílẹ̀ nígbà tí o bá ní Wi-Fi kí o sì kà wọ́n láìsí dátà.',
    smaller: 'Kò burú. Jẹ́ kí a dín in kù: ẹ̀kọ́ àkọ́kọ́ nìkan ní ọ̀sẹ̀ yìí.',
    facilitator: 'Olùrànlọ́wọ́ kan yóò kọ̀wé sí ọ láàrin ọjọ́ iṣẹ́ 2. Nọ́ńbà ọ̀rọ̀ rẹ ni {id}.',
    reported: 'Ẹ ṣé. Olùrànlọ́wọ́ kan yóò ṣàyẹ̀wò ìgbésẹ̀ {n} láàrin ọjọ́ iṣẹ́ 2. Nọ́ńbà ọ̀rọ̀ rẹ ni {id}. Má ṣe sanwó fún ẹnikẹ́ni láti béèrè.',
    deleted: 'Ó ti parí. Mo ti pa ìdáhùn àti ètò rẹ rẹ́. Fi PLAN ránṣẹ́ láti bẹ̀rẹ̀ lẹ́ẹ̀kansi.'
  }
};

export const LANG_CODES = Object.keys(M);
export function wt(lang, key, vars = {}) {
  const s = (M[lang] || M.en)[key] ?? M.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
