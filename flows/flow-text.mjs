// Translations for the RapidPro flows (Naija Pidgin, Hausa, Yoruba), keyed by node id in build-flow.mjs.
// Most of this text is copied from the web app (pathfinder.html), so the two channels say the same thing.
// Like the web app's text, it was written for this prototype and needs a native-speaker review before real users.
// `text` is the message; `options` are the menu labels in the same order as in build-flow.mjs.

export const LANGS = { pcm: 'pcm', ha: 'hau', yo: 'yor' };   // our codes → RapidPro's ISO 639-3 codes

export const TR = {
  age: { text: {
    pcm: 'Before we start: I go keep only your answers and your plan. Send DELETE anytime make I clear am.\n\nHow old you be? (Reply with number)',
    ha: 'Kafin mu fara: Ina ajiye amsoshinka da shirinka kawai. Aika DELETE a kowane lokaci don goge su.\n\nShekarunka nawa? (Amsa da lamba)',
    yo: 'Kí a tó bẹ̀rẹ̀: ìdáhùn rẹ àti ètò rẹ nìkan ni mo máa fipamọ́. Fi DELETE ránṣẹ́ nígbàkigbà láti pa wọ́n rẹ́.\n\nỌmọ ọdún mélòó ni ọ́? (Fi nọ́ńbà dáhùn)' } },
  work: { text: {
    pcm: "Tell me about work wey you dey do already, even if na small-small business (selling, phone repair, farm work, cooking, hair…). No put your name or phone number. Or send SKIP.",
    ha: 'Faɗa min aikin da kake yi yanzu, ko da ba na ofis ba ne (sayarwa, gyaran waya, noma, girki, kitso…). Kada ka saka sunanka ko lambar wayarka. Ko aika SKIP.',
    yo: 'Sọ fún mi nípa iṣẹ́ tí o ń ṣe tẹ́lẹ̀, kódà bí kì í ṣe iṣẹ́ ọ́fíìsì (títà ọjà, títún fóònù ṣe, iṣẹ́ oko, sísè, irun…). Má ṣe kọ orúkọ rẹ tàbí nọ́ńbà fóònù rẹ. Tàbí fi SKIP ránṣẹ́.' } },
  guardian: { text: {
    pcm: 'Because you never reach 18, your parent or guardian must agree before I save anything. Your parent or guardian agree?',
    ha: 'Saboda shekarunka ba su kai 18 ba, iyaye ko mai kula da kai dole su amince kafin in ajiye komai. Shin iyayenka ko mai kula da kai sun amince?',
    yo: 'Nítorí pé o kò tíì pé ọmọ ọdún 18, òbí tàbí alágbàtọ́ rẹ gbọ́dọ̀ gbà kí n tó fi ohunkóhun pamọ́. Ṣé òbí tàbí alágbàtọ́ rẹ gbà?' },
    options: { pcm: ['Yes, dem agree', 'Not yet'], ha: ['Ee, sun amince', 'Tukuna'], yo: ['Bẹ́ẹ̀ ni, wọ́n gbà', 'Kò tíì'] } },
  agerange: { text: {
    pcm: 'Pathfinder na for young people wey dey 15 reach 24. Send PLAN to start again, or check all opportunities for Yoma.',
    ha: 'Pathfinder na matasa ne masu shekaru 15 zuwa 24. Aika PLAN don sake farawa, ko ka duba duk damammaki a Yoma.',
    yo: 'Pathfinder wà fún àwọn ọ̀dọ́ tí ọjọ́ orí wọn wà láàrin 15 sí 24. Fi PLAN ránṣẹ́ láti bẹ̀rẹ̀ lẹ́ẹ̀kansi, tàbí wo gbogbo àǹfààní lórí Yoma.' } },
  'guardian-no': { text: {
    pcm: 'No wahala. I never save anything. When dem agree, send PLAN make we start again.',
    ha: 'Ba komai. Ban ajiye komai ba. Idan sun amince, aika PLAN don sake farawa.',
    yo: 'Kò burú. Mi ò fi nǹkan kan pamọ́. Tí wọ́n bá gbà, fi PLAN ránṣẹ́ láti bẹ̀rẹ̀ lẹ́ẹ̀kansi.' } },
  goal: { text: { pcm: 'Wetin be your main goal now?', ha: 'Menene babban burinka yanzu?', yo: 'Kí ni àfojúsùn rẹ pàtàkì báyìí?' },
    options: { pcm: ['Find work', 'Make money now', 'Learn new skill', 'Start business', 'I never sure'],
      ha: ['Samun aiki', 'Samun kuɗi yanzu', 'Koyon sabbin ƙwarewa', 'Fara kasuwanci', 'Ban tabbata ba'],
      yo: ['Rí iṣẹ́', 'Rí owó báyìí', 'Kọ́ ọgbọ́n tuntun', 'Bẹ̀rẹ̀ òwò', 'Mi ò dá mi lójú'] } },
  sector: { text: { pcm: 'Which kind work dey interest you?', ha: 'Wane irin aiki kake so?', yo: 'Irú iṣẹ́ wo ló wù ọ́?' },
    options: { pcm: ['Digital & tech', 'Customer service & sales', 'Farm work & agribusiness', 'Fashion & beauty', 'I never decide'],
      ha: ['Fasahar zamani', 'Hidimar abokan ciniki da tallace-tallace', 'Noma da kasuwancin noma', 'Kayan ado da kwalliya', 'Ban tabbata ba tukuna'],
      yo: ['Ìmọ̀ ẹ̀rọ àti díjítà', 'Iṣẹ́ oníbàárà àti títà ọjà', 'Iṣẹ́ oko àti òwò oko', 'Aṣọ àti ẹwà', 'Mi ò tíì pinnu'] } },
  state: { text: { pcm: 'Which state you dey?', ha: 'A wace jiha kake zaune?', yo: 'Ìpínlẹ̀ wo lo ń gbé?' },
    options: { pcm: ['Lagos', 'Kano', 'FCT Abuja', 'Oyo', 'Rivers', 'Another state', 'Online only'],
      ha: ['Legas', 'Kano', 'FCT Abuja', 'Oyo', 'Rivers', 'Wata jiha', 'Ta intanet kawai'],
      yo: ['Èkó', 'Kano', 'FCT Àbújá', 'Ọ̀yọ́', 'Rivers', 'Ìpínlẹ̀ míràn', 'Lórí ayélujára nìkan'] } },
  hours: { text: { pcm: 'How many hours for one week you fit put for this?', ha: 'Awa nawa a mako za ka iya bayarwa?', yo: 'Wákàtí mélòó ní ọ̀sẹ̀ lo lè fi sí èyí?' },
    options: { pcm: ['1–2 hours', '3–5 hours', '6–10 hours', 'Pass 10 hours'], ha: ['1–2 awanni', '3–5 awanni', '6–10 awanni', 'Fiye da 10'], yo: ['1–2 wákàtí', '3–5 wákàtí', '6–10 wákàtí', 'Ju 10 lọ'] } },
  data: { text: { pcm: 'How much data you fit use for learning?', ha: 'Data nawa za ka iya amfani da ita don koyo?', yo: 'Dátà mélòó lo lè lò fún kíkọ́ ẹ̀kọ́?' },
    options: { pcm: ['Small (na text only)', 'Small-small video', 'Plenty'], ha: ['Kaɗan (rubutu kawai)', 'Matsakaici (gajerun bidiyo)', 'Mai yawa'], yo: ['Díẹ̀ (ọ̀rọ̀ nìkan)', 'Díẹ̀díẹ̀ (fídíò kúkúrú)', 'Púpọ̀'] } },
  size: { text: { pcm: 'How big you want your plan?', ha: 'Yaya girman shirin da kake so?', yo: 'Báwo ni ètò tí o fẹ́ ṣe tóbi tó?' },
    options: { pcm: ['Small: 3 steps', 'Bigger: 5 steps', 'Full: 7 steps'], ha: ['Gajere: matakai 3', 'Babba: matakai 5', 'Cikakke: matakai 7'], yo: ['Kúkúrú: ìgbésẹ̀ 3', 'Tóbi: ìgbésẹ̀ 5', 'Kíkún: ìgbésẹ̀ 7'] } },
  show: { text: {
    pcm: '@webhook.message\n\nI go check on you every week. Send CHECKIN anytime to tell me how far.',
    ha: '@webhook.message\n\nZan duba ka kowane mako. Aika CHECKIN a kowane lokaci don sanar da ni ci gabanka.',
    yo: '@webhook.message\n\nMàá máa bá ọ sọ̀rọ̀ lọ́sọ̀ọ̀sẹ̀. Fi CHECKIN ránṣẹ́ nígbàkigbà láti sọ bí o ṣe ń ṣe fún mi.' } },
  handoff: { text: { pcm: 'Next for your journey: @fields.pf_handoff.', ha: 'Na gaba a tafiyarka: @fields.pf_handoff.', yo: 'Èyí tó kàn nínú ìrìn àjò rẹ: @fields.pf_handoff.' } },
  'handoff-yes': { text: { pcm: 'Next for your journey: @fields.pf_handoff.', ha: 'Na gaba a tafiyarka: @fields.pf_handoff.', yo: 'Èyí tó kàn nínú ìrìn àjò rẹ: @fields.pf_handoff.' } },
  backpack: { text: {
    pcm: '🎒 You wan open your Skills Backpack?\n\nE dey keep the certificates you get, the skills you learn and your Pathfinder plan for one place, for your Youth Identity (YoID).\n\nYour information:\n🔒 Private\n🔒 Safe\n🔒 Nobody go see am unless you allow',
    ha: '🎒 Kana son buɗe Jakar Ƙwarewarka (Skills Backpack)?\n\nTana ajiye takardun shaidar da ka samu, ƙwarewar da ka koya da shirinka na Pathfinder a wuri ɗaya, a kan Shaidar Matasa (YoID).\n\nBayananka:\n🔒 Na sirri ne\n🔒 Suna da tsaro\n🔒 Ba a raba su sai da izininka',
    yo: '🎒 Ṣé o fẹ́ ṣí Àpò Ọgbọ́n rẹ (Skills Backpack)?\n\nÓ ń tọ́jú àwọn ìwé-ẹ̀rí tí o gbà, ọgbọ́n tí o kọ́ àti ètò Pathfinder rẹ sí ibì kan, lórí Ìdánimọ̀ Ọ̀dọ́ rẹ (YoID).\n\nÌwífún rẹ:\n🔒 Jẹ́ àṣírí\n🔒 Wà láìléwu\n🔒 A kò ní pín in láìsí àṣẹ rẹ' },
    options: { pcm: ['Yes, open am', 'Tell me more', 'Not now'], ha: ['Ee, buɗe ta', 'Ƙara min bayani', 'Ba yanzu ba'], yo: ['Bẹ́ẹ̀ ni, ṣí i', 'Sọ fún mi sí i', 'Kì í ṣe báyìí'] } },
  'backpack-more': { text: {
    pcm: 'Your Skills Backpack go help you:\n✅ Keep your certificates safe, so you no go lose dem.\n✅ Show employers wetin you sabi, with skills from programmes wey people trust like FunDoo and Yoma.\n✅ Find learning and earning opportunities for yoma.world.\n🔒 Na you go decide if and when you share am.\n\nYou ready to open am?',
    ha: 'Jakar Ƙwarewarka tana taimaka maka:\n✅ Adana takardun shaidarka lafiya, don kada su ɓace.\n✅ Nuna wa masu ɗaukar aiki abin da za ka iya, da ƙwarewa daga shirye-shirye amintattu kamar FunDoo da Yoma.\n✅ Samun damar koyo da samun kuɗi a yoma.world.\n🔒 Kai ne ke yanke shawarar lokacin da za ka raba ta.\n\nKa shirya ka buɗe ta?',
    yo: 'Àpò Ọgbọ́n rẹ ń ràn ọ́ lọ́wọ́ láti:\n✅ Tọ́jú àwọn ìwé-ẹ̀rí rẹ láìléwu, kí wọ́n má baà sọnù.\n✅ Fi ohun tí o lè ṣe han àwọn agbanisíṣẹ́, pẹ̀lú ọgbọ́n láti àwọn ètò tí a gbẹ́kẹ̀lé bíi FunDoo àti Yoma.\n✅ Rí àǹfààní ẹ̀kọ́ àti owó lórí yoma.world.\n🔒 Ìwọ ni o máa pinnu ìgbà tí o bá fẹ́ pín in.\n\nṢé o ti ṣetán láti ṣí i?' },
    options: { pcm: ['Yes, open am', 'Not now'], ha: ['Ee, buɗe ta', 'Ba yanzu ba'], yo: ['Bẹ́ẹ̀ ni, ṣí i', 'Kì í ṣe báyìí'] } },
  'bp-young': { text: {
    pcm: 'Skills Backpack for YoID na from 16 years, so your plan go stay for this chat for now.',
    ha: 'Jakar Ƙwarewa a YoID tana farawa daga shekara 16, don haka shirinka zai kasance a nan cikin wannan hira a yanzu.',
    yo: 'Àpò Ọgbọ́n lórí YoID bẹ̀rẹ̀ láti ọmọ ọdún 16, nítorí náà ètò rẹ yóò wà nínú ìjíròrò yìí fún báyìí.' } },
  'bp-no-msg': { text: {
    pcm: 'No wahala. Nothing go enter Skills Backpack. Your plan still dey for this chat.',
    ha: 'Ba komai. Ba abin da zai shiga Jakar Ƙwarewa. Shirinka yana nan a cikin wannan hira.',
    yo: 'Kò burú. Kò sí ohun tí yóò wọ Àpò Ọgbọ́n. Ètò rẹ ṣì wà nínú ìjíròrò yìí.' } },
  'bp-fail': { text: {
    pcm: 'Sorry, I no fit open your Skills Backpack now. Send PLAN later make we try again.',
    ha: 'Yi haƙuri, ba zan iya buɗe Jakar Ƙwarewarka yanzu ba. Aika PLAN daga baya don sake gwadawa.',
    yo: 'Má bínú, mi ò lè ṣí Àpò Ọgbọ́n rẹ báyìí. Fi PLAN ránṣẹ́ lẹ́yìn náà láti gbìyànjú lẹ́ẹ̀kansi.' } },
  busy: { text: {
    pcm: 'Sorry, Pathfinder no fit build your plan now. Abeg send PLAN later make we try again.',
    ha: 'Yi haƙuri, Pathfinder ba zai iya yin shirinka yanzu ba. Don Allah aika PLAN daga baya.',
    yo: 'Má bínú, Pathfinder kò lè ṣe ètò rẹ báyìí. Jọ̀wọ́ fi PLAN ránṣẹ́ lẹ́yìn náà.' } },
  // Flow 2: weekly check-in
  ci: { text: { pcm: 'Pathfinder check-in: how your current step dey go?', ha: 'Binciken Pathfinder: yaya matakinka na yanzu ke tafiya?', yo: 'Àyẹ̀wò Pathfinder: báwo ni ìgbésẹ̀ rẹ lọ́wọ́lọ́wọ́ ṣe ń lọ?' },
    options: { pcm: ['I don finish', 'I still dey do am', 'I never start', 'I need help'], ha: ['Na gama', 'Ina kan yi', 'Ban fara ba', 'Ina buƙatar taimako'], yo: ['Mo ti parí', 'Mo ṣì ń ṣe é', 'Mi ò tíì bẹ̀rẹ̀', 'Mo nílò ìrànlọ́wọ́'] } },
  'ci-busy': { text: {
    pcm: 'Sorry, I no fit update your plan now. Abeg try again later.',
    ha: 'Yi haƙuri, ba zan iya sabunta shirinka yanzu ba. Don Allah sake gwadawa daga baya.',
    yo: 'Má bínú, mi ò lè ṣe àtúnṣe ètò rẹ báyìí. Jọ̀wọ́ gbìyànjú lẹ́ẹ̀kansi lẹ́yìn náà.' } },
  'ci-none': { text: {
    pcm: 'You never get Pathfinder plan. Send PLAN make we do one.',
    ha: 'Ba ka da shirin Pathfinder tukuna. Aika PLAN don yin ɗaya.',
    yo: 'O kò tíì ní ètò Pathfinder. Fi PLAN ránṣẹ́ láti ṣe ọ̀kan.' } },
  'rep-none': { text: {
    pcm: 'No pay anybody money to apply. I no see Pathfinder plan for you, so send HELP and facilitator go check the listing with you.',
    ha: 'Kada ka biya kowa don nema. Ban ga shirin Pathfinder naka ba, don haka aika HELP wani mai taimako zai duba damar tare da kai.',
    yo: 'Má ṣe sanwó fún ẹnikẹ́ni láti béèrè. Mi ò rí ètò Pathfinder rẹ, nítorí náà fi HELP ránṣẹ́, olùrànlọ́wọ́ kan yóò ṣàyẹ̀wò àǹfààní náà pẹ̀lú rẹ.' } },
  // Flow 3: DELETE and REPORT
  'del-ask': { text: {
    pcm: 'You wan delete your Pathfinder answers and plan? Dem no go fit come back.',
    ha: 'Kana son goge amsoshinka da shirinka na Pathfinder? Ba za a iya dawo da su ba.',
    yo: 'Ṣé o fẹ́ pa ìdáhùn àti ètò Pathfinder rẹ rẹ́? A kò ní lè dá wọn padà.' },
    options: { pcm: ['Yes, delete am', 'No, keep am'], ha: ['Ee, goge su', "A'a, bar su"], yo: ['Bẹ́ẹ̀ ni, pa á rẹ́', 'Rárá, fi sílẹ̀'] } },
  'del-done': { text: { pcm: 'E don do. I don delete your answers and plan. Send PLAN to start again.', ha: 'An gama. An goge amsoshinka da shirinka. Aika PLAN don sake farawa.', yo: 'Ó ti parí. Mo ti pa ìdáhùn àti ètò rẹ rẹ́. Fi PLAN ránṣẹ́ láti bẹ̀rẹ̀ lẹ́ẹ̀kansi.' } },
  'del-kept': { text: { pcm: 'Okay, I keep your plan.', ha: 'To, na bar shirinka.', yo: 'Ó dáa, mo fi ètò rẹ sílẹ̀.' } },
  'rep-ask': { text: {
    pcm: 'Which step get the opening wey ask you for money or wey no look correct? Reply with the step number.',
    ha: 'Wane mataki ne ke da damar da ta nemi kuɗi ko wadda ba ta yi daidai ba? Amsa da lambar matakin.',
    yo: 'Ìgbésẹ̀ wo ló ní àǹfààní tí ó béèrè owó tàbí tí kò dà bí ẹni pé ó tọ̀nà? Fi nọ́ńbà ìgbésẹ̀ náà dáhùn.' } },
  'rep-done': { text: { pcm: '@webhook.message', ha: '@webhook.message', yo: '@webhook.message' } },
  'rep-busy': { text: {
    pcm: 'Thank you. I no fit send your report now. Abeg no pay anybody, and try again later.',
    ha: 'Na gode. Ba zan iya aika rahotonka yanzu ba. Kada ka biya kowa, ka sake gwadawa daga baya.',
    yo: 'Ẹ ṣé. Mi ò lè fi ìròyìn rẹ ránṣẹ́ báyìí. Má ṣe sanwó fún ẹnikẹ́ni, kí o sì gbìyànjú lẹ́ẹ̀kansi lẹ́yìn náà.' } },
  'ask-busy': { text: {
    pcm: "Sorry, I no fit answer now. Abeg try again later, or send PLAN make we do your plan.",
    ha: 'Yi haƙuri, ba zan iya ba da amsa yanzu ba. Da fatan za a sake gwadawa daga baya, ko aika PLAN don yin shiri.',
    yo: 'Má bínú, mi ò lè dáhùn báyìí. Jọ̀ọ́ gbìyànjú lẹ́ẹ̀kansi, tàbí fi PLAN ránṣẹ́ láti ṣe ètò.' } },
};
