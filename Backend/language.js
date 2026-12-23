// Language detection that needs no network. Used by the server and by the browser demo.
const franc = require("franc");

const UNICODE_RANGES = [
    { lang: "Telugu",    re: /^[\u0C00-\u0C7F]+$/  },
    { lang: "Hindi",     re: /^[\u0900-\u097F]+$/  },
    { lang: "Tamil",     re: /^[\u0B80-\u0BFF]+$/  },
    { lang: "Kannada",   re: /^[\u0C80-\u0CFF]+$/  },
    { lang: "Malayalam", re: /^[\u0D00-\u0D7F]+$/  },
    { lang: "Bengali",   re: /^[\u0980-\u09FF]+$/  },
    { lang: "Gujarati",  re: /^[\u0A80-\u0AFF]+$/  },
    { lang: "Punjabi",   re: /^[\u0A00-\u0A7F]+$/  },
    { lang: "Odia",      re: /^[\u0B00-\u0B7F]+$/  },
    { lang: "Urdu",      re: /^[\u0600-\u06FF]+$/  },
    { lang: "Santali",   re: /^[\u1C50-\u1C7F]+$/  },
    { lang: "Manipuri",  re: /^[\uABC0-\uABFF]+$/  },
    { lang: "Sinhala",   re: /^[\u0D80-\u0DFF]+$/  },
    { lang: "Thai",      re: /^[\u0E00-\u0E7F]+$/  },
    { lang: "Tibetan",   re: /^[\u0F00-\u0FFF]+$/  },
    { lang: "Myanmar",   re: /^[\u1000-\u109F]+$/  },
    { lang: "Khmer",     re: /^[\u1780-\u17FF]+$/  },
    { lang: "Lao",       re: /^[\u0E80-\u0EFF]+$/  },
    { lang: "Georgian",  re: /^[\u10A0-\u10FF]+$/  },
    { lang: "Armenian",  re: /^[\u0530-\u058F]+$/  },
    { lang: "Ethiopic",  re: /^[\u1200-\u137F]+$/  },
    { lang: "Chinese",   re: /^[\u4E00-\u9FFF\u3400-\u4DBF]+$/ },
    { lang: "Japanese",  re: /^[\u3040-\u309F\u30A0-\u30FF]+$/ },
    { lang: "Korean",    re: /^[\uAC00-\uD7AF\u1100-\u11FF]+$/ },
    { lang: "Russian",   re: /^[\u0400-\u04FF]+$/  },
    { lang: "Greek",     re: /^[\u0370-\u03FF]+$/  },
];
const WORD_DICT = {
    Telugu: { weight: 8, words: new Set(["neeru","neellu","neerupotu","neeruravvatledu","neeruprapti","neetipaarana","karrent","karanthu","viddyut","bijili","lightlu","currentu","road","raste","chettupoyindi","potalu","gundalu","hospital","aspathri","doctor","vaidyulu","rogulu","sathru","police","policevadu","theesukellandi","complaint","complaintivvandi","cheppandi","cheyandi","ivvandi","vastundi","padutundi","telusindi","avutundi","poindi","unnaru","chesaru","ivvaledu","kaddu","gurthu","parugettaledu","raavatamladu","kaluguladu","chesavadu","chusukovatamladu","meeru","memu","maa","naaku","nenu","meeku","vaallaki","vaallu","andukani","ledu","undi","kani","andi","tundi","ndi","indi","rojulu","nelalu","vaaram","gantalaku","nimishaalu","ippudu","munde","taruvata","ninna","nede","raatri","paggati","inti","illu","vittu","veedhi","parikara","samasya","samasyalu","prajasakti","prabhutva","dabbulu","phee","seva","shikayat","dayachesi","meeru","garu","ayya","amma","babu"]) },
    Hindi: { weight: 7, words: new Set(["paani","pani","jal","paanipurti","paanibandh","nalka","nali","bijli","bijlee","light","bijlikata","bijligul","katauti","sadak","rasta","raste","gaddha","toot","kharab","bandh","aspatal","dawakhana","dawa","doctor","bimari","ilaj","swasthya","police","thana","darj","shikayat","report","faryad","maamla","karo","kiya","gaya","raha","rahi","hain","hai","kar","de","lo","karke","jao","aao","bolo","suno","dekho","batao","lao","rakho","nahin","nahi","nai","mat","tha","thi","the","hoga","hogi","mujhe","mera","meri","hum","hamare","hamara","hamari","aap","aapka","aapki","woh","unka","unki","unhone","yahan","wahan","yeh","wo","voh","is","us","ek","do","teen","ghante","din","hafte","mahine","saal","kal","aaj","abhi","jaldi","der","kabse","kitne","kab","subah","sham","raat","ghar","makaan","mohalla","basti","gaon","sheher","zila","rajya","paisa","rupaye","fee","seva","vibhag","adhikari","kaamgar","bahut","thoda","zyada","bilkul","zaroor","shayad","lekin","aur","ya","par","mein","se","ko","ka","ki","ke","tha","ho","takleef","dikkat","museebat","pareshani","shikayat","arzee","nivaas","safai","kachra","suraksha","ration","batta"]) },
    Tamil: { weight: 8, words: new Set(["thanni","thaani","kudineer","neermangal","neerpirachane","minjsaram","minsal","current","lightpogattu","minsaram","vandal","vandalkal","tharaivettu","therkuzhi","paathai","maruthuvamanai","maaruthuvamanai","doctor","oosipodunga","marunthuvattam","kaval","thuraiyinar","pugatchi","sathingal","nerungal","piragu","kodunga","pannunga","seyyunga","varuvanga","poovanga","sonnanga","theriyavillai","mudiyadhu","vendum","venam","illai","irukku","mudiyala","varala","seyyala","theriyum","therium","neenga","naanga","avanga","avan","aval","naan","naam","nee","avar","ungaluku","engaluku","thanku","ungal","engal","avargal","naalkal","maadham","vaaram","nimidam","ippove","inniku","nethu","naale","iravu","kalai","maalai","saayankaalam","veedu","teru","graama","nagaraththil","polistanam","arivu","kaasu","seiva","thurai","adhikaari","thozhilalar","matram","romba","konjam","ellam","pochu","aagiduthu","sollunga","enna","eppo","enge","yaaru","epaddi","ethanai","yen"]) },
    Kannada: { weight: 8, words: new Set(["neeru","neeravari","neerugaagi","neershapurava","vidhyut","vidyut","bijli","light","currentu","lightilla","raste","rastheya","gundimege","tottilu","thothilu","aspatra","davaakhane","doctor","rasada","vidhaanavara","rogavadavarege","polisu","thane","dakhal","pugatchi","shikaytu","hanteyu","madbekku","kodbekku","helikodbekku","aagoythu","agalla","bandu","hogi","nodi","keli","heli","tago","kodo","bekilla","beku","neevu","naavu","avaru","avan","avaLu","nimma","namma","avara","avarige","nimage","namage","ivaru","ee","aa","adu","idu","dinagalu","maathu","vaara","nimisha","illi","aaga","irodu","ninne","naale","idu","ee","raatri","belage","saanje","mane","raste","hobi","grama","nagara","jilla","rajya","haana","seva","vibhaaga","adhikari","karmikaru","badalaavane","thumba","konjada","ellaa","aagide","aagtide","heeLri","enu","eshtu","yaake","yaaru","henge","ellu","yaavaga"]) },
    Malayalam: { weight: 8, words: new Set(["vellam","kudivellam","jalasechanam","nallavellam","vellamprasakti","karant","minsaram","kareant","lightpogayi","bidyut","raste","vaazhikal","chuzhikal","potuvizhuthal","thumbaadhanam","aarogyam","asupathri","doctor","marikunnu","chikithsa","rogam","polisu","sthanavu","parathu","pugatchi","sahayikkanam","venam","venda","kittunilla","cheyyunilla","parayunnu","cheyyum","varund","pokunna","irrikkunna","und","undo","illa","aanu","sahaayikkuka","kodukkuka","thedum","adiyunna","cheyvaan","njangal","ningal","avaru","avan","aval","njaan","naam","ningalude","avarkku","njangalku","ente","ninte","avante","divasam","maasam","azhcha","nimisham","ippol","ithu","innale","naale","raathri","ravile","vaikuntu","sammayam","veedu","nagar","gramam","jilla","samsthaanam","naadukal","panam","sevana","vibhagam","adhikaari","kaarmikan","maarutham","valare","konjam","ellaam","aayi","aakunna","paryaayanam","enthu","evidey","aaru","epaddi","ethra","enthukondu"]) },
    Bengali: { weight: 8, words: new Set(["jal","pani","khawaryogya","nalerjal","jalprapti","biddyut","bijli","loadshedding","lightchole","bidjut","rasta","raasta","gaddha","rastakhana","bhangapaaka","hapataal","hospital","daktar","rog","chikitsha","swasthya","police","thana","obhiyog","pulis","doshtu","hoyeche","korche","deyni","asheni","jacche","pabe","jabe","karo","kori","balo","suno","dekho","nao","diye","niye","amader","tader","apnar","apni","amra","tara","ami","aami","tumi","se","tar","aamader","taader","apnaader","din","mash","saptah","ghanta","akhon","kal","aaj","pore","age","raate","subhe","bikal","raat","shokal","sondha","bari","ghar","para","graam","shahar","jela","rajyo","taka","paisa","seva","vibhag","adhikari","karmi","poribarton","khub","ektu","shob","hoeche","hoiche","bolun","shunun","kothay","kobe","keno","ke","ki","koto","kokhon"]) },
    Marathi: { weight: 8, words: new Set(["paani","pani","jalasechan","nalache","jalpuravtha","vij","bijli","light","currentkapat","vidyut","lightkapat","rasta","khaddye","roadtoot","vaadhaaree","maargavighna","rugnalaya","davakhana","doctor","aushadhi","arog","swasthya","police","theene","takrar","faryaad","darj","sahaayya","aahe","nahi","amhi","tumhi","dyaa","karaa","sangaa","yenar","saang","bagh","ghe","de","ye","ja","thev","kelo","gelo","aaplyala","tumhala","tyala","tila","amhala","kunaala","aapan","tu","tum","to","ti","te","he","she","tya","divas","mahina","aThavda","taas","ata","kal","aaj","nantar","aadhi","raat","subahi","sandhyakali","velaa","wakhat","ghar","ghaav","parisar","gaav","shahar","jilla","rajya","paise","rupaye","seva","vibhag","adhikari","karmi","badal","khup","thoda","sagle","jhale","hoil","saanga","aika","kay","keva","ka","kiti","kuthe","koni","kadhi","takda"]) },
    Odia: { weight: 8, words: new Set(["pani","jala","khiapani","nalikapani","paniprapti","biddyut","bijuli","current","lightgala","biddyutbandha","rasta","rastaghata","pothara","rastagaddha","maarga","aspatal","daktar","oushada","rogi","swasthya","chikitsa","police","thana","obhiyog","dakhal","sahaayata","nirapatta","achi","deba","pariba","janila","asuni","kahuchi","thae","hela","kara","deka","suna","jaa","aa","rakha","chha","amaku","tumaku","tahaku","mo","tuma","sehi","ama","amo","apana","tahara","amanku","tamanku","ehi","sei","tahi","dina","masa","saptaha","ghanta","aaji","kali","ekhana","pare","agaru","raatri","subha","bihaana","bikal","samaya","ghara","para","gaon","sahar","jilla","rajya","thikana","taka","paisa","seva","vibhaga","adhikari","karmi","paribartana","khuba","kichu","sabi","heiachi","heiba","kahante","sunanti","kemiti","kete","kahare","asiba","kahiba","kana","bisare"]) },
    Gujarati: { weight: 7, words: new Set(["pani","jal","bijli","sadak","aspatal","police","phariyad","nathi","ame","tamne","aapjo","che","farayad","takleef","amaaraa","tamaaraa","aavo","javo","karo","bolo","suno","divas","mahino","pan","ne","thi","ma","nu","naa","shu","kyare","kyan","kem","kaon","ketlaa","kai","aavre"]) },
    Punjabi: { weight: 7, words: new Set(["paani","bijli","sadak","aspatal","pulis","shikayat","takleef","saanu","tenu","unnu","assi","tusi","oh","oho","kinne","kithe","kado","kyun","dasna","pata","janda","jana","aana","karo","suno","dasda","janda","kehna","akhna","labna"]) },
    Urdu: { weight: 7, words: new Set(["paani","bijli","sadak","aspatal","police","shikayat","arz","faryaad","huzoor","janab","sahib","maharaj","mujhe","hamara","unka","yahan","wahan","abhi","jaldi","zaroor","bilkul","takleef","pareshani","museebat","intizaam","haalat","masla"]) },
    English: { weight: 5, words: new Set(["water","supply","electricity","power","road","roads","pothole","drainage","sewage","garbage","waste","hospital","health","police","complaint","problem","issue","broken","damaged","not","working","please","help","fix","repair","resolve","request","urgent","street","light","pipe","leak","flood","blocked","dirty","no","available","since","days","months","weeks","hours","pending","office","department","officer","authorities","government"]) },
    Assamese: { weight: 7, words: new Set(["paani","pani","bijuli","bidyut","rasta","ghar","ghoror","hospital","daktar","doctor","police","complaint","samasya","nai","ase","hobo","kora","diya","lowa","koribole","lagibo","aamaar","aamar","amaar","apunar","apuni","aami","tumi","xi","kiman","kenekoi","kot","koboloi","dhoribo","goisil","ahise","xadhu","bhaal","bhal","biya","besi","olop","dheere","mohila","manuh","lokh","ghore","bazaar","office","sarkar","jiladhikari","jila","thana","pradhan","panchayat"]) },
    Nepali: { weight: 7, words: new Set(["paani","bijuli","batti","sadak","ghar","aspatal","prahari","samasya","ujaree","guna","kura","garnu","dinu","linu","cha","chha","chhaina","thiyo","thyo","huncha","bhayo","mero","timro","usko","hamro","tapai","tapaiko","ma","hami","kaha","kahile","kasari","kati","kina","ke","kun","gaau","sahar","jilla","ward","nagarpalika","gaupalika","sarkar","adhikari","karyalaya","nirdeshak"]) },
    Maithili: { weight: 7, words: new Set(["paani","bijli","sadak","ghar","aspatal","thana","samasya","karba","deba","leba","jaaib","aaib","acchi","achhi","nahi","hai","hain","rahi","chhau","achhi","hamar","tohar","ohkar","hamra","apne","hum","ahaan","katay","kahi","kahiye","kahe","kine","ki","kon","gaau","sahar","jila","panchayat","sarkar"]) },
    Konkani: { weight: 7, words: new Set(["udak","vij","rosto","ghor","hospital","police","samasya","kor","di","ghe","ye","voch","asa","naa","mhaka","tuka","amka","tumka","hanv","tum","amhi","khai","kedy","koso","kitlo","kiteak","kitem","konn","gaav","shahar","taluka","panchayat","sarkar"]) },
    Sanskrit: { weight: 6, words: new Set(["jalam","vidyut","maargah","gruham","chikitsalayam","aarakshakah","samasya","karoti","dadaati","gruhnaati","asti","naasti","bhavati","syaat","aaseet","bhavishyati","mama","tava","asya","asmaakam","yushmaakam","aham","tvam","kutra","kadaa","katham","kati","kasmaat","kim","kah","graamah","nagaram","janpadah","raajyam","sarkarah"]) },
    Dogri: { weight: 7, words: new Set(["paani","bijli","sadak","ghar","hospital","thana","takleef","karna","dena","lena","jaana","aana","ae","hai","nai","si","hoye","hona","kara","mera","tera","saada","tusaada","mai","tui","assi","kithe","kadun","kiven","kitna","kyun","ki","kon","pind","shahar","jila","panchayat","sarkar"]) },
    Kashmiri: { weight: 7, words: new Set(["aab","bijli","sadak","ghar","hospital","thana","mushkil","karnay","dyun","hyun","gatshun","yun","chhu","chhe","chhena","aas","os","gayi","banaav","myon","chhon","temis","saanis","boh","tse","aes","kati","kus","kemyah","kyazi","kyah","yeli","gaav","shahar","tehsil","panchayat","sarkar"]) },
    Sindhi: { weight: 7, words: new Set(["paani","bijli","rasto","ghar","hospital","thano","takleef","karan","dian","khan","wanjan","aachhan","aahe","naahe","huo","huee","ahyan","kando","muhinja","tuhinja","hunjo","asaanjo","maan","toon","hoo","kithe","kaday","kiyan","kitro","chho","chaee","kaun","gaoth","shahar","taluko","panchayat","sarkar"]) },
    Bodo: { weight: 6, words: new Set(["dui","electric","lambi","nogo","hospital","police","gwrbw","mwn","hwnba","hwnnanwi","nonga","ong","ang","nwng","bi","jwngnini","bai","abo","bele","mabe","gwnang","swnai","badw","mwnw","gaon","nagar","jilla","panchayat","sarkar"]) },
    Manipuri: { weight: 7, words: new Set(["ishing","meifam","lambi","yum","hospital","police","awaba","tou","pi","lou","chatlak","lak","lei","leite","natte","khari","oire","laklaba","eigi","nanggi","mahakki","eikhoigi","ei","nang","mahak","karamba","karamda","kanano","kaya","karigumba","khungan","sahar","jilla","panchayat","sarkar"]) },
    Santali: { weight: 7, words: new Set(["daa","bijli","hora","orak","hospital","police","sawta","ruwa","ema","nel","chal","hiju","menae","baan","kanae","inren","gea","taikena","ing","am","uni","aale","aling","aben","okare","okoe","chet","chetan","chetleka","ato","nagar","jilla","panchayat","sarkar"]) },
    French: { weight: 5, words: new Set(["eau","electricite","route","maison","hopital","police","probleme","faire","donner","prendre","aller","venir","est","sont","pas","etait","sera","avoir","etre","mon","ton","son","notre","votre","leur","je","tu","il","ou","quand","comment","combien","pourquoi","que","qui","ville","village","departement","gouvernement"]) },
    Spanish: { weight: 5, words: new Set(["agua","electricidad","camino","casa","hospital","policia","problema","hacer","dar","tomar","ir","venir","es","son","no","era","sera","haber","ser","estar","mi","tu","su","nuestro","yo","usted","el","ella","donde","cuando","como","cuanto","porque","que","quien","ciudad","pueblo","departamento","gobierno"]) },
    Portuguese: { weight: 5, words: new Set(["agua","eletricidade","estrada","casa","hospital","policia","problema","fazer","dar","tomar","ir","vir","nao","sim","esta","sao","foi","sera","ter","ser","meu","teu","seu","nosso","eu","voce","ele","ela","onde","quando","como","quanto","porque","que","quem","cidade","aldeia","governo","departamento"]) },
    German: { weight: 5, words: new Set(["wasser","strom","strasse","haus","krankenhaus","polizei","problem","machen","geben","nehmen","gehen","kommen","ist","sind","nicht","war","wird","haben","sein","mein","dein","sein","unser","ich","du","er","sie","wo","wann","wie","wieviel","warum","was","wer","stadt","dorf","regierung","amt"]) },
    Arabic: { weight: 5, words: new Set(["maa","kahraba","tariq","bait","mustashfa","shurta","mushkila","yafal","yuati","yakhud","yadhhab","yaati","huwa","hiya","nahnu","antum","ana","anta","anti","ayna","mata","kayfa","kam","limadha","madha","man","madinah","qaryah","hukuma","dawla"]) },
};
const MORPHEME_PATTERNS = {
    Telugu: { weight: 7, suffixes: ["andi","tundi","ndi","indi","meru","ledu","undi","garu","vadu","aaru","kani","chey","vundi","poyindi","ayindi","chestunnaru","chesaru","chesindi","chestundi","taru"], prefixes: [] },
    Hindi: { weight: 6, suffixes: ["nahi","wala","wali","wale","kar","karo","kiya","gaya","raha","rahi","rahe","hai","hain","tha","thi","the","hoga","hogi","honge","karna","jaana","aana","lena"], prefixes: ["har","kuch","sab","koi","mere","tera","aap","hum"] },
    Tamil: { weight: 7, suffixes: ["nga","inga","illa","enna","kku","thann","vantu","sollu","teru","paar","ndu","thal","pal","gal","kal","dal","undu","paduthu","seyyungo","varugo","poigo","sonnango"], prefixes: [] },
    Kannada: { weight: 7, suffixes: ["bekku","alla","illi","haagu","namma","nimma","avaru","neevu","adru","bidu","idhe","agidhe","madidhe","heli","thumba","agalla","kodbekku","helikodbekku","madtini"], prefixes: [] },
    Malayalam: { weight: 7, suffixes: ["kittunilla","cheyyunilla","njangal","ningal","parayunnu","evidey","undu","illa","aayi","aakum","pokum","varum","cheyyum","nalkunna","thanrna","ninnum","polum","kaanaam"], prefixes: [] },
    Bengali: { weight: 7, suffixes: ["hoyeche","korche","amader","jacche","asheni","deyni","kothay","apnar","bolun","thakbe","hobey","nebe","giyeche","pelam","paini","boro","choto","bhalo","kharap","ekhane"], prefixes: [] },
    Odia: { weight: 7, suffixes: ["achi","deba","amaku","tumaku","kahiba","pariba","janila","asuni","ghare","kahuchi","hela","thae","heichi","deinahin","paainchi","aasuchi","karuchhi","kahucha","thaauchi"], prefixes: [] },
    Marathi: { weight: 7, suffixes: ["aahe","nahi","amhi","tumhi","dyaa","karaa","sangaa","yenar","ganar","aaplyala","tumhala","kuthe","kiti","keva","takda","jhala","jhali","jhale","hote","hoti","hote","asaal"], prefixes: [] },
    Assamese: { weight: 7, suffixes: ["ase","nai","hobo","kora","diya","lowa","bole","lagibo","goisil","ahise","korise","gol","dile","lole","hol"], prefixes: [] },
    Nepali: { weight: 7, suffixes: ["cha","chha","chhaina","thiyo","thyo","huncha","bhayo","garnu","dinu","linu","janu","aunu","hune","garne"], prefixes: ["ma","hami","tapai","timro","mero","hamro"] },
    Maithili: { weight: 7, suffixes: ["acchi","achhi","chhau","hain","jhau","ahaan","aith","karba","deba","leba","jaaib","aaib","rahal","gelau"], prefixes: ["hamar","tohar","ohkar","hamra"] },
    Konkani: { weight: 7, suffixes: ["asa","naa","ghe","voch","zaunk","kelo","keli","korcho","korchi","ditam","ghetam","yetalem"], prefixes: ["hanv","tum","amhi","tumhi","mhaka","tuka"] },
    Dogri: { weight: 7, suffixes: ["ae","hai","nai","si","hoye","kara","ditta","litta","giaa","ayaa","karna","jaana","aana","lena"], prefixes: ["mai","tui","assi","tussi","mera","tera","saada"] },
    Kashmiri: { weight: 7, suffixes: ["chhu","chhe","chhena","gatshun","yun","karnay","dyun","hyun","gayi","banaav","koru","poru","govu"], prefixes: ["boh","tse","aes","myon","chhon"] },
    Manipuri: { weight: 7, suffixes: ["lei","leite","natte","khari","oire","laklaba","thoklaba","chatle","lakle","thokle","piraba","pibage"], prefixes: ["ei","nang","mahak","eigi","nanggi","mahakki"] },
};
const PHONETIC_HEURISTICS = {
    Telugu: { patterns: [/\b\w+(undi|tundi|wundi|wundi)\b/i,/\b(meeru|memu|meeku|vaallaki)\b/i,/\b\w+(andi|cheyandi|ivvandi)\b/i,/\b(neeru|neellu|neerupotu)\b/i,/\b(ledu|ledhu|leddu)\b/i,/\b(vachindi|poyindi|ayindi)\b/i,/cheppand/i,/chevand/i,/cheyand/i], weight: 9 },
    Hindi: { patterns: [/\b(nahi|nahin|nai)\b/i,/\b(paani|pani)\b/i,/\b(bijli|bijlee)\b/i,/\b(karke|karenge|karunga)\b/i,/\b(hain|nahi|bahut|wala)\b/i,/\b(mujhe|hamara|hamare|aapka)\b/i,/[aeiou]ke\b/i], weight: 8 },
    Tamil: { patterns: [/\b(illa|illai)\b/i,/\b\w+(nga|inga)\b/i,/\b(kodunga|pannunga|seyyunga)\b/i,/\b(thanni|thaan|thaani)\b/i,/\b(enna|eppo|enge|epaddi)\b/i,/sollunga|paarunga/i], weight: 9 },
    Kannada: { patterns: [/\b\w+bekku\b/i,/\b(illi|alla|haagu)\b/i,/\b(namma|nimma|avaru)\b/i,/\b(agalla|agidhe|madidhe)\b/i,/\b(thumba|konjada)\b/i], weight: 9 },
    Malayalam: { patterns: [/kittunilla/i,/cheyyunilla/i,/\b(njangal|ningal)\b/i,/\b(evidey|evidunde)\b/i,/\b(vellam|karant)\b/i], weight: 9 },
    Bengali: { patterns: [/hoyeche/i,/\b(amader|apnar|apni)\b/i,/korche|jacche/i,/\b(kothay|kobe|keno)\b/i,/\b(asheni|deyni)\b/i], weight: 9 },
    Odia: { patterns: [/\b(amo|ama)\b/i,/\b(amaku|tumaku)\b/i,/\bachi\b/i,/kahiba|pariba/i,/\b(ghare|asuni)\b/i], weight: 9 },
    Marathi: { patterns: [/\b(aahe|nahi)\b/i,/\b(amhi|tumhi)\b/i,/\b(aaplyala|tumhala)\b/i,/dyaa\b|karaa\b|sangaa\b/i,/\b(takda|zhale|zhali)\b/i], weight: 9 },
    Assamese: { patterns: [/\b(ase|nai|hobo)\b/i,/\b(aamaar|apunar|apuni)\b/i,/\b(kenekoi|koboloi)\b/i,/goisil|ahise|korise/i], weight: 9 },
    Nepali: { patterns: [/\b(cha|chha|chhaina)\b/i,/\b(mero|timro|hamro)\b/i,/\b(tapai|tapaiko)\b/i,/huncha|bhayo|thiyo/i,/\b(garnu|dinu|linu)\b/i], weight: 9 },
    Maithili: { patterns: [/\b(acchi|achhi|chhau)\b/i,/\b(hamar|tohar|ohkar)\b/i,/\b(ahaan|hamra|apne)\b/i,/karba|deba|leba/i], weight: 8 },
    Konkani: { patterns: [/\b(hanv|tum|amhi)\b/i,/\b(mhaka|tuka|amka)\b/i,/\b(asa|naa|zaunk)\b/i,/kelo|keli|korcho/i], weight: 8 },
    Dogri: { patterns: [/\b(ae|hai|nai|si)\b/i,/\b(mai|tui|assi|tussi)\b/i,/\b(kithe|kadun|kiven)\b/i,/ditta|litta|hoye/i], weight: 8 },
    Kashmiri: { patterns: [/\b(chhu|chhe|chhena)\b/i,/\b(boh|tse|aes)\b/i,/\b(myon|chhon|temis)\b/i,/gatshun|karnay|dyun/i], weight: 8 },
    Manipuri: { patterns: [/\b(lei|leite|natte)\b/i,/\b(ei|nang|mahak)\b/i,/\b(eigi|nanggi|eikhoigi)\b/i,/laklaba|thoklaba|chatle/i], weight: 8 },
};
function analyzeWordsDeep(text) {
    const results = {
        wordMatches    : [],
        langScores     : {},
        totalWords     : 0,
        coveredWords   : 0,
        dominantLang   : null,
        confidence     : 0,
        method         : "L5-word-analysis",
        weight         : 6,
    };
    const words = text.toLowerCase()
        .split(/[\s,।，。\n\r\t]+/)
        .map(w => w.replace(/[^\w\u0080-\uFFFF]/g, ""))
        .filter(w => w.length >= 2);
    results.totalWords = words.length;
    if (words.length === 0) return results;
    const devanagariLang = disambiguateDevanagari(text);
    const bengaliLang = disambiguateBengali(text);
    const add = (lang, score, word, method) => {
        results.langScores[lang] = (results.langScores[lang] || 0) + score;
        results.wordMatches.push({ word, lang, method, score });
        results.coveredWords++;
    };
    for (const word of words) {
        let matched = false;
        for (const { lang, re } of UNICODE_RANGES) {
            if (re.test(word)) {
                let resolvedLang = lang;
                if (lang === "Hindi") resolvedLang = devanagariLang;
                else if (lang === "Bengali") resolvedLang = bengaliLang;
                add(resolvedLang, 10, word, "unicode");
                matched = true;
                break;
            }
        }
        if (matched) continue;
        let dictMatch = false;
        for (const [lang, { weight, words: dictSet }] of Object.entries(WORD_DICT)) {
            if (dictSet.has(word)) {
                add(lang, weight, word, "dict");
                dictMatch = true;
                break;
            }
        }
        if (dictMatch) { matched = true; continue; }
        for (const [lang, { weight, suffixes, prefixes }] of Object.entries(MORPHEME_PATTERNS)) {
            for (const suf of suffixes) {
                if (word.endsWith(suf) && word.length > suf.length + 1) {
                    add(lang, weight * 0.7, word, `suffix:${suf}`);
                    matched = true;
                    break;
                }
            }
            if (matched) break;
            for (const pre of (prefixes || [])) {
                if (word.startsWith(pre) && word.length > pre.length + 1) {
                    add(lang, weight * 0.6, word, `prefix:${pre}`);
                    matched = true;
                    break;
                }
            }
            if (matched) break;
        }
        if (matched) continue;
    }
    const fullLower = " " + text.toLowerCase() + " ";
    for (const [lang, { patterns, weight }] of Object.entries(PHONETIC_HEURISTICS)) {
        let hits = 0;
        for (const pat of patterns) {
            if (pat.test(fullLower)) hits++;
        }
        if (hits > 0) {
            const score = hits * weight * 1.2;
            results.langScores[lang] = (results.langScores[lang] || 0) + score;
            results.wordMatches.push({ word: `[phonetic:${lang}]`, lang, method: "phonetic", score });
        }
    }
    const sorted = Object.entries(results.langScores).sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return results;
    const [winner, winScore] = sorted[0];
    const second = sorted[1]?.[1] || 0;
    const totalScore = sorted.reduce((s, [, v]) => s + v, 0);
    const margin = winScore > 0 ? (winScore - second) / winScore : 0;
    results.dominantLang  = winner;
    results.confidence    = Math.min(97, Math.round(40 + margin * 45 + (winScore / totalScore) * 25));
    results.language      = winner;
    if ((winner === "Hindi" || winner === "Marathi") && sorted.length > 1) {
        const marathiWords = /\b(aahe|amhi|tumhi|dyaa|karaa|sangaa|takda|aaplyala)\b/i;
        if (marathiWords.test(text) && winner === "Hindi") {
            results.dominantLang = "Marathi";
            results.language     = "Marathi";
        } else if (!marathiWords.test(text) && winner === "Marathi") {
            results.dominantLang = "Hindi";
            results.language     = "Hindi";
        }
    }
    return results;
}
function detectUnicode(text) {
    const blockHits = {};
    for (const { lang, re } of UNICODE_RANGES) {
        const hits = (text.match(new RegExp(re.source.replace(/\^|\$|\+/g, ""), "g")) || []).length;
        if (hits > 0) blockHits[lang] = (blockHits[lang] || 0) + hits;
    }
    if (blockHits["Hindi"]) {
        const dLang = disambiguateDevanagari(text);
        if (dLang !== "Hindi") {
            blockHits[dLang] = blockHits["Hindi"];
            delete blockHits["Hindi"];
        }
    }
    if (blockHits["Bengali"]) {
        const bLang = disambiguateBengali(text);
        if (bLang !== "Bengali") {
            blockHits[bLang] = blockHits["Bengali"];
            delete blockHits["Bengali"];
        }
    }
    if (blockHits["Urdu"]) {
        const urduMarkers = /[\u0679\u0688\u0691\u06BA\u06BE\u06C1\u06C3\u06D2]/;
        if (!urduMarkers.test(text)) {
            const arabicWords = /\b(في|من|على|إلى|عن|هذا|ذلك|التي|الذي|هل|إن)\b/;
            if (arabicWords.test(text)) {
                blockHits["Arabic"] = blockHits["Urdu"];
                delete blockHits["Urdu"];
            }
        }
    }
    const sorted = Object.entries(blockHits).sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return null;
    return { language: sorted[0][0], confidence: 100, method: "L1-unicode", weight: 10 };
}
const NGRAM_SIGS = {
    Telugu: ["tundi","undi ","ndi ","indi ","meru ","ledu ","andi ","garu ","vadu ","chey"],
    Hindi: ["nahi ","karo ","mein ","bijli","karke","raha ","rahi ","wala ","hain ","paani"],
    Tamil: ["nga ","inga ","illa ","enna ","kku ","thann","sollu","paar ","enge ","eppo"],
    Kannada: ["bekku","alla ","illi ","haagu","namma","nimma","avaru","neevu","adru ","bidu"],
    Marathi: ["aahe ","nahi ","amhi ","tumhi","dyaa ","karaa","sangaa","yenar","takda"],
    Bengali: ["hoyeche","korche","amader","jacche","asheni","deyni","kothay","apnar"],
    Odia: [" achi"," deba","amaku","tumaku","kahiba","pariba","janila"," amo "," ama ","asuni"],
    Gujarati: ["nathi ","ame ","tamne","aapjo","che ","farayad"],
    Punjabi: ["saanu","tenu ","janda","kithe","dasna"],
    Malayalam: ["kittunilla","cheyyunilla","njangal","ningal","parayunnu","evidey"],
    Assamese: ["ase ","nai ","hobo ","kora ","diya ","goisil","ahise","aamaar","apuni"],
    Nepali: ["cha ","chha ","chhaina","huncha","bhayo","thiyo","garnu","mero ","hamro"],
    Maithili: ["acchi","achhi","chhau","hamar","tohar","karba","deba ","ahaan"],
    Konkani: ["hanv ","mhaka","tuka ","amka ","zaunk","kelo ","korcho","asa "],
    Dogri: ["ae ","ditta","litta","hoye ","assi ","tussi","kithe","saada"],
    Kashmiri: ["chhu ","chhe ","chhena","gatshun","boh ","myon ","dyun "],
    Manipuri: ["lei ","leite","natte","laklaba","eigi ","nanggi","chatle"],
};
function detectNgram(text) {
    const lower  = " " + text.toLowerCase() + " ";
    const scores = {};
    for (const [lang, patterns] of Object.entries(NGRAM_SIGS)) {
        let hits = 0;
        for (const p of patterns) { if (lower.includes(p)) hits++; }
        if (hits > 0) scores[lang] = hits;
    }
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return { language: "English", confidence: 40, method: "L3-ngram", weight: 2 };
    const [lang, hits] = sorted[0];
    return { language: lang, confidence: Math.min(88, 38 + hits * 10), method: "L3-ngram", weight: 3 };
}
const FRANC_MAP = {
    hin: "Hindi",  tel: "Telugu",  tam: "Tamil",  kan: "Kannada",
    mal: "Malayalam", ben: "Bengali", guj: "Gujarati", pan: "Punjabi",
    ori: "Odia",   ory: "Odia",   urd: "Urdu",   mar: "Marathi",
    eng: "English", asm: "Assamese", nep: "Nepali", mai: "Maithili",
    kok: "Konkani", san: "Sanskrit", doi: "Dogri", kas: "Kashmiri",
    snd: "Sindhi",  mni: "Manipuri", sat: "Santali", bod: "Bodo",
    fra: "French",  spa: "Spanish",  por: "Portuguese", deu: "German",
    ara: "Arabic",  rus: "Russian",  zho: "Chinese", jpn: "Japanese",
    kor: "Korean",  tha: "Thai",     vie: "Vietnamese", tur: "Turkish",
    ita: "Italian", nld: "Dutch",    pol: "Polish",  swe: "Swedish",
    ind: "Indonesian", msa: "Malay", fil: "Filipino", heb: "Hebrew",
    fas: "Persian",
    hau:"Hindi",swh:"Hindi",som:"Hindi",bho:"Hindi",mwr:"Marathi",
    war:"Marathi",sco:"English",afr:"English",
};
function detectFranc(text) {
    try {
        if (typeof franc !== "function") return null;
        const code = franc(text, { minLength: 4 });
        const lang = FRANC_MAP[code];
        if (lang) return { language: lang, confidence: 52, method: `L4-franc(${code})`, weight: 2 };
        return { language: "English", confidence: 35, method: `L4-franc-unknown(${code})`, weight: 1 };
    } catch { return null; }
}
const DEVANAGARI_DISAMBIG = {
    Marathi:  /\b(आहे|नाही|आणि|करणे|होते|मला|तुम्ही|आम्ही|द्यायला|घ्यायला|काही|कसे|कुठे|आपल्याला|झाले|खूप|लवकर|सोडवा|आमच्या|तुमच्या|पाण्याची|माझा|माझी|माझे|तुमचा|तुमची|भागात|हवे|हवी|नको|चांगले|केले|केली|बघा|सांगा|करा|घ्या|येतो|जातो|बोला|विचारा|कोण|कधी|कसा|म्हणजे|आम्हाला|तुम्हाला|त्याला|तिला|आमचा|आमची|तुमचे)\b/,
    Sanskrit: /\b(अस्ति|नास्ति|भवति|कुर्यात्|ददाति|गच्छति|आगच्छति|तत्र|अत्र|एव|यथा|तथा|इति)\b/,
    Nepali:   /\b(छ|छैन|हुन्छ|भयो|गर्नु|दिनु|लिनु|तपाईं|हाम्रो|तिम्रो|मेरो)\b/,
    Maithili: /\b(अछि|नहि|करब|देब|लेब|जाइब|आइब|अहाँ|हमर|तोहर)\b/,
    Konkani:  /\b(आसा|ना|कर|दी|घे|हांव|तूं|आमकां|तुमकां)\b/,
    Dogri:    /\b(ऐ|है|नेईं|करना|देना|लेना|मैं|तुई|असी|तुसी)\b/,
    Bodo:     /\b(मोन|गोनांग|सोनाय|नोंथांग|बयनिफ्राय)\b/,
};
const BENGALI_DISAMBIG = {
    Assamese: /[\u09F0\u09F1]|(\b(অসমীয়া|হয়|নহয়|কৰ|আছে|নাই|হ'ব|ক'ত)\b)/,
};
const _DEV_MARKERS = {
    Marathi:  new Set(["आहे","नाही","आणि","करणे","होते","मला","तुम्ही","आम्ही","द्यायला","घ्यायला","काही","कसे","कुठे","आपल्याला","झाले","खूप","लवकर","सोडवा","आमच्या","तुमच्या","पाण्याची","माझा","माझी","माझे","तुमचा","तुमची","भागात","हवे","हवी","नको","चांगले","केले","केली","झाली","बघा","सांगा","करा","घ्या","येतो","जातो","बोला","विचारा","कोण","कधी","कसा","म्हणजे","आम्हाला","तुम्हाला","त्याला","तिला","आमचा","आमची","तुमचे"]),
    Sanskrit: new Set(["अस्ति","नास्ति","भवति","कुर्यात्","ददाति","गच्छति","आगच्छति","तत्र","अत्र","एव","यथा","तथा","इति"]),
    Nepali:   new Set(["छ","छैन","हुन्छ","भयो","गर्नु","दिनु","लिनु","तपाईं","हाम्रो","तिम्रो","मेरो"]),
    Maithili: new Set(["अछि","नहि","करब","देब","लेब","जाइब","आइब","अहाँ","हमर","तोहर"]),
    Konkani:  new Set(["आसा","कर","घे","हांव","तूं","आमकां","तुमकां"]),
    Dogri:    new Set(["नेईं","तुई","असी","तुसी"]),
    Bodo:     new Set(["मोन","गोनांग","सोनाय","नोंथांग","बयनिफ्राय"]),
};
const _BEN_MARKERS = new Set(["অসমীয়া","হয়","নহয়","কৰ","আছে","নাই","হ'ব","ক'ত"]);
function disambiguateDevanagari(text) {
    const words = new Set(text.split(/[\s,।!?.;\-\n]+/).filter(Boolean));
    for (const [lang, markers] of Object.entries(_DEV_MARKERS)) {
        for (const m of markers) { if (words.has(m)) return lang; }
    }
    return "Hindi";
}
function disambiguateBengali(text) {
    if (/[\u09F0\u09F1]/.test(text)) return "Assamese";
    const words = new Set(text.split(/[\s,।!?.;\-\n]+/).filter(Boolean));
    for (const m of _BEN_MARKERS) { if (words.has(m)) return "Assamese"; }
    return "Bengali";
}
function detectCodeMixing(text) {
    const segments = text
        .split(/[।\.!\?\n]+/)
        .map(s => s.trim())
        .filter(s => s.length >= 3);
    if (segments.length === 0) return { isCodeMixed: false, segments: [] };
    const segmentResults = [];
    const langCounts = {};
    for (const seg of segments) {
        const analysis = analyzeWordsDeep(seg);
        const l1 = detectUnicode(seg);
        let lang = "Unknown";
        let conf = 0;
        let method = "none";
        if (l1 && l1.confidence > 70) {
            lang = l1.language;
            conf = l1.confidence;
            method = "unicode";
            if (lang === "Hindi") lang = disambiguateDevanagari(seg);
            if (lang === "Bengali") lang = disambiguateBengali(seg);
        } else if (analysis.dominantLang) {
            lang = analysis.language;
            conf = analysis.confidence;
            method = "word-analysis";
        }
        segmentResults.push({ text: seg.slice(0, 80), language: lang, confidence: conf, method });
        if (lang !== "Unknown") {
            langCounts[lang] = (langCounts[lang] || 0) + seg.length;
        }
    }
    const totalChars = Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
    const languages = Object.entries(langCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([lang, chars]) => ({
            language: lang,
            percentage: Math.round((chars / totalChars) * 100),
        }));
    const isCodeMixed = languages.length > 1 && languages[1]?.percentage >= 10;
    const mixPattern = languages.map(l => l.language).join("-");
    return {
        isCodeMixed,
        languages,
        mixPattern: isCodeMixed ? mixPattern : languages[0]?.language || "Unknown",
        dominantLanguage: languages[0]?.language || "Unknown",
        segments: segmentResults,
    };
}
// askModels returns the votes of the AI models. Without it, only the local detectors vote.
async function detectLanguage(text, askModels = async () => []) {
    console.log(`\n🔍 Language detection — all layers firing...`);
    const votes = [];
    const codeMix = detectCodeMixing(text);
    if (codeMix.isCodeMixed) {
        console.log(`  🔀 Code-mixing detected: ${codeMix.mixPattern} (${codeMix.languages.map(l => `${l.language}:${l.percentage}%`).join(", ")})`);
    }
    const l1 = detectUnicode(text);
    if (l1) { console.log(`  L1 Unicode        ✅ ${l1.language} (100%)`); votes.push(l1); }
    else       console.log(`  L1 Unicode        — no native script detected`);
    const l5 = analyzeWordsDeep(text);
    if (l5.dominantLang) {
        console.log(`  L5 WordAnalysis   ✅ ${l5.dominantLang} (${l5.confidence}%) — ${l5.coveredWords}/${l5.totalWords} words matched`);
        votes.push({ language: l5.language, confidence: l5.confidence, method: l5.method, weight: 2 });
    } else {
        console.log(`  L5 WordAnalysis   — insufficient matches`);
    }
    const l3 = detectNgram(text);
    if (l3) { l3.weight = 1; console.log(`  L3 N-gram         ✅ ${l3.language} (${l3.confidence}%)`); votes.push(l3); }
    const l4 = detectFranc(text);
    if (l4) { l4.weight = 1; console.log(`  L4 Franc          ✅ ${l4.language} (${l4.method})`); votes.push(l4); }
    const aiResults = await askModels(text);
    for (const r of aiResults) { if (r) votes.push(r); }
    if (!votes.length) return {
        language: "English", confidence: 0, method: "no-votes",
        scoreMap: {}, activeCount: 0, allVotes: [], wordAnalysis: l5,
        codeMixed: false, mixedLanguages: [], mixPattern: "Unknown",
    };
    const scoreMap = {}, countMap = {};
    for (const v of votes) {
        if (!v.language) continue;
        scoreMap[v.language] = (scoreMap[v.language] || 0) + (v.confidence / 100) * v.weight;
        countMap[v.language] = (countMap[v.language] || 0) + 1;
    }
    if (l1 && l5.dominantLang && l1.language === l5.dominantLang) {
        scoreMap[l1.language] = (scoreMap[l1.language] || 0) + 2;
        console.log(`  ⚡ L1+L5 consensus bonus → +2 for ${l1.language}`);
    }
    for (const r of aiResults) {
        if (r?.isCodeMixed) {
            codeMix.isCodeMixed = true;
            if (r.secondaryLanguage) {
                const found = codeMix.languages.find(l => l.language === r.secondaryLanguage);
                if (!found) codeMix.languages.push({ language: r.secondaryLanguage, percentage: 15 });
            }
        }
    }
    const sorted   = Object.entries(scoreMap).sort((a, b) => b[1] - a[1]);
    const winner   = sorted[0][0];
    const winScore = sorted[0][1];
    const totalScore = sorted.reduce((s, [, v]) => s + v, 0) || 1;
    const winVotes = countMap[winner];
    const totalVotes = votes.length;
    const voteRatio = winVotes / totalVotes;
    const scoreRatio = winScore / totalScore;
    const margin = sorted.length > 1 ? (winScore - sorted[1][1]) / winScore : 1;
    let finalConf = Math.round(40 + voteRatio * 28 + scoreRatio * 20 + margin * 12);
    if (voteRatio >= 0.60) finalConf += 3;
    if (voteRatio >= 0.75) finalConf += 3;
    if (voteRatio >= 0.85) finalConf += 2;
    if (l1 && l1.language === winner) finalConf += 2;
    const disambiguatedLangs = new Set([...Object.keys(DEVANAGARI_DISAMBIG), ...Object.keys(BENGALI_DISAMBIG)]);
    if (l1 && disambiguatedLangs.has(l1.language) && l1.language === winner) finalConf += 3;
    if (l1 && l5.language && l5.language === l1.language && l1.language === winner) finalConf += 2;
    finalConf = Math.min(99, finalConf);
    if (codeMix.isCodeMixed && sorted.length > 1) {
        finalConf = Math.max(finalConf - 2, Math.round(finalConf * 0.98));
        const aiVotes = votes.filter(v => v.method && /^L(6|11|12|13)/.test(v.method));
        const aiWinVotes = aiVotes.filter(v => v.language === winner).length;
        if (aiVotes.length >= 4 && aiWinVotes / aiVotes.length >= 0.75) {
            finalConf = Math.max(finalConf, 95);
        }
    }
    console.log(`\n  🏆 WINNER: ${winner} — ${countMap[winner]}/${votes.length} votes, confidence ${finalConf}%`);
    if (codeMix.isCodeMixed) {
        console.log(`  🔀 Mixed: ${codeMix.mixPattern}`);
    }
    return {
        language      : winner,
        confidence    : finalConf,
        method        : `${votes.length}-layer-fusion`,
        activeCount   : votes.length,
        codeMixed     : codeMix.isCodeMixed,
        mixedLanguages: codeMix.languages,
        mixPattern    : codeMix.mixPattern,
        codeSegments  : codeMix.isCodeMixed ? codeMix.segments : [],
        scoreMap      : Object.fromEntries(sorted.slice(0, 12)),
        voteCounts    : countMap,
        allVotes      : votes,
        wordAnalysis  : l5,
    };
}

module.exports = { UNICODE_RANGES, WORD_DICT, analyzeWordsDeep, detectUnicode, detectNgram, detectFranc, detectCodeMixing, detectLanguage };
