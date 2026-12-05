/* Pathfinder answers: routes a typed question to a reviewed answer, or to a search of real Yoma listings.
   One file for the web app (a <script> tag, so it works offline) and the server (node:vm, for WhatsApp via RapidPro).
   Answers are fixed, reviewed text, never written by the AI. On the server, the AI may only pick which answer fits.
   Pidgin, Hausa and Yoruba text needs a native-speaker review, like the rest of the app. */
var PF_ANSWERS = (function () {
  // Lower case, no tone marks or hooked letters, so "ọjà", "ɗinki" and "ojà" all match the same patterns
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/ɗ/g, 'd').replace(/ƙ/g, 'k').replace(/ɓ/g, 'b').replace(/ƴ/g, 'y').replace(/ẹ/g, 'e').replace(/ọ/g, 'o').replace(/ṣ/g, 's')
      .replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
  }

  // {again}: the word that starts a new plan on this channel. {help}: the word that reaches a facilitator.
  var A = {
    scam: { re: /(ask|asking|asked|want|wants|wanted|demand|collect|told|tell)\w* (me |us )?(to pay|for (money|payment|a fee|fee|cash)|to send (money|cash))|pay (before|to get) (the )?(job|work|interview)|registration fee|\bscam|\bscam|fraud|fake (job|offer|opening)|dem (dey )?ask (me )?(for )?money|ya nemi kudi|suna neman kudi|yaudara|won (n )?beere owo|won ni ki n san|jibiti/,
      en: 'Never pay to apply. Real openings on Yoma are free. If anyone asks you for money, don\'t pay: reply {report} and a facilitator will check it.',
      pcm: 'No pay money to apply. Real openings for Yoma dey free. If anybody ask you for money, no pay: send {report} make facilitator check am.',
      ha: 'Kada ka biya kuɗi don nema. Damammaki na gaskiya a Yoma kyauta ne. Idan wani ya nemi kuɗi, kada ka biya: aika {report} wani mai taimako zai duba.',
      yo: 'Má ṣe sanwó láti béèrè. Àwọn àǹfààní tòótọ́ lórí Yoma jẹ́ ọ̀fẹ́. Tí ẹnikẹ́ni bá béèrè owó, má ṣe san án: fi {report} ránṣẹ́, olùrànlọ́wọ́ yóò ṣàyẹ̀wò rẹ̀.' },
    free: { re: /(is (it|this|pathfinder|yoma|p2e|the course)|e dey|na) free|\bfree\b\??$|how much (is|does|e)|\bcost|do i (have to |need to )?pay|\bfees?\b|kyauta ne|nawa ne|nawa ake|se ofe ni|ofe ni|elo ni/,
      en: 'Pathfinder, Yoma and Passport to Earning courses are free. The only cost is your mobile data. You never pay to apply for an opening.',
      pcm: 'Pathfinder, Yoma and Passport to Earning courses dey free. Na only your data you go use. You no go ever pay to apply for opening.',
      ha: 'Pathfinder, Yoma da kwasa-kwasan Passport to Earning kyauta ne. Kuɗin data ɗinka kawai za ka kashe. Ba za ka taɓa biya don neman dama ba.',
      yo: 'Pathfinder, Yoma àti àwọn ẹ̀kọ́ Passport to Earning jẹ́ ọ̀fẹ́. Dátà rẹ nìkan ni o máa lò. O kò ní sanwó láti béèrè fún àǹfààní kankan.' },
    privacy: { re: /privacy|my (data|information|details|info|number|answers)\b|who (can )?see|delete (my|everything|all)|remove my|share my|personal (data|information)|sirri|bayanaina|asiri|alaye mi/,
      en: 'I only keep your menu answers and your plan, never your name, number or what you type. Reply DELETE any time to delete everything.',
      pcm: 'Na only your menu answers and your plan I dey keep. I no dey keep your name, number or wetin you type. Send DELETE any time to delete everything.',
      ha: 'Amsoshin da ka zaɓa da shirinka kawai nake ajiyewa, ba sunanka, lambarka ko abin da ka rubuta ba. Aika DELETE kowane lokaci don goge komai.',
      yo: 'Ìdáhùn tí o yàn àti ètò rẹ nìkan ni mo ń tọ́jú, kì í ṣe orúkọ rẹ, nọ́ńbà rẹ tàbí ohun tí o kọ. Fi DELETE ránṣẹ́ nígbàkigbà láti pa gbogbo rẹ̀ rẹ́.' },
    change: { re: /change (my )?(plan|goal|answers?|language|step)|new plan|start (again|over|afresh)|\brestart\b|another plan|different (plan|goal|job)|i want (to )?change|wan change|canza|sake farawa|sabon shiri|yi (eto|ero) pada|tun bere|eto tuntun/,
      en: 'You can make a new plan any time: reply {again}. Your next plan can build on the steps you have already finished.',
      pcm: 'You fit make new plan any time: send {again}. Your next plan fit build on top the steps wey you don finish.',
      ha: 'Kana iya yin sabon shiri kowane lokaci: aika {again}. Shirinka na gaba zai iya ginawa a kan matakan da ka gama.',
      yo: 'O lè ṣe ètò tuntun nígbàkigbà: fi {again} ránṣẹ́. Ètò rẹ tókàn lè kọ́ lé àwọn ìgbésẹ̀ tí o ti parí.' },
    backpack: { re: /backpack|\byoid\b|youth id|youth identity|jakar|apo ogbon/,
      en: 'Your Skills Backpack keeps your certificates, skills and plan in one place on your Youth Identity (YoID), so you can show employers what you can do. It is for ages 16 and over, and only shared with your permission.',
      pcm: 'Your Skills Backpack dey keep your certificates, skills and plan for one place for your Youth Identity (YoID), so you fit show employers wetin you sabi do. E na for people wey don reach 16, and nobody go see am unless you agree.',
      ha: 'Jakar Ƙwarewarka tana ajiye takardun shaidarka, ƙwarewarka da shirinka a wuri ɗaya a kan Shaidar Matasa (YoID), don ka nuna wa ma\'aikata abin da za ka iya. Ta masu shekara 16 zuwa sama ce, kuma ba a raba ta sai da izininka.',
      yo: 'Àpò Ọgbọ́n rẹ ń tọ́jú àwọn ìwé-ẹ̀rí, ọgbọ́n àti ètò rẹ ní ibì kan lórí Ìdánimọ̀ Ọ̀dọ́ (YoID), kí o lè fi ohun tí o lè ṣe han àwọn agbanisíṣẹ́. Ó wà fún ọmọ ọdún 16 sókè, a kò sì ní pín in láìsí àṣẹ rẹ.' },
    zlto: { re: /\bzlto\b|reward|\bpoints?\b|earn points|tukuici|ere (wo|ti)/,
      en: 'Zlto are reward points you earn on Yoma for finishing tasks and courses. You can spend them in the Zlto store on yoma.world, for example on data or airtime.',
      pcm: 'Zlto na reward points wey you dey earn for Yoma when you finish tasks and courses. You fit spend am for the Zlto store for yoma.world, like for data or airtime.',
      ha: 'Zlto maki ne na lada da kake samu a Yoma idan ka gama ayyuka da kwasa-kwasai. Kana iya kashe su a shagon Zlto a yoma.world, misali don data ko katin waya.',
      yo: 'Zlto ni àwọn àmì ẹ̀bùn tí o ń gbà lórí Yoma tí o bá parí iṣẹ́ àti ẹ̀kọ́. O lè ná wọn ní ilé-ìtajà Zlto lórí yoma.world, fún àpẹẹrẹ fún dátà tàbí káàdì ìpè.' },
    certificate: { re: /certific|\bcerts?\b|credential|proof (of|that)|takardar shaida|satifiket|iwe eri/,
      en: 'Passport to Earning and many Yoma courses give a certificate when you finish. With a Skills Backpack it is saved on your YoID, so you can share it with employers.',
      pcm: 'Passport to Earning and plenty Yoma courses dey give certificate when you finish. If you get Skills Backpack, e go save for your YoID so you fit show employers.',
      ha: 'Passport to Earning da yawancin kwasa-kwasan Yoma suna ba da takardar shaida idan ka gama. Idan kana da Jakar Ƙwarewa, za a ajiye ta a YoID ɗinka don ka nuna wa ma\'aikata.',
      yo: 'Passport to Earning àti ọ̀pọ̀ ẹ̀kọ́ Yoma ń fúnni ní ìwé-ẹ̀rí tí o bá parí. Tí o bá ní Àpò Ọgbọ́n, a ó fi pamọ́ sórí YoID rẹ kí o lè fi han àwọn agbanisíṣẹ́.' },
    p2e: { re: /\bp2e\b|passport to earning|passport/,
      en: 'Passport to Earning (P2E) is free online learning from UNICEF and GenU, with short courses on digital, work and money skills, and a certificate when you finish. Your plan\'s first step is usually a P2E course.',
      pcm: 'Passport to Earning (P2E) na free online learning from UNICEF and GenU. E get short courses on digital, work and money skills, and you go get certificate when you finish. The first step for your plan na usually P2E course.',
      ha: 'Passport to Earning (P2E) koyo ne kyauta ta intanet daga UNICEF da GenU, da gajerun kwasa-kwasai kan ƙwarewar dijital, aiki da kuɗi, da takardar shaida idan ka gama. Matakin farko na shirinka yawanci kwas na P2E ne.',
      yo: 'Passport to Earning (P2E) jẹ́ ẹ̀kọ́ orí ayélujára ọ̀fẹ́ láti ọwọ́ UNICEF àti GenU, pẹ̀lú ẹ̀kọ́ kúkúrú lórí ọgbọ́n díjítà, iṣẹ́ àti owó, àti ìwé-ẹ̀rí tí o bá parí. Ìgbésẹ̀ àkọ́kọ́ ètò rẹ sábà máa ń jẹ́ ẹ̀kọ́ P2E.' },
    data: { re: /\bdata\b(?! entry| analy| scien| capture| clerk)|airtime|offline|wi-?fi|\bmb\b|megabyte|bundle|ba tare da data|laisi data|data mi/,
      en: 'To save data, download lessons when you have Wi-Fi and study offline. Choose a low data budget in your plan and Pathfinder avoids video-heavy courses.',
      pcm: 'To save data, download lessons when you get Wi-Fi and read am offline. Choose low data for your plan and Pathfinder no go give you courses wey get plenty video.',
      ha: 'Don rage kashe data, sauke darussa idan kana da Wi-Fi ka karanta ba tare da intanet ba. Zaɓi ƙaramin data a shirinka, Pathfinder zai guji kwasa-kwasan da ke da bidiyo da yawa.',
      yo: 'Láti fi dátà pamọ́, gba àwọn ẹ̀kọ́ sílẹ̀ nígbà tí o bá ní Wi-Fi kí o sì kà wọ́n láìsí ìntánẹ́ẹ̀tì. Yan dátà kékeré nínú ètò rẹ, Pathfinder kò ní fún ọ ní ẹ̀kọ́ tí fídíò pọ̀ nínú rẹ̀.' },
    apply: { re: /how (do|can|should) i apply|how (to|i go|i fit) apply|how does applying|apply for (it|this|the|a )|application (form|process|link)|yaya (zan|zan iya) nema|ta yaya zan nema|bawo ni mo se le (beere|fi orukọ sile|fi oruko sile)/,
      en: 'Tap or open the link under an opening in your plan. It takes you to the listing on Yoma, where you sign in and apply. Apply to more than one, so one "no" doesn\'t stop you.',
      pcm: 'Tap or open the link wey dey under the opening for your plan. E go carry you go Yoma, where you go sign in and apply. Apply for more than one, so one "no" no go stop you.',
      ha: 'Danna ko buɗe hanyar haɗin da ke ƙarƙashin dama a shirinka. Za ta kai ka Yoma, inda za ka shiga ka nema. Nemi fiye da ɗaya, don "a\'a" ɗaya kada ya hana ka.',
      yo: 'Tẹ tàbí ṣí ìjápọ̀ tó wà lábẹ́ àǹfààní nínú ètò rẹ. Yóò mú ọ lọ sí Yoma, níbi tí o ti máa wọlé tí o sì máa béèrè. Béèrè fún ju ọ̀kan lọ, kí "rárá" kan má bàa dá ọ dúró.' },
    checkin: { re: /check.?ins?\b|remind|every week|weekly|how often|tunatarwa|kowane mako|iranti|ose kookan/,
      en: 'I check in once a week to see how your step is going. Reply {checkin} any time to update me. If you are stuck, reply {help}.',
      pcm: 'I go check you once every week to see how your step dey go. Send {checkin} any time to update me. If you hook, send {help}.',
      ha: 'Zan duba ka sau ɗaya a mako don ganin yadda matakinka ke tafiya. Aika {checkin} kowane lokaci don sanar da ni. Idan ka makale, aika {help}.',
      yo: 'Màá yẹ̀ ọ́ wò lẹ́ẹ̀kan lọ́sẹ̀ láti mọ bí ìgbésẹ̀ rẹ ṣe ń lọ. Fi {checkin} ránṣẹ́ nígbàkigbà láti sọ fún mi. Tí ọ̀rọ̀ bá dí ọ lọ́wọ́, fi {help} ránṣẹ́.' },
    age: { re: /how old|age limit|too old|too young|\bi am (1[0-4]|2[5-9]|[3-9]\d)\b|i'?m (1[0-4]|2[5-9]|[3-9]\d)\b|what age|which age|my age|shekaru nawa|ojo ori/,
      en: 'Pathfinder is for young people aged 15 to 24. If you are 15 to 17, a parent or guardian needs to agree first. The Skills Backpack starts at 16.',
      pcm: 'Pathfinder na for young people wey dey 15 reach 24. If you dey 15 to 17, your parent or guardian must agree first. Skills Backpack na from 16.',
      ha: 'Pathfinder na matasa ne masu shekaru 15 zuwa 24. Idan kana da shekaru 15 zuwa 17, iyaye ko mai kula da kai dole ya amince tukuna. Jakar Ƙwarewa tana farawa daga 16.',
      yo: 'Pathfinder wà fún àwọn ọ̀dọ́ tí ọjọ́ orí wọn wà láàrin 15 sí 24. Tí o bá wà láàrin 15 sí 17, òbí tàbí alágbàtọ́ gbọ́dọ̀ gbà kọ́kọ́. Àpò Ọgbọ́n bẹ̀rẹ̀ láti 16.' },
    cv: { re: /\bcv\b|resume|interview|cover letter|hira da|ifoorowanilenuwo/,
      en: 'Yoma has free courses on writing a CV and doing well in interviews. Ask me for "CV courses" or "interview courses" and I\'ll find them. Your Skills Backpack can also feed your CV.',
      pcm: 'Yoma get free courses on how to write CV and do well for interview. Ask me for "CV courses" or "interview courses" and I go find them. Your Skills Backpack fit help your CV too.',
      ha: 'Yoma tana da kwasa-kwasai kyauta kan rubuta CV da yin nasara a hira. Tambaye ni "CV courses" ko "interview courses" zan nemo maka. Jakar Ƙwarewarka ma za ta iya taimaka wa CV ɗinka.',
      yo: 'Yoma ní àwọn ẹ̀kọ́ ọ̀fẹ́ lórí kíkọ CV àti ṣíṣe dáadáa nínú ìfọ̀rọ̀wánilẹ́nuwò. Béèrè "CV courses" tàbí "interview courses" lọ́wọ́ mi, màá wá wọn. Àpò Ọgbọ́n rẹ náà lè ran CV rẹ lọ́wọ́.' },
    location: { re: /(near|close to) me|in my (state|area|town|city|lga)|other states?|another state|outside (lagos|kano|abuja)|work from (home|my phone)|remote|jihata|kusa da ni|ipinle mi|nitosi mi/,
      en: 'Your plan uses the state you chose, plus openings you can do from your phone. To look in another state or online only, make a new plan ({again}) and choose it.',
      pcm: 'Your plan dey use the state wey you choose, plus openings wey you fit do from your phone. To check another state or online only, make new plan ({again}) and choose am.',
      ha: 'Shirinka yana amfani da jihar da ka zaɓa, da damammaki da za ka iya yi daga wayarka. Don duba wata jiha ko ta intanet kawai, yi sabon shiri ({again}) ka zaɓe ta.',
      yo: 'Ètò rẹ ń lo ìpínlẹ̀ tí o yàn, pẹ̀lú àwọn àǹfààní tí o lè ṣe láti orí fóònù rẹ. Láti wo ìpínlẹ̀ míì tàbí orí ayélujára nìkan, ṣe ètò tuntun ({again}) kí o sì yàn án.' },
    person: { re: /talk to (a |an )?(person|human|someone|facilitator|agent)|speak (to|with) (a |an )?(person|human|someone)|real person|call me|mutum na gaske|eniyan gidi/,
      en: 'Reply {help} and a facilitator will message you within 2 working days.',
      pcm: 'Send {help} and facilitator go message you inside 2 working days.',
      ha: 'Aika {help} wani mai taimako zai aiko maka da saƙo cikin kwanakin aiki 2.',
      yo: 'Fi {help} ránṣẹ́, olùrànlọ́wọ́ kan yóò kọ̀wé sí ọ láàrin ọjọ́ iṣẹ́ 2.' },
    what: { re: /what (is|does) (this|pathfinder|this app|this bot)|how (does|do) (this|it|pathfinder) work|who are you|what (can|do) you do|wetin (be|dey|you fit) (this|pathfinder|do)|menene (wannan|pathfinder)|me (kake|kike) yi|kini (eyi|pathfinder)|kini o le se/,
      en: 'I\'m Pathfinder from GenU. I turn your goal into a short plan: a course to start with, courses that fill your skill gaps, and real openings on Yoma to apply to. Then I check in each week.',
      pcm: 'Na me be Pathfinder from GenU. I dey turn your goal to short plan: course to start, courses wey go fill the skills wey you never get, and real openings for Yoma to apply. Then I go check you every week.',
      ha: 'Ni ne Pathfinder daga GenU. Ina juya burinka zuwa gajeren shiri: kwas da za ka fara da shi, kwasa-kwasai da za su cike gibin ƙwarewarka, da damammaki na gaske a Yoma da za ka nema. Sannan zan duba ka kowane mako.',
      yo: 'Èmi ni Pathfinder láti GenU. Mo ń sọ àfojúsùn rẹ di ètò kúkúrú: ẹ̀kọ́ láti bẹ̀rẹ̀, àwọn ẹ̀kọ́ tó máa kún àlàfo ọgbọ́n rẹ, àti àwọn àǹfààní gidi lórí Yoma láti béèrè fún. Lẹ́yìn náà màá yẹ̀ ọ́ wò lọ́sọ̀ọ̀sẹ̀.' },
    yoma: { re: /what is yoma|\byoma\b.*(sign ?up|register|account|log ?in|join)|(sign ?up|register|create (an )?account|log ?in|join).*\byoma\b|menene yoma|kini yoma/,
      en: 'Yoma (yoma.world) is a free platform for young people with jobs, courses, tasks and challenges. Sign up with your phone number or email at yoma.world, and the openings in your plan link straight to it.',
      pcm: 'Yoma (yoma.world) na free platform for young people wey get jobs, courses, tasks and challenges. Sign up with your phone number or email for yoma.world, and the openings for your plan go carry you go there straight.',
      ha: 'Yoma (yoma.world) dandali ne kyauta ga matasa mai ayyuka, kwasa-kwasai, ayyuka ƙanana da ƙalubale. Yi rajista da lambar wayarka ko imel a yoma.world, kuma damammakin da ke shirinka suna kai ka can kai tsaye.',
      yo: 'Yoma (yoma.world) jẹ́ pèpéle ọ̀fẹ́ fún àwọn ọ̀dọ́ tó ní iṣẹ́, ẹ̀kọ́, iṣẹ́ kékeré àti ìpèníjà. Forúkọ sílẹ̀ pẹ̀lú nọ́ńbà fóònù tàbí ímeèlì rẹ lórí yoma.world, àwọn àǹfààní inú ètò rẹ sì ń mú ọ lọ síbẹ̀ tààrà.' },
    thanks: { re: /^(thanks?|thank (you|u)|tnx|thx|ok thanks|na gode|nagode|e se|ese o|o se)\b/,
      en: 'You\'re welcome! I\'m here if you have more questions.',
      pcm: 'No wahala! I dey here if you get more questions.',
      ha: 'Babu komai! Ina nan idan kana da ƙarin tambayoyi.',
      yo: 'Kò sí wàhálà! Mo wà níbí tí o bá ní ìbéèrè míì.' },
    greeting: { re: /^(hi|hello|hey|hiya|good (morning|afternoon|evening)|how far|how you dey|sannu|ina kwana|ina wuni|bawo ni|e kaaro|ekaro|e kaasan)\b/,
      en: 'Hello! Ask me anything about your plan, Yoma, Passport to Earning or the Skills Backpack, or ask me to find jobs or courses.',
      pcm: 'How far! Ask me anything about your plan, Yoma, Passport to Earning or Skills Backpack, or tell me make I find jobs or courses.',
      ha: 'Sannu! Tambaye ni komai game da shirinka, Yoma, Passport to Earning ko Jakar Ƙwarewa, ko ka ce in nemo ayyuka ko kwasa-kwasai.',
      yo: 'Ẹ n lẹ́ o! Béèrè ohunkóhun nípa ètò rẹ, Yoma, Passport to Earning tàbí Àpò Ọgbọ́n lọ́wọ́ mi, tàbí ní kí n wá iṣẹ́ tàbí ẹ̀kọ́.' }
  };
  // For the AI picker on the server: what each answer is about
  var ABOUT = { scam: 'someone asked them for money, or an opening looks like a scam', free: 'whether Pathfinder, Yoma or courses cost money', privacy: 'what data is kept, privacy, deleting their data',
    change: 'changing their plan, goal or answers, or starting again', backpack: 'the Skills Backpack or YoID (Youth Identity)', zlto: 'Zlto reward points', certificate: 'certificates from courses',
    p2e: 'Passport to Earning (P2E) courses', cv: 'help with a CV or job interviews', data: 'mobile data cost, airtime, Wi-Fi, studying offline', apply: 'how to apply for an opening',
    checkin: 'weekly check-ins and reminders', age: 'age limits, who can use Pathfinder', location: 'openings in another state, near them, or remote', person: 'talking to a real person or facilitator',
    what: 'what Pathfinder is and how it works', yoma: 'what Yoma is, signing up or logging in to Yoma', thanks: 'saying thank you', greeting: 'saying hello' };
  // Words that suggest someone is unsafe: these go to a person the same day, never to an answer.
  // Hausa and Yoruba terms are first drafts for native-speaker review. Matched on norm() text (no tone marks).
  var URGENT = /suicid|kill myself|want to die|end my life|hurt myself|abus|rape|beat(ing)? me|hit(ting)? me|touch(ed|ing)? me|threaten|unsafe|not safe|in danger|dem dey beat me|i no dey safe|ba ?na cikin aminci|ina cikin hadari|ana duka|ana dukana|fyade|zan kashe kaina|ana min barazana|mi o wa lailewu|mo wa ninu ewu|won n lu mi|won lu mi|ifipabanilopo|fipa ba mi lo|mo fe pa ara mi|won n hale mo mi/;
  function urgent(q) { return URGENT.test(norm(q)); }
  var ORDER = ['scam', 'privacy', 'free', 'change', 'backpack', 'zlto', 'certificate', 'p2e', 'cv', 'data', 'apply', 'checkin', 'age', 'location', 'person', 'what', 'yoma', 'thanks', 'greeting'];

  // Messages around the answers
  var M = {
    found: { en: 'Here are some on Yoma that match:', pcm: 'See some for Yoma wey match:', ha: 'Ga wasu a Yoma da suka dace:', yo: 'Àwọn kan nìyí lórí Yoma tó bá a mu:' },
    none: { en: 'I couldn\'t find a match on Yoma right now. Try other words, like "tailoring jobs" or "phone repair course".',
      pcm: 'I no see anything wey match for Yoma now. Try other words, like "tailoring jobs" or "phone repair course".',
      ha: 'Ban sami wani abu da ya dace a Yoma yanzu ba. Gwada wasu kalmomi, kamar "tailoring jobs" ko "phone repair course".',
      yo: 'Mi ò rí ohun tó bá a mu lórí Yoma báyìí. Gbìyànjú ọ̀rọ̀ míì, bíi "tailoring jobs" tàbí "phone repair course".' },
    unknown: { en: 'I don\'t have an answer for that yet. Reply {help} and a facilitator will answer you within 2 working days.',
      pcm: 'I never get answer for that one. Send {help} and facilitator go answer you inside 2 working days.',
      ha: 'Ban da amsar wannan tukuna. Aika {help} wani mai taimako zai ba ka amsa cikin kwanakin aiki 2.',
      yo: 'Mi ò tíì ní ìdáhùn sí ìyẹn. Fi {help} ránṣẹ́, olùrànlọ́wọ́ kan yóò dá ọ lóhùn láàrin ọjọ́ iṣẹ́ 2.' },
    menuMiss: { en: 'I didn\'t catch that. Reply with a number from the list, or type a question.',
      pcm: 'I no catch that one. Send one number from the list, or type your question.',
      ha: 'Ban gane ba. Aika lamba daga jerin, ko ka rubuta tambaya.',
      yo: 'Kò yé mi. Fi nọ́ńbà kan láti inú àtòjọ ránṣẹ́, tàbí kọ ìbéèrè kan.' }
  };
  var KEYS = {
    web: { again: 'RESTART', help: 'HELP', report: 'REPORT and the step number (e.g. REPORT 2)', checkin: 'CHECKIN' },
    whatsapp: { again: 'PLAN', help: 'HELP', report: 'REPORT', checkin: 'CHECKIN' }
  };
  function fill(s, channel) { var k = KEYS[channel] || KEYS.web; return s.replace(/\{(\w+)\}/g, function (_, x) { return k[x] || x; }); }
  function text(topic, lang, channel) {
    var t = A[topic] || M[topic]; if (!t) return '';
    return fill(t[lang] || t.en, channel);
  }

  // Listing search: "tailoring jobs in Kano", "any course on coding", "ina son aikin dinki"
  var JOB = /\b(jobs?|work|vacanc\w*|internships?|openings?|opportunit\w*|hiring|employ\w*|apprentice\w*|aiki|ayyuka|aikin|ise|isẹ|iṣẹ)\b/;
  var COURSE = /\b(courses?|training|learn|learning|class|classes|lessons?|study|kwas|kwasa|koyo|eko|ẹkọ)\b/;
  var STOP = ' a an the and or for of on in at to with is are am be i me my you your we us any some find show give get want need looking look search there here near can could please pls abeg dey de for which what where how who do does is are job jobs work works vacancy vacancies internship internships opening openings opportunity opportunities hiring employment course courses training learn learning class classes lesson lessons study online free nigeria nigerian lagos kano abuja ibadan fct oyo rivers state ina son aiki aikin ayyuka kwas kwasa koyo nemo mani min ni ise eko mo fe wa fun mi ati ninu ni ati good new best ';
  // Hausa and Yoruba words for common work, so a search finds English listing titles
  var SYN = { dinki: 'tailor', teloli: 'tailor', kitso: 'hair', gyaran: 'repair', waya: 'phone', noma: 'farm', gona: 'farm', girki: 'cook', abinci: 'food', tuki: 'driver', direba: 'driver',
    kwamfuta: 'computer', kasuwanci: 'business', sayarwa: 'sales', kiwon: 'poultry', kaji: 'poultry', aso: 'fashion', ranso: 'tailor', irun: 'hair', oko: 'farm', ounje: 'food', sise: 'cook',
    foonu: 'phone', komputa: 'computer', owo: 'business', ta: 'sales', adiye: 'poultry', awako: 'driver', okada: 'delivery', keke: 'delivery', solar: 'solar', coding: 'coding', code: 'coding', cv: 'resume' };
  // Words too broad to stand alone: a match on only these isn't a real match ("phone repair" must not find "concrete repair")
  var BROAD = ' repair skills skill basic basics introduction intro business service services management manager digital design sales marketing work support assistant officer development program programme beginners beginner ';
  var ADVANCED = /\b(professionals?|advanced|masterclass|executives?|managers?|phd|msc|mba|postgraduate|diploma in|senior)\b/i;
  var STATE_WORDS = { lagos: /\blagos|ikeja|lekki/, kano: /\bkano\b/, fct: /\babuja|\bfct\b/, oyo: /\boyo\b|ibadan/, rivers: /\brivers\b|port harcourt/ };
  function wants(t) { return JOB.test(t) ? 'opps' : COURSE.test(t) ? 'courses' : null; }
  function terms(t) {
    return t.split(/[^a-z0-9]+/).filter(function (w) { return (w.length >= 3 || /^(cv|it|ai|ui|ux)$/.test(w)) && STOP.indexOf(' ' + w + ' ') < 0; })
      .map(function (w) { return SYN[w] || w; }).filter(function (w, i, all) { return all.indexOf(w) === i; }).slice(0, 6);
  }
  function stem(w) { return w.replace(/(ing|ers|er|s)$/, ''); }
  function hit(title, ws) {
    var tw = norm(title).split(/[^a-z0-9]+/).map(stem);
    return ws.filter(function (w) { var s = stem(w); return tw.some(function (x) { return x === s || (s.length >= 4 && x.indexOf(s) === 0); }); }).length;
  }
  // Listings that must never be offered: the same checks as the plan builder, without the person's own profile
  function basicBlock(x, today, kind) {
    if (x.forOrgs || x.otherCountry || x.otherLanguage || x.scam || x.linkBroken || x.expired || x.pseudo) return true;
    if (kind === 'opps' && (x.deadline === 'ongoing' || (!x.deadline && !x.openEnded))) return true;   // no clear deadline, as in plans
    if (x.deadline && x.deadline !== 'ongoing' && String(x.deadline).slice(0, 10) < today) return true;
    return false;
  }
  function search(q, catalogue, opts) {
    opts = opts || {};
    var t = norm(q), kind = opts.kind || wants(t); if (!kind || !catalogue) return null;
    var ws = terms(t); if (!ws.length) return null;
    var today = opts.today || new Date().toISOString().slice(0, 10), block = opts.block;
    var specific = ws.filter(function (w) { return BROAD.indexOf(' ' + w + ' ') < 0; });
    var where = null; for (var st in STATE_WORDS) if (STATE_WORDS[st].test(t)) where = st;
    var list = (catalogue[kind] || []).filter(function (x) { return !basicBlock(x, today, kind) && !(block && block(x)); })
      .map(function (x) {
        var s = hit(x.title, ws);
        if (s && specific.length && !hit(x.title, specific)) s = 0;
        if (s && ADVANCED.test(x.title)) s -= 0.5;   // beginners first
        if (s && where && ((x.states || []).indexOf(where) >= 0 || norm(x.title).indexOf(where === 'fct' ? 'abuja' : where) >= 0)) s += 0.5;   // in the state they named
        if (s && x.p2e) s += 0.25;
        return { x: x, s: s };
      }).filter(function (r) { return r.s > 0; })
      .sort(function (p, q2) { return q2.s - p.s; });
    // When some listings match every word, show only those
    if (list.length && ws.length > 1) { var best = Math.floor(list[0].s); if (best >= 2) list = list.filter(function (r) { return r.s >= best - 0.5; }); }
    var seen = {}, out = [];
    for (var i = 0; i < list.length && out.length < (opts.limit || 3); i++) {
      var k = norm(list[i].x.title); if (seen[k]) continue; seen[k] = 1; out.push(list[i].x);
    }
    return { kind: kind, terms: ws, items: out };
  }

  // The main entry point. Returns {topic, text, items?} or null when nothing fits.
  function find(q, lang, opts) {
    opts = opts || {};
    var t = norm(q), channel = opts.channel || 'web';
    if (!t) return null;
    // "tailoring jobs", "CV courses": a search, unless there is nothing to search for ("jobs near me")
    var looksSearch = !!wants(t) && !/how (do|can|to|should) i apply/.test(t) && terms(t).length > 0;
    for (var i = 0; i < ORDER.length; i++) {
      var id = ORDER[i];
      if (looksSearch && ['data', 'apply', 'location', 'yoma', 'greeting', 'cv', 'p2e', 'certificate'].indexOf(id) >= 0) continue;   // "data entry jobs", "jobs near me": search instead
      if (A[id].re.test(t)) return { topic: id, text: text(id, lang, channel) };
    }
    if (looksSearch && opts.catalogue) {
      var r = search(q, opts.catalogue, { block: opts.block, today: opts.today });
      if (r) return { topic: 'search', kind: r.kind, items: r.items, text: text(r.items.length ? 'found' : 'none', lang, channel) };
    }
    return null;
  }

  function topics() { return ORDER.map(function (id) { return { id: id, about: ABOUT[id] }; }); }
  return { find: find, search: search, text: text, norm: norm, topics: topics, wants: wants, urgent: urgent };
})();
