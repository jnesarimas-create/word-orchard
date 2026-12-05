// The wordbook: 2467 common English words the orchard accepts (3+ letters).
// One space-separated string, split once at load; lookup is a Set.
// Rev 3: proper nouns (months, countries, planets, names) and the
// UI-ambiguous word EMPTY were struck, so no ledger or ribbon can show them.
const WORDS_TEXT = [
  'able about above abuse ace acid act actor acute adapt add added',
  'adept admit adopt adore adult affair affect afford afraid after again age',
  'aged agent ago agree ahead aid aim air alarm album ale alert',
  'alike alive all allow alone aloud alpha also alter always amaze amber',
  'amend among amount amuse anchor ancient and anger angle angry animal ankle',
  'announce annual answer ant anxiety apart ape apology appeal appear apple apply',
  'apron apt arc arch are area arena argue arise arm armor',
  'army around arrange arrest arrive arrow art ash aside ask asleep aspect',
  'assess asset assign assist assume assure ate athlete atlas attach attack attempt',
  'attend attract auction audio audit aunt author autumn avenue average avoid',
  'awake award aware away awe awful awkward axe axis baby back bacon',
  'bad badge badly bag bagel bait bake baker balance ball ban band',
  'bank bar barber bare bark barn base basic basis basket bat bath',
  'battle bay beach bead beam bean bear beard beast beat beauty bed',
  'bee beef been beer before beg begin behave behind being belief bell',
  'belong below belt bench bend benefit bent best bet beta better beyond',
  'bias bid big bike bill bin bind bird birth bit bite',
  'bitter black blade blame blank blast blaze bleed blend bless blind block',
  'blood bloom blow blue blur boar board boast boat body boil bold',
  'bolt bomb bond bone bonus book boom boost boot border bore born',
  'boss both bother bottle bottom bought bound bow bowl box boy brain',
  'branch brand brave bread break breath breeze brick bridge brief bright bring',
  'broad broke bronze brook broom brother brown brush bubble bucket bud budget',
  'bug build bulb bulk bull bump bun bunch burden burn burst bury',
  'bus bush business busy but butter button buy buyer buzz cab cabin',
  'cable cake calf call calm came camel camera camp can canal cancel',
  'cancer candle candy cane cap cape capital captain car card care career',
  'careful carpet carry cart case cash cast cat catch cattle cause cave',
  'cease ceiling celebrate cell cent center century certain chain chair chalk challenge',
  'chance change chaos chap chapter char charge chart chase chat cheap check',
  'cheese chef chest chew chicken chief child chill chin chip choice choose',
  'chop church circle citizen city civil clad claim clam clan clap class',
  'claw clay clean clear clerk clever click cliff climb clip clock close',
  'cloth cloud club clue coach coal coast coat cod code coffee cog',
  'coil coin cold collar collect college color colt column comb come comedy',
  'comfort comic command comment common company compare compete complete complex compose compound',
  'con concern concert conclude concrete condition conduct cone conference confidence confirm conflict',
  'confuse congress connect consider consist constant contact contain content contest context control',
  'cook cool cope copy cord core cork corn corner correct cost cotton',
  'couch could count country county couple course court cousin cover cow coy',
  'cozy crab crack craft crash crazy cream create credit creek crew crime',
  'crisis crisp critic crop cross crow crowd crown crucial cruel cruise crush',
  'cry cub cube cue culture cup cure curious curl current curtain curve',
  'custom cut cute cycle dab dad daily dairy dam damage damp dance',
  'danger dare dark dart dash data date daughter dawn day dead deal',
  'dear death debate debt decade decide decision deck declare decline deed deep',
  'deer defeat defect defend define degree delay deliver dell demand demo den',
  'dense deny depart depend deposit depth deputy derive describe desert design desk',
  'despite detail detect develop device devote dew diagram dial diamond diary dice',
  'did die died diet differ dig digital dill dim dime dine ding',
  'dinner dip direct dirt dirty disagree disappear disaster discount discover discuss disease',
  'dish dismiss display distance distinct district ditch dive divide divorce dock doctor',
  'does dog doll domain dome donate done door dose dot double',
  'doubt dough dove down dozen draft drag drain drama draw dream dress',
  'drew drift drink drip drive drop drum drunk dry dub duck dude',
  'due duet dug dull dump dune dusk dust duty each eagle ear',
  'earl early earn earth ease east easy eat echo edge edit educate',
  'eel effort egg ego eight either elbow elder elect elegant element elephant',
  'elf elk elm else email embark emerge emit emotion employ end',
  'endless enemy energy engage engine enjoy enormous enough ensure enter entire',
  'entry equal equip era error escape essay essential estate estimate ethics',
  'even evening event ever every evidence evil exact exam examine example exceed',
  'except exchange excite excuse executive exercise exhaust exhibit exist exit expect expense',
  'expert explain explode export expose express extend extra extreme eye face fact',
  'factor fade fail fair faith fall false fame family famous fan fancy',
  'far fare farm fashion fast fat fate father fault favor fear feast',
  'feat feather feature federal fee feed feel feet fell fellow felt',
  'fence fern fever few fiber fiction field fierce fifth fifty fig fight',
  'figure file fill film fin final finance find fine finger finish fir',
  'fire firm first fiscal fish fist fit fitness fix fizz flag flame',
  'flap flash flat flavor flaw flea fled flee fleet flesh flex flight',
  'flip float flood floor flour flow flower flu fluent fluid fly foam',
  'focus fog foil fold folk follow fond font food fool foot for',
  'force ford fore forecast forest forget fork form formal format former fort',
  'forth fortune forum forward foul found four fowl fox frame free freeze',
  'fresh friend frog from front frost fruit fuel full fun fund funk',
  'funny fur furniture further fury future gag gain gal gala galaxy gallery',
  'game gap garage garden gas gate gather gave gaze gear geek gem',
  'gender gene general genius gent gentle genuine gesture get ghost giant gift',
  'gig gin girl give glad glam glance glass glide global glory glove',
  'glow glue goal goat god gold golf gone gong good gore gorge',
  'gossip got govern gown grab grace grade grain gram grand grant grape',
  'graph grasp grass grateful grave gray great green greet grid grief grill',
  'grim grin grip grit grocery ground group grow growth grub guarantee guard',
  'guess guest guide guilt guitar gulf gull gulp gum gums gun guns',
  'guru gush gust gut guts guy guys gym habit hair half hall',
  'halt hand handle hang happen happy hard harm hart harvest hash hat',
  'hate haul have hawk hay hazard haze head heal health heap hear',
  'heart heat heavy height held hell hello helm help hen her herb',
  'herd here hero hey hid hidden hide high hike hill him hint',
  'hip hire his hiss history hit hobby hog hold hole holiday holy',
  'home hone honest honk honor hood hook hop hope horn horse hose',
  'host hot hotel hour house how hub hue hug huge hull hum',
  'human humor hung hunt hurl hurry hurt husband hush hut ice icon',
  'idea ideal identify idle ill image imagine impact imply import impose improve',
  'inch income indeed index indoor industry infant info inherit initial inject',
  'injury ink inn inner input inquiry insect inside insist inspect inspire install',
  'instant instead instrument insult intact intake integer intend intense interact interest internal',
  'international internet interpret interrupt interval interview into introduce invent invest invite involve',
  'ion iron island issue item jacket jam jar jaw jazz',
  'jean jeans jerk jest jet jewel job join joint joke journal journey',
  'joy judge jug juice jump jungle junior junk just jut',
  'keen keep keg ken kept key kick kid kids kill kin kind',
  'king kiss kit kitchen kite knee knew knife knit knock knot know',
  'lab label labor lack lad ladder lady lag laid lake lamb lamp',
  'land lane language lap large largely laser lash last late laugh launch',
  'lava law lawn lawsuit lay layer lazy lead leaf leak lean leap',
  'learn least leather leave lecture left leg legal legend leisure lemon lend',
  'length lens lent less lesson let level liar liberty library license lid',
  'lie life lift light like likely limb limit line link lion lip',
  'liquid list listen lit little live load loaf loan local locate lock',
  'loft log logic lone lonely long look loom loop loose lord lose',
  'loss lost lot lots loud love low lower luck luggage lump lunch',
  'lung lure lurk lush luxury lyric machine mad magic maid mail main',
  'major make male mall malt man manage manner many map mare',
  'margin marine mark market marriage married marry mart mask mass mast',
  'master mat match mate math matter mayor maze meal mean measure',
  'meat media medical meet melody melt member memo memory men mend mental',
  'mention menu meow mere merit mess met metal meter method mew mice',
  'mid middle might mild mile milk mill mind mine minor mint',
  'minute mirror miss mission mist mistake mix mob mock mode model modern',
  'modest mold mole molt mom moment money monitor monk monkey month mood',
  'moon moor mop moral more morn morning most moth mother motion motor',
  'mount mouse mouth move movie much mud muff mug mule mull multiple',
  'mum mummy muscle muse museum mush music must mute mutt mutual myth',
  'nab nail name nap nape narrow nation native natural nature navy near',
  'neat neck need needle negative neglect neighbor neither nerve nest net network',
  'neutral never new news next nice nick niece night nil nine noble',
  'nod node noise none noon nor norm north nose not note nothing',
  'notice notion noun novel now nuclear nude null numb number nurse nut',
  'oak oar oat oath obey object oblige oboe obtain obvious occasion occupy',
  'occur ocean odd ode off offer officer often oil old olive',
  'once one only open opera opinion oppose opt option oral orange orb',
  'orbit orchid order ore organ origin other ought ounce our out outer',
  'output outside oven over owe owl own owner pace pack pact pad',
  'page pain paint pair palace pale palm pan panel pang panic papa',
  'paper par parade parent park part party pass past pat path patient',
  'patio pattern pause paw pay pea peace peach peak pear pebble pecan',
  'pedal pen penalty pencil people pepper per perfect perform perhaps period permit',
  'person pet phase phone photo phrase physical piano pick picnic picture pie',
  'piece pig pilot pin pink pint pioneer pipe pit pitch pity place',
  'plain plan plane planet plant plate platform play player plaza plea plead',
  'please pledge plenty plot plug plum plus ply pocket pod poem poet',
  'point pole police policy polite pond pool poor pop popular pork port',
  'pose post pot potato pound pour powder power praise pray precise predict',
  'prefer prepare present press pretty prevent price pride priest prime prince print',
  'prior prison private prize pro probable problem proceed produce product profess profile',
  'profit program progress project promise prompt proof proper property propose prospect protect',
  'proud prove provide pry pub public publish pull pulp pulse pump pun',
  'punch pup pupil purchase pure purpose purse push put puzzle quality quarter',
  'queen question quick quiet quit quite quote rabbit race rack radar radio',
  'rag rail rain raise rally ram ramp ran ranch random range rank',
  'rap rapid rare rat rate rather raw ray reach react read ready',
  'real realm rear reason rebel recall recent recipe recognize record red reduce',
  'refer reflect reform refuse regard region regret regular relate release relief rely',
  'remain remark remedy remember remind remote remove render rent repair repeat replace',
  'reply report represent require rescue research reserve resist resolve resort resource respect',
  'respond rest result retain retire return reveal revenue review reward rib rice',
  'rich rid ride rig right rim ring rip rise risk river road',
  'roar roast rob rock rod role roll roof room root rope rose',
  'rot rough round route row royal rub rude rug rule rum run',
  'rural rush rust rut sad safe sag sail salad sale salt same',
  'sand sap sat save saw say scale scan scare scene scheme school',
  'science score scout scrap screen screw sea seal search season seat second',
  'secret section sector secure see seed seek seem select sell send sense',
  'sentence separate series serious serve session set settle seven several severe sew',
  'shade shake shall shame shape share sharp she sheep sheet shelf shell',
  'shift shine ship shirt shock shoe shoot shop shore short shot should',
  'shoulder shout show shower shut shy sick side sigh sight sign signal',
  'silence silk silly silver similar simple sin since sing single sink sip',
  'sir sister sit site six size skate sketch ski skill skin skirt',
  'sky slave sleep slice slide slight slim slip slope slow sly small',
  'smart smell smile smoke smooth snack snake snap snow soap sob soccer',
  'social sock sod soft soil solar sold solid solve some son song',
  'soon sorry sort soul sound soup source south sow soy spa space',
  'spare speak special speed spell spend sphere spin spirit split spoke sport',
  'spot spray spread spring spy square stable staff stage stair stand star',
  'start state station stay steady steak steal steam steel steep steer stem',
  'step stick still sting stir stock stomach stone stood stop store storm',
  'story stove straight strange strap straw stream street stress stretch strict strike',
  'string strong struggle student studio study stuff style subject submit success such',
  'sudden suffer sugar suit sum summer sun super supply support suppose sure',
  'surface surprise surround survey survive suspect sustain swallow swear sweat sweep sweet',
  'swim swing switch symbol symptom system tab table tackle tag tail take',
  'tale talk tall tan tank tap tape tar target task taste tax',
  'tea teach team tear tech tell ten tend tennis tent term test',
  'text than thank that the their them then there these they thick',
  'thin thing think third this those though thought thousand threat three throat',
  'through throw thumb thus ticket tide tie tight time tin tiny tip',
  'tire title toast today toe together toilet token told tomato ton tone',
  'tongue tonight too tool tooth top topic total touch tough tour tow',
  'toward tower town toy trace track trade train transfer travel tray treat',
  'tree trend trial tribe trick trip troop truck true truly trunk trust',
  'truth try tub tube tug tune tunnel turn twelve twenty twice twin',
  'two type typical ugly ultimate unable uncertain uncle under union unit unite',
  'until update upon upper upset urban urge use used useful user usual',
  'utility vacation valley value van various vary vast vat vegetable vehicle vendor',
  'venture verb verse version very vessel vet veteran via victim victory video',
  'view village virus visit visual vital voice volume vote vow voyage wage',
  'wait wake walk wall want war warm warn was wash waste watch',
  'water wave wax way weak wealth weapon wear weather web wed wedding',
  'week weird welcome well west wet what wheel when where which while',
  'white who whole whose why wide wife wild will win wind window',
  'wine wing winner winter wipe wire wisdom wise wish wit with within',
  'without witness wok wolf woman wonder wood wool word work world worry',
  'worth would wound wrap write writer wrong yak yam yap yard yaw',
  'year yellow yes yet yield you young your youth zip zone zoo',
  'zoom',
].join(' ');

export const WORDS = new Set(WORDS_TEXT.split(' '));
export const MIN_WORD = 3;

/**
 * Words the staging/autopilot never harvests: they read as UI labels
 * (EMPTY, CLEAR, SUBMIT, PLAY…) on a screenshot or in a ledger. This is a
 * staging-only list — isWord still accepts every one of them, so real
 * players can play them; only the capture bot and the staged shots avoid
 * them. EMPTY is also struck from WORDS above, so it cannot recur anywhere.
 */
export const STAGE_BLOCKLIST = new Set(
  'EMPTY CLEAR SUBMIT PAUSE START RESET SCORE ROUND WORD PLAY QUIT EXIT MENU OVER END NEW TRY HINT UNDO CANCEL DELETE BACK HOME NEXT PREV DONE OK YES NO'.split(' '),
);

/** True when the word is in the wordbook and long enough to harvest. */
export function isWord(word) {
  return word.length >= MIN_WORD && WORDS.has(word.toLowerCase());
}

/**
 * Best word buildable from the given letters (each letter used at most once),
 * scored by the caller-supplied value of each letter position. Returns the word
 * and its score, or null when nothing in the wordbook fits.
 */
export function bestWord(letters, valueAt) {
  return findBest(letters, valueAt, null);
}

/**
 * Best word that has not been harvested yet this season: the autopilot and
 * the hint both use this, so a season's ledger never repeats a word.
 */
export function bestWordExcept(letters, valueAt, used) {
  return findBest(letters, valueAt, used);
}

function findBest(letters, valueAt, used) {
  // Orchard letters arrive uppercase; the wordbook is lowercase.
  const have = new Map();
  for (const letter of letters) {
    const low = letter.toLowerCase();
    if (low !== '') have.set(low, (have.get(low) ?? 0) + 1);
  }
  let best = null;
  for (const word of WORDS) {
    if (word.length > letters.length) continue;
    if (used !== null && used.has(word.toUpperCase())) continue;
    const need = new Map();
    let ok = true;
    for (const letter of word) {
      const n = (need.get(letter) ?? 0) + 1;
      if (n > (have.get(letter) ?? 0)) { ok = false; break; }
      need.set(letter, n);
    }
    if (!ok) continue;
    // Rev 3: score the word with the BEST fruit for each letter (highest
    // valueAt), not the first matching one — otherwise an overripe fruit
    // hiding behind an unripe duplicate never lifts the word's score, and
    // the capture bot cannot see which words actually harvest the ripest
    // fruit. The picker maps letters to fruits the same way, so search and
    // pick now agree.
    let score = 0;
    const taken = new Map();
    for (const letter of word) {
      let at = -1;
      let atValue = -1;
      for (let i = 0; i < letters.length; i += 1) {
        if (letters[i].toLowerCase() !== letter || (taken.get(i) ?? 0) !== 0) continue;
        const value = valueAt(i);
        if (value > atValue) { atValue = value; at = i; }
      }
      taken.set(at, 1);
      score += valueAt(at);
    }
    if (best === null || score > best.score || (score === best.score && word.length > best.word.length)) {
      best = { word, score };
    }
  }
  return best;
}
