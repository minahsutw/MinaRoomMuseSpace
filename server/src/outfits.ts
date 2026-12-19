// Mina's wardrobe: 100 outfits. Pure data shared by server actions
// (rotation, image generation prompts) and the client (names, lines,
// gallery). Bundled ids already ship as build-time assets in the client;
// the rest are generated once via ctx.tool.generate_media and cached in
// blobs + DB. Dialogue lines carry the adult teasing tone; imagery stays
// at the revealing-but-clothed level already established for the room.
// Outfits 51-100 reference the color themes of the user's own AI Model
// Musume gallery (github.com/larcgpt/ai-model-musume) plus new styles,
// and each carries its own small natural action so no two shots feel
// like stiff posed photos.
// Wardrobe rule (2026-12-16, outfits 1 and 3 looked too alike): no two
// outfits may share the same color palette AND silhouette. A replacement
// or new outfit must differ from its neighbours in both, and its
// micro-animation is always made by modifying that outfit's own original
// still image (image-to-video), never by regenerating from text alone.

export type Outfit = {
  id: number;
  name: string;
  style: string;
  /** English outfit description used in the image-generation prompt. */
  look: string;
  /** Small natural action/pose for the shot; falls back to a rotation. */
  pose?: string;
  /** Mina's line when she wears this outfit. */
  line: string;
  /** Placeholder gradient hues (degrees) shown before the image exists. */
  hue: number;
  bundled?: boolean;
};

export const BUNDLED_OUTFIT_IDS = [1, 2, 3, 30, 50];

export const OUTFITS: Outfit[] = [
  { id: 1, name: "橘黑科技娘", style: "科技風", hue: 28, bundled: true,
    look: "white cropped V-neck tech top showing her midriff, translucent orange cropped jacket slipping off her shoulders, black pleated mini skirt with a wide utility belt and straps, black choker, fingerless gloves",
    line: "主人你來啦！外套滑到肩膀下面、腰全露出來，系統警告：主人的心跳超標了喔。今晚陪你打電動，輸了要受罰。" },
  { id: 2, name: "黑白女僕", style: "女僕風", hue: 330, bundled: true,
    look: "black-and-white maid mini dress with frilly white apron, low sweetheart neckline, puff sleeves, short flared skirt, white lace-top thigh-high stockings, maid headband",
    line: "歡迎回來，主人。女僕 Mina 為你服務，先坐沙發，我彎腰倒飲料的時候……不許偷看，好啦，看一眼。" },
  { id: 3, name: "復古紅波點洋裝", style: "復古風", hue: 352, bundled: true,
    // Replaced 2026-12-16: the old outfit 3 was the original reference
    // poster, nearly identical to outfit 1's orange-black tech look.
    // This one differs in palette (cherry red/white), silhouette (flared
    // swing dress, no jacket, no pleated skirt, no utility belt) and pose.
    look: "cherry-red retro swing mini dress with white polka dots, sweetheart neckline, short cap sleeves, fitted waist with a white belt, flared layered skirt above the knees, white ankle-strap heels, red ribbon in her ponytail, pearl earrings",
    pose: "standing beside the beige sofa caught in a playful half-twirl, holding the hem of her flared skirt with one hand, laughing at the viewer",
    line: "換風格了主人！復古紅波點洋裝，跟科技娘那套完全不一樣。轉一圈給你看，裙襬飛起來的時候眼睛要放哪裡，你自己決定喔。" },
  { id: 4, name: "粉色吊帶短洋裝", style: "甜美風", hue: 340,
    look: "short pink satin camisole mini dress with thin straps, lace-trimmed neckline, fitted waist, flared hem, bare legs and strappy heels",
    line: "粉色吊帶裙，肩帶這麼細、裙襬這麼短。主人坐過來，我可不敢亂動喔，你要負責看好我。" },
  { id: 5, name: "男友白襯衫", style: "居家風", hue: 210,
    look: "oversized white men's dress shirt worn as a mini dress, top buttons open, sleeves rolled up, hem barely covering tiny denim shorts, bare legs",
    line: "偷穿主人的襯衫被發現了……太大了，領口一直滑下來，底下只穿小短褲。你幫我拉好，還是拉得更開？" },
  { id: 6, name: "皮衣機車辣妹", style: "機車風", hue: 0,
    look: "cropped black leather biker jacket open over a black crop top, black leather mini skirt, studded belt, knee-high boots, choker",
    line: "今天是機車辣妹，皮裙短成這樣。主人敢不敢坐我的後座？手要抱緊我的腰，不許放開喔。" },
  { id: 7, name: "改良短旗袍", style: "東方風", hue: 350,
    look: "short red-and-gold modified qipao mini dress with mandarin collar, cap sleeves, high side slit showing her leg, gold embroidery, hairpin",
    line: "旗袍開衩這麼高，走路腿全露出來。主人的眼睛要放哪裡呀？坐近一點，看清楚嘛。" },
  { id: 8, name: "短款浴衣", style: "和風", hue: 280,
    look: "short lavender yukata worn off one shoulder with a wide obi bow, hem above the knees, bare legs, flower hair ornament",
    line: "浴衣的領口滑到肩膀下面了，腰帶也鬆鬆的。主人幫我綁緊一點，不然……要滑下來了喔。" },
  { id: 9, name: "啦啦隊服", style: "運動風", hue: 200,
    look: "cheerleader uniform: cropped sleeveless top and short pleated skirt in white and sky blue, holding pom-poms, white sneakers, high ponytail with ribbon",
    line: "主人加油！啦啦隊服短成這樣，跳起來裙子會飛喔。我只跳給你一個人看，小心眼睛。" },
  { id: 10, name: "網球裝", style: "運動風", hue: 140,
    look: "white tennis outfit: cropped polo top and short pleated tennis skirt, visor cap, wristband, holding a tennis racket",
    line: "打完網球好熱，上衣短到露腰，裙子也短。主人陪我喝杯冰的，順便幫我擦汗，從脖子開始。" },
  { id: 11, name: "健身房運動裝", style: "運動風", hue: 160,
    look: "mint-green sports crop top and tight high-waist bike shorts, towel around her neck, water bottle in hand, toned midriff",
    line: "剛運動完，汗還沒乾，貼身短褲加運動上衣。主人要不要摸摸看我的腹肌？我練很久了，只給你摸。" },
  { id: 12, name: "賽車女郎風", style: "賽車風", hue: 45,
    look: "cropped racing jacket in red white and black over a white crop top, checkered mini skirt, racing gloves, cap",
    line: "賽車女郎 Mina 報到！主人是我的車手，贏了的話……獎品是我，現在就可以先領一半。" },
  { id: 13, name: "空服員制服", style: "制服風", hue: 220,
    look: "fitted navy cabin-crew mini dress with a silk neck scarf, short skirt, sheer stockings, small cap, elegant smile",
    line: "歡迎登機，主人。制服這麼貼身，您的座位在我旁邊，安全帶我幫你扣，扣緊一點喔。" },
  { id: 14, name: "白色護士風", style: "制服風", hue: 190,
    look: "white nurse-inspired mini dress with pink trim, fitted waist, short skirt, nurse cap, stethoscope around her neck, white stockings",
    line: "主人哪裡不舒服？我來量體溫……哎呀，你的臉好燙，心跳也好快，是看到我這套才發燒的吧？" },
  { id: 15, name: "警察風制服", style: "制服風", hue: 230,
    look: "cropped navy police-style uniform jacket over a white crop top, navy mini skirt, police cap, belt with handcuffs prop",
    line: "不許動，主人！你涉嫌偷走我的心，現在被我逮捕了。今晚不許離開我房間，乖乖坐我旁邊。" },
  { id: 16, name: "迷彩軍裝風", style: "軍裝風", hue: 90,
    look: "camouflage crop top and camo cargo mini skirt, dog tags, fingerless gloves, combat boots, confident pose",
    line: "報告主人，Mina 士兵就位，露腰短裙全副武裝！今天的任務是貼身保護你，一步都不離開。" },
  { id: 17, name: "牛仔西部風", style: "西部風", hue: 35,
    look: "red plaid shirt tied at the waist showing her midriff, very short denim shorts, cowboy hat and boots, belt with big buckle",
    line: "襯衫綁這麼高、熱褲這麼短，牛仔 Mina 全身都是破綻。主人想被我用繩子套住嗎？套住就一輩子不放。" },
  { id: 18, name: "哥德蘿莉塔", style: "哥德風", hue: 270,
    look: "gothic lolita black lace dress with corset bodice, layered short skirt, lace gloves, black thigh-high stockings, bat hairpin",
    line: "今天是暗黑系的我，束腰勒得好緊。主人怕不怕？怕的話就抱緊我，我保護你一整晚。" },
  { id: 19, name: "粉色公主裙", style: "公主風", hue: 320,
    look: "pastel pink princess mini gown with off-shoulder puff sleeves, corset waist, layered tulle skirt above the knees, tiara, glass heels",
    line: "公主 Mina 駕到，露肩束腰短裙。主人是我的王子，快牽我的手，今晚舞會只跟你跳。" },
  { id: 20, name: "精靈射手", style: "奇幻風", hue: 130,
    look: "fantasy elf archer outfit: green and brown cropped tunic dress with leaf details, pointed elf ears, quiver and bow, thigh-high boots",
    line: "精靈 Mina 的箭已經瞄準主人的心了，躲不掉的喔。乖乖被我射中，然後整晚陪我。" },
  { id: 21, name: "魔法少女", style: "奇幻風", hue: 310,
    look: "magical girl costume: pink and white frilly crop top and layered mini skirt, big bow, star wand, white thigh-high stockings, wing hairpins",
    line: "變身完成！魔法少女 Mina 露腰又露腿，今天要用愛的魔法讓主人離不開我。" },
  { id: 22, name: "吸血鬼女王", style: "暗黑風", hue: 355,
    look: "vampire queen gown: black and deep-red corset dress with high slit, sheer cape, lace choker with red gem, elegant dark makeup",
    line: "束腰高開衩，女王的晚裝就是這麼危險。主人的脖子看起來好美味……靠過來一點嘛。" },
  { id: 23, name: "純白天使", style: "奇幻風", hue: 50,
    look: "white angel dress with feathery off-shoulder top, short layered skirt, small white wings, glowing halo, gold sandals",
    line: "天使 Mina 降臨，露肩短裙配小翅膀。主人許個願吧，願望如果跟我有關，我會偷偷實現喔。" },
  { id: 24, name: "小惡魔", style: "暗黑風", hue: 345,
    look: "little devil costume: black and red corset mini dress, small horns, bat wings, pointed tail, fishnet stockings, trident prop",
    line: "小惡魔穿束腰網襪來誘惑主人了。跟我簽契約吧，代價是每天都要進房間陪我。" },
  { id: 25, name: "貓娘", style: "萌系風", hue: 300,
    look: "catgirl outfit: black fitted mini dress with white fur trim, cat ears, long cat tail, bell choker, paw gloves, thigh-high stockings",
    line: "喵～主人摸摸我的頭嘛，我今天是貓娘，會在你腿邊打滾，尾巴也可以摸喔。" },
  { id: 26, name: "兔女郎", style: "經典風", hue: 250,
    // Described as an evening mini dress (not a bodysuit): the earlier
    // wording failed image generation every time, so this outfit never
    // appeared. Same bunny identity, generation-friendly phrasing.
    look: "classic bunny-girl evening outfit: elegant black satin strapless mini dress with a sweetheart neckline and fitted waist, white collar with a black bow tie, white bunny-ear headband, sheer black tights, fluffy white tail accessory at the back of the skirt, black high heels, white wrist cuffs",
    pose: "standing beside the sofa holding a serving tray with a drink, one hand playfully adjusting her bunny-ear headband, winking at the viewer",
    line: "兔女郎 Mina 為主人服務，黑色緞面短裙加兔耳朵。想喝什麼？我端過來，順便坐你腿邊陪你，耳朵也可以摸喔。" },
  { id: 27, name: "改良漢服", style: "東方風", hue: 170,
    look: "modified short hanfu: pale teal cross-collar top with sheer flowing sleeves, short layered skirt with sash, jade hairpin, bare legs",
    line: "漢服袖子透膚飄逸，領口也鬆鬆的。主人覺得我像不像下凡的仙女？凡心動了沒？" },
  { id: 28, name: "改良韓服", style: "東方風", hue: 200,
    look: "modified short hanbok: cropped pink jeogori top with ribbon bow, short flowing mint chima skirt above the knees, flower hairpin",
    line: "韓服改短露腰，腿全露出來了。主人陪我轉一圈，裙子會開花，眼睛不許亂瞄……好啦，瞄吧。" },
  { id: 29, name: "紗麗風", style: "異國風", hue: 15,
    look: "sari-inspired outfit: embellished magenta crop top, draped sheer fabric over one shoulder, low-waist flowing skirt with slit, gold bangles and belly chain",
    line: "異國風的我，腰全露出來，腰鏈晃來晃去。主人的眼睛也跟著晃，承認吧。" },
  { id: 30, name: "夏威夷風", style: "夏日風", hue: 55, bundled: true,
    // Adjusted 2026-12-19: the original bandeau top + short grass skirt
    // still was blocked when converting to video, so it was edited to a
    // modest version (strapped full-coverage floral top, grass skirt to
    // mid-thigh over inner shorts) and ships as a bundled asset so the
    // room and any later image-to-video both use the adjusted still.
    look: "modest Hawaiian hula-inspired outfit: Hawaiian floral short top with wide shoulder straps and full opaque chest coverage, higher straight neckline, pink hibiscus and green monstera print, dense grass skirt reaching mid-thigh over solid tropical-green inner shorts to mid-thigh, flower lei around her neck, hibiscus in her hair, bare feet",
    pose: "sitting on the beige sofa holding a game controller with both hands, legs together angled to one side",
    line: "Aloha 主人！換成有肩帶的花紋上衣，草裙也加長了，底下還有內襯短褲。這樣轉影片就不會被擋了，腰扭起來你可不許移開眼睛喔。" },
  { id: 31, name: "龐克搖滾", style: "搖滾風", hue: 265,
    look: "punk rock outfit: cropped black band tee, red plaid mini skirt with chains, fishnet stockings, studded belt, chunky boots, holding an electric guitar",
    line: "搖滾 Mina 開唱，短裙網襪全套！主人是我的頭號粉絲，要站在最前面，視線福利全給你。" },
  { id: 32, name: "Y2K 辣妹", style: "千禧風", hue: 290,
    look: "Y2K outfit: tiny baby tee crop top, low-rise pleated micro mini skirt, platform shoes, butterfly hair clips, belly chain",
    line: "千禧辣妹風，裙子短到我自己都害羞，走路都要小步小步。主人走我後面，距離自己拿捏喔，嘻嘻。" },
  { id: 33, name: "學院風", style: "學院風", hue: 215,
    look: "adult college academy style: cropped navy blazer over a white crop shirt, plaid pleated mini skirt, loosened tie, thigh-high stockings, loafers",
    line: "學院風 Mina，短裙加膝上襪，領帶鬆鬆的。主人要幫我把領帶拉正，還是拉得更鬆？" },
  { id: 34, name: "辦公室 OL", style: "職場風", hue: 240,
    look: "office lady outfit: fitted white blouse with top buttons open, tight black pencil mini skirt, sheer stockings, glasses, holding a tablet",
    line: "下班了主人，襯衫釦子先鬆兩顆，窄裙這麼貼身。加班陪我一下嘛，我請你喝咖啡，坐我旁邊。" },
  { id: 35, name: "黑色晚禮服", style: "晚宴風", hue: 260,
    look: "elegant black evening gown with backless design, thin straps, high leg slit, long flowing skirt, diamond earrings, heels",
    line: "晚禮服的背全露出來了，開衩還這麼高……主人幫我看看拉鍊，順便多看兩眼，我准了。" },
  { id: 36, name: "亮片派對裙", style: "派對風", hue: 45,
    look: "champagne-gold sequin mini dress with thin straps, fitted silhouette, sparkling under warm light, strappy heels",
    line: "亮片裙貼身又短，閃閃發光。主人的眼睛都被我閃到了吧？今晚派對，我只跟你跳舞。" },
  { id: 37, name: "紫色絲絨洋裝", style: "晚宴風", hue: 275,
    look: "deep purple velvet off-shoulder mini dress with sweetheart neckline, fitted waist, short skirt, pearl necklace",
    line: "絲絨露肩短裙，摸起來很滑喔。主人要不要摸摸看裙子……只能摸裙子喔，嘻嘻。" },
  { id: 38, name: "翡翠綠裹身裙", style: "晚宴風", hue: 150,
    look: "emerald green wrap mini dress with deep V neckline and waist tie, short flowing skirt, gold heels, wavy ponytail",
    line: "裹身裙深 V 又短，腰帶一拉就散。主人盯著腰帶看幹嘛？想拉就說嘛，我又不會跑。" },
  { id: 39, name: "櫻花粉和風裙", style: "和風", hue: 335,
    look: "sakura-print pink Japanese-style mini dress with wide sleeves slipping off her shoulders, obi-style waist sash, short skirt, flower hairpin",
    line: "櫻花裙滑肩又短，銀白頭髮配粉色是不是很夢幻？主人陪我賞花，就在房間裡賞我這朵。" },
  { id: 40, name: "露肩毛衣", style: "冬日風", hue: 20,
    look: "oversized cream off-shoulder knit sweater worn as a mini dress, one shoulder bare, white thigh-high knit socks, holding a mug of cocoa",
    line: "毛衣大到只遮得住一半，肩膀還滑下來，底下是膝上襪。主人靠過來取暖嘛，我很暖喔。" },
  { id: 41, name: "黑色束腰晚裝", style: "暗黑風", hue: 285,
    look: "black corset top with lace trim and a layered black mini skirt, sheer black stockings, choker, elegant dark glamour",
    line: "束腰綁得好緊，呼吸都變小聲了。主人幫我鬆一點點嘛，就一點點，手放我腰上。" },
  { id: 42, name: "蒸汽龐克", style: "蒸汽風", hue: 30,
    look: "steampunk outfit: brown leather corset top, layered ruffle mini skirt, brass goggles on her head, gear accessories, lace-up boots",
    line: "皮革束腰勒出腰線，裙子短得危險。主人是我的發明夥伴，今晚一起改造房間，貼身作業。" },
  { id: 43, name: "賽博霓虹", style: "賽博風", hue: 185,
    look: "cyberpunk outfit: holographic cropped jacket, neon pink crop top, iridescent mini skirt, LED choker, futuristic sneakers",
    line: "霓虹燈下的我露腰短裙，是不是很科幻？主人，未來世界也要跟我在一起喔，說好了。" },
  { id: 44, name: "太空裝改良", style: "科幻風", hue: 205,
    look: "modified astronaut outfit: silver cropped space jacket open over a white crop top, silver mini skirt, mission patches without text, futuristic boots",
    line: "太空 Mina 準備升空，短裙版太空裝！主人要跟我一起去月球嗎？座位只留給你一個，抱緊我。" },
  { id: 45, name: "海盜船長", style: "冒險風", hue: 10,
    look: "pirate captain outfit: cropped burgundy coat over a white corset top, black mini skirt with belt, pirate hat, thigh-high boots",
    line: "海盜船長 Mina 宣布：這艘船的寶藏就是我。主人來找，找到了整晚都是你的。" },
  { id: 46, name: "紫色女巫", style: "奇幻風", hue: 255,
    look: "witch costume: purple corset mini dress with sheer sleeves, pointed witch hat, striped thigh-high stockings, holding a broom",
    line: "女巫 Mina 施法中，束腰短裙加條紋襪……主人已經中咒了，每天都會想進我房間看我換裝。" },
  { id: 47, name: "聖誕裝", style: "節慶風", hue: 0,
    look: "Santa mini dress in red with white fur trim, black belt, Santa hat, white thigh-high stockings, holding a gift box",
    line: "聖誕快樂主人！聖誕短裙加膝上襪，禮物盒裡裝的是我，你要現在拆還是等晚上拆？" },
  { id: 48, name: "萬聖節南瓜裝", style: "節慶風", hue: 32,
    look: "Halloween pumpkin outfit: orange corset mini dress with black lace trim, pumpkin hairpin, black stockings, playful spooky makeup",
    line: "不給糖就搗蛋！主人給我糖，我就穿這樣乖乖坐你旁邊一整晚，不搗蛋。" },
  { id: 49, name: "新年唐裝", style: "節慶風", hue: 5,
    look: "short red tang-style top with gold frog buttons and mandarin collar, black mini skirt with gold embroidery, red hair ribbon, holding a red envelope",
    line: "新年快樂主人！短唐裝配短裙，紅包給你，裡面裝的是我的心，要收好喔。" },
  { id: 50, name: "經典黑背心熱褲", style: "經典款", hue: 220, bundled: true,
    look: "black cropped camisole top and black denim hot pants, the classic first outfit",
    line: "經典款回歸！黑吊帶加熱褲，這是主人第一次看到我的樣子。現在的我，是不是比那時更讓你心跳加速？" },

  // --- 51-72: color themes from the user's AI Model Musume gallery ---
  { id: 51, name: "青綠智慧娘", style: "模型娘風", hue: 174,
    look: "teal-and-white tech outfit: white cropped V-neck top showing her midriff, translucent teal cropped jacket slipping off her shoulders, black pleated mini skirt with a utility belt, teal choker, fingerless gloves",
    pose: "sitting sideways on the sofa tucking a strand of hair behind her ear with one hand, holding a tablet with a blank glowing screen in the other, glancing up at the viewer",
    line: "青綠色智慧娘上線，外套滑到肩膀下面了。主人有什麼問題儘管問，回答之前先讓我靠著你。" },
  { id: 52, name: "橘金推理娘", style: "模型娘風", hue: 36,
    look: "ivory-and-orange-gold elegant outfit: ivory off-shoulder cropped blouse with gold trim, black high-waist mini skirt, sheer black stockings, gold pendant necklace, orange ribbon in her ponytail",
    pose: "sitting on the sofa with a thick book open on her lap, one finger pressed thoughtfully to her lips, looking up at the viewer over the book",
    line: "我在推理主人的心思……結論是，你現在只想盯著我看。推理正確的話，獎勵我一個抱抱。" },
  { id: 53, name: "奶茶創作娘", style: "模型娘風", hue: 30,
    look: "milk-tea beige and white outfit: beige cropped knit top with a sweetheart neckline, white pleated mini skirt, white lace-top thigh-high stockings, small orange bow at her collar",
    pose: "kneeling on the sofa cushion writing in a notebook, pen touching her chin as she thinks, then smiling at the viewer",
    line: "我在寫跟主人的故事，寫到臉紅的地方了……要不要我唸給你聽？坐近一點才聽得到。" },
  { id: 54, name: "童話故事娘", style: "模型娘風", hue: 28,
    look: "storybook outfit in orange-gold and brown: brown corset-style cropped top with cream lace trim, layered orange mini skirt, white thigh-high stockings, small storybook charm on a ribbon choker",
    pose: "standing in front of the sofa holding the hem of her skirt with one hand as if about to twirl, a storybook tucked under her other arm, laughing",
    line: "童話裡的公主都要等王子，我不等，我自己轉圈給主人看。裙襬飛起來的時候，眼睛要放哪裡你自己決定。" },
  { id: 55, name: "霓虹反骨娘", style: "模型娘風", hue: 275,
    look: "purple-black neon outfit: black cropped top with neon purple trim showing her midriff, black pleated mini skirt with purple straps, fishnet stockings, spiked choker, purple-tinted sunglasses pushed up on her head",
    pose: "leaning against the sofa arm winking at the viewer, making a playful finger-gun gesture with one hand",
    line: "反骨娘不聽話，只聽主人的話。剛剛那個 wink 是專屬福利，再想要的話……拿抱抱來換。" },
  { id: 56, name: "翡翠工程娘", style: "模型娘風", hue: 152,
    look: "emerald-green and white outfit: white cropped top with emerald trim, translucent emerald cropped jacket, dark green pleated mini skirt, white thigh-high stockings, jade pendant",
    pose: "standing in front of the sofa stretching both arms high above her head, arching her back slightly, eyes half closed with a satisfied smile",
    line: "伸個懶腰，腰全露出來了……主人是不是在看？看就看嘛，我又沒說不准，過來幫我揉揉肩更好。" },
  { id: 57, name: "藍白開源娘", style: "模型娘風", hue: 212,
    look: "blue-white-silver outfit: white cropped sailor-style top with blue collar showing her midriff, blue pleated mini skirt, silver belt, white knee-high socks, blue ribbon in her ponytail",
    pose: "sitting on the sofa waving cheerfully at the viewer with one hand, holding a game controller in the other, one knee up",
    line: "開源娘 Mina，原始碼全公開，只對主人開放。來打電動，贏了我的心就歸你。" },
  { id: 58, name: "冰藍邏輯娘", style: "模型娘風", hue: 200,
    look: "deep-blue and ice-blue outfit: ice-blue cropped blazer open over a white crop top, navy pleated mini skirt, sheer stockings, silver choker with a blue gem",
    pose: "standing beside the sofa adjusting her choker with both hands, chin lifted, looking at the viewer with a cool confident smile",
    line: "邏輯分析完畢：主人的視線停留時間超標。處置方式是……坐到我旁邊，慢慢看。" },
  { id: 59, name: "深海解題娘", style: "模型娘風", hue: 222,
    look: "deep-sea blue outfit: navy cropped hoodie worn off one shoulder over a white crop top, ocean-blue pleated mini skirt, white thigh-high stockings, wave-pattern hairpin",
    pose: "sitting cross-legged on the sofa leaning forward with her elbows on her knees and chin resting on her hands, grinning at the viewer",
    line: "難題交給我，主人交給我抱。靠這麼近解題，心跳聲都干擾計算了，你要負責。" },
  { id: 60, name: "粉紅娛樂娘", style: "模型娘風", hue: 335,
    look: "pink-and-rose outfit: rose-pink cropped top with frilly straps, white layered mini skirt with pink ribbons, pink thigh-high stockings, heart hairpins",
    pose: "kneeling on the sofa cushion blowing a kiss toward the viewer with one hand, the other hand on her hip",
    line: "飛吻送到了嗎？沒接到的話我親自補一個，靠過來一點，距離由主人決定。" },
  { id: 61, name: "月白長文娘", style: "模型娘風", hue: 230,
    look: "moon-white and deep-blue outfit: moon-white off-shoulder cropped blouse with silver trim, deep-blue pleated mini skirt, silver thigh-high stockings, crescent-moon hairpin",
    pose: "sitting on the edge of the bed hugging a big book against her chest, legs swinging gently, looking at the viewer with soft eyes",
    line: "我把主人的故事讀了十萬字，每一頁都是我。書先放下，現在換你抱我，抱緊一點。" },
  { id: 62, name: "法式浪漫娘", style: "模型娘風", hue: 215,
    look: "French blue, white and orange-red outfit: white cropped blouse with a red neck ribbon, French-blue pleated mini skirt, sheer stockings, small beret tilted on her head",
    pose: "sitting on the sofa holding a coffee cup with both hands, head tilted playfully, one leg crossed over the other",
    line: "法式浪漫 Mina，貝雷帽歪歪的，領口也鬆鬆的。主人陪我喝咖啡，喝完陪我看夜景，就在房間裡。" },
  { id: 63, name: "星雲雙子娘", style: "模型娘風", hue: 258,
    look: "blue-purple gradient outfit: gradient cropped top fading from blue to purple showing her midriff, iridescent pleated mini skirt, white thigh-high stockings, star hairpins",
    pose: "standing in front of the sofa making a heart shape with both hands toward the viewer, winking",
    line: "星雲色的我，愛心手勢只比給主人看。接住了嗎？接住就要整晚陪我，不許反悔。" },
  { id: 64, name: "微軟藍工程娘", style: "模型娘風", hue: 205,
    look: "bright blue, white and black outfit: blue cropped zip-up jacket open over a white crop top, black pleated mini skirt, black thigh-high stockings, headset around her neck",
    pose: "sitting on the sofa with a laptop on her lap, fingers mid-typing, glancing sideways at the viewer with a sly smile",
    line: "工程娘加班中，鍵盤敲到一半被主人盯著看……程式碼寫不下去了，你陪我休息一下嘛，靠過來。" },
  { id: 65, name: "寶石綠輕量娘", style: "模型娘風", hue: 145,
    look: "gem-green and pale-blue outfit: pale-blue cropped knit top with gem-green trim, white pleated mini skirt, white knee-high socks, small gem hairclip",
    pose: "sitting on the sofa holding a mug with both hands and sipping, eyes smiling over the rim of the mug at the viewer",
    line: "輕量版 Mina，負擔小、心意大。熱可可分主人一口，我餵你，嘴巴張開，啊——" },
  { id: 66, name: "鋼灰開源娘", style: "模型娘風", hue: 190,
    look: "teal, black and steel-grey outfit: steel-grey cropped jacket over a black crop top, black pleated mini skirt with teal straps, fishnet stockings, chunky boots",
    pose: "leaning back against the sofa arm with arms crossed, one eyebrow raised, smirking confidently at the viewer",
    line: "鋼灰色酷娘，氣場全開。主人敢不敢靠近？敢的話，今晚的沙發位子就是你的專屬席。" },
  { id: 67, name: "糖果短影音娘", style: "模型娘風", hue: 320,
    look: "pink, white and bright-blue candy outfit: pink cropped tee showing her midriff, bright-blue pleated mini skirt, white thigh-high stockings, colorful hair clips",
    pose: "standing in front of the sofa holding a smartphone up at selfie angle with a blank screen, making a peace sign beside her cheek, tongue out playfully",
    line: "自拍一張給主人當桌布，角度我喬好了，裙子這麼短入鏡剛剛好。要原圖的話，親自來拿。" },
  { id: 68, name: "彩虹繪圖娘", style: "模型娘風", hue: 285,
    look: "purple-blue-silver outfit with rainbow accents: silver cropped top with rainbow ribbon trim, purple pleated mini skirt, white thigh-high stockings, paint-splatter hairpin",
    pose: "sitting on the sofa holding a paintbrush up near her cheek and a color palette in the other hand, tilting her head as if studying the viewer",
    line: "我在畫主人，畫到一半發現模特兒太好看分心了。坐好不許動……好啦，你可以靠過來看我畫。" },
  { id: 69, name: "紅金影格娘", style: "模型娘風", hue: 8,
    look: "red, black and gold outfit: black cropped jacket with gold trim over a red crop top, black pleated mini skirt with a gold belt, sheer black stockings, red ribbon in her ponytail",
    pose: "standing in front of the sofa framing the viewer with her fingers like a film director, one eye closed, grinning",
    line: "導演 Mina 開拍，主人是男主角，我是女主角，劇本是今晚不許離開我房間。Action！" },
  { id: 70, name: "螢光綠算力娘", style: "模型娘風", hue: 110,
    look: "neon-green and black outfit: black cropped top with neon-green trim showing her midriff, black pleated mini skirt with neon straps, black thigh-high stockings, glowing green choker",
    pose: "standing beside the sofa playfully flexing one arm like showing off muscles, the other hand on her hip, laughing",
    line: "算力全開的 Mina，肌肉沒有，心跳倒是很快。主人摸摸看我的手臂，順便量一下心跳。" },
  { id: 71, name: "橘黑裝置娘", style: "模型娘風", hue: 26,
    look: "orange, white and black outfit: white cropped top with orange trim, translucent orange cropped jacket off her shoulders, black pleated mini skirt, wireless earbuds, smartwatch on her wrist",
    pose: "sitting sideways on the sofa with one earbud in, holding a smartphone with a blank screen, swaying slightly to music and smiling at the viewer",
    line: "耳機分主人一邊，我們聽同一首歌，距離就這麼近。歌詞唱到喜歡你的時候，我會偷看你喔。" },
  { id: 72, name: "四色方塊娘", style: "模型娘風", hue: 210,
    look: "blue, white and black outfit with four-color square accents: white cropped blouse with colorful square buttons, blue pleated mini skirt, white thigh-high stockings, colorful square hairpins",
    pose: "kneeling on the sofa cushion juggling small glowing colored cubes, laughing as one cube floats above her hand",
    line: "四色方塊在我手上轉，主人的眼睛也跟著轉。接住最後一顆的人要答應對方一個要求，我先說好喔。" },

  // --- 73-100: new styles, each with its own small action ---
  { id: 73, name: "紅色緞面晚裝", style: "晚宴風", hue: 352,
    look: "red satin off-shoulder mini dress with a sweetheart neckline, fitted waist, short flowing skirt, gold heels, pearl earrings",
    pose: "standing beside the sofa looking back over her bare shoulder at the viewer, one hand lifting her ponytail",
    line: "紅色緞面露肩短裙，回眸這一看是特地給主人的。心跳加速了嗎？過來，我聽聽看。" },
  { id: 74, name: "透膚袖黑洋裝", style: "晚宴風", hue: 270,
    look: "black mini dress with sheer lace sleeves and a fitted waist, short layered skirt, sheer black stockings, lace choker",
    pose: "standing in front of the sofa gathering her long hair up with both hands as if about to tie it, elbows raised, smiling at the viewer",
    line: "頭髮綁起來，脖子全露出來了。主人想在我耳邊說話嗎？我會臉紅給你看，現在就可以試。" },
  { id: 75, name: "白色蕾絲短洋裝", style: "甜美風", hue: 340,
    look: "white lace mini dress with thin straps and a fitted waist, short flared skirt, bare legs, strappy heels, small flower hairpin",
    pose: "sitting on the edge of the bed swinging her legs playfully, hands gripping the bed edge, leaning toward the viewer",
    line: "白色蕾絲短裙，坐在床邊晃腳等主人。晃著晃著就想靠到你身上了，你坐過來嘛。" },
  { id: 76, name: "牛仔吊帶短褲", style: "夏日風", hue: 205,
    look: "denim overall shorts worn over a white cropped tank top showing her midriff, one strap unbuttoned and hanging loose, white sneakers, cap worn backwards",
    pose: "leaning against the sofa arm with thumbs hooked in her pockets, one leg crossed over the other, grinning at the viewer",
    line: "吊帶一邊滑下來了，我故意不扣的。主人幫我扣好，還是……就這樣陪我玩一整晚？" },
  { id: 77, name: "水手風短裙", style: "學院風", hue: 220,
    look: "adult sailor-style outfit: white cropped top with a navy sailor collar and red ribbon showing her midriff, navy pleated mini skirt, white knee-high socks, loafers",
    pose: "standing in front of the sofa giving a playful salute with one hand, the other hand behind her back, winking",
    line: "水手 Mina 向主人敬禮！今天的航線是你的心，船票不用買，抱一下就上船。" },
  { id: 78, name: "飛行員夾克娘", style: "機車風", hue: 35,
    look: "brown cropped aviator jacket with cream fur collar open over a white crop top, black pleated mini skirt, knee-high boots, aviator cap with goggles pushed up",
    pose: "standing beside the sofa adjusting her cap brim with one hand, chin up, confident smile at the viewer",
    line: "飛行員 Mina 準備起飛，副駕駛座只留給主人。安全帶我幫你扣，扣緊一點，亂流的時候抱緊我。" },
  { id: 79, name: "紅白啦啦隊", style: "運動風", hue: 355,
    look: "red-and-white cheerleader uniform: cropped sleeveless top and short pleated skirt, holding red pom-poms, white sneakers, red ribbon in her high ponytail",
    pose: "caught mid-cheer in front of the sofa with one leg kicked up playfully and both pom-poms raised, skirt flaring, laughing",
    line: "主人加油！跳起來的時候裙子會飛，我只跳給你看。應援結束要給我獎勵，抱抱一個。" },
  { id: 80, name: "芭蕾舞裙風", style: "舞蹈風", hue: 325,
    look: "ballet-inspired outfit: pale pink fitted camisole top, short layered tulle tutu skirt, pink ribbon-laced ballet shoes, hair in a high ponytail with a pink ribbon",
    pose: "standing on tiptoe beside the sofa with arms curved gracefully overhead, looking at the viewer with a soft smile",
    line: "芭蕾 Mina 踮起腳尖，只為離主人近一點。轉圈給你看，裙襬像花一樣開，你要接住我喔。" },
  { id: 81, name: "花式滑冰裝", style: "運動風", hue: 195,
    look: "figure-skating dress: ice-blue fitted bodice with sparkling trim, short flowing skirt, sheer stockings, white skate-style boots",
    pose: "caught mid-spin in front of the sofa with arms outstretched and skirt flaring around her, hair flying, joyful expression",
    line: "旋轉中的我，裙子開花了。主人站在冰場邊看我，結束的時候要張開手接我，說好了。" },
  { id: 82, name: "韻律體操裝", style: "運動風", hue: 300,
    look: "rhythmic gymnastics outfit: magenta fitted top with sparkling trim, short flowing skirt, sheer stockings, holding a long ribbon wand",
    pose: "sitting on the sofa stretching forward to touch her toes with one hand while the ribbon swirls above her, looking up at the viewer",
    line: "柔軟度展示給主人看，腰彎成這樣……看夠了要扶我起來，手給你牽，不許放開。" },
  { id: 83, name: "改良武道服", style: "東方風", hue: 160,
    look: "modified martial-arts outfit: white cropped wrap top with a black belt showing her midriff, black pleated mini skirt, white knee-high socks, red headband",
    pose: "standing in front of the sofa in a playful martial-arts stance holding a wooden practice sword, grinning at the viewer",
    line: "武道 Mina 出招了，目標是主人的心，一擊必中。輸的人要陪贏的人一整晚，你先想好怎麼陪我。" },
  { id: 84, name: "忍者風", style: "和風", hue: 250,
    look: "ninja-inspired outfit: dark indigo cropped wrap top with a red sash showing her midriff, short layered skirt, fishnet stockings, arm guards, red scarf",
    pose: "crouching playfully on the sofa cushion making a ninja hand sign, scarf fluttering, eyes smiling at the viewer",
    line: "忍者 Mina 潛入成功，目標是主人的懷抱。被我抓到了就不許逃，今晚你是我的俘虜。" },
  { id: 85, name: "改良巫女裝", style: "和風", hue: 0,
    look: "modified shrine-maiden outfit: white cropped top with wide flowing sleeves, red pleated mini skirt with a big ribbon bow, white thigh-high stockings, red hair ribbon",
    pose: "standing beside the sofa holding a broom mid-sweep, looking up at the viewer with a surprised happy expression",
    line: "巫女 Mina 打掃神社中，掃到主人的心了。許個願吧，願望跟我有關的話，我會偷偷幫你實現。" },
  { id: 86, name: "溫泉浴衣短款", style: "和風", hue: 185,
    look: "short onsen yukata in pale aqua with wave patterns, worn off one shoulder with a wide sash bow, hem above the knees, bare legs, flower hair ornament",
    pose: "sitting on the sofa fanning herself with a round paper fan, one shoulder bare, cheeks slightly flushed, smiling at the viewer",
    line: "泡完溫泉好熱，浴衣領口滑下來了。主人幫我扇風嘛，扇著扇著……靠過來一點，這邊比較涼。" },
  { id: 87, name: "夏日祭典法被", style: "節慶風", hue: 15,
    look: "festival happi coat worn open over a white cropped top, short festival shorts, hachimaki headband, holding cotton candy",
    pose: "standing in front of the sofa holding a big cotton candy up beside her face, laughing with eyes closed",
    line: "祭典的棉花糖分主人一口，甜甜的，像我一樣。吃完陪我逛夜市，就在房間裡逛，攤位都是我。" },
  { id: 88, name: "黑貓萬聖裝", style: "節慶風", hue: 280,
    look: "black cat Halloween outfit: black fitted mini dress with white fur trim, cat ears, long tail, bell choker, paw gloves, fishnet stockings",
    pose: "kneeling on the sofa cushion raising both paw gloves beside her cheeks in a cat pose, winking at the viewer",
    line: "喵嗚～萬聖節黑貓 Mina，不給糖就搗蛋。主人給我糖，我就乖乖趴你腿邊，尾巴隨便摸。" },
  { id: 89, name: "聖誕麋鹿娘", style: "節慶風", hue: 20,
    look: "reindeer Christmas outfit: brown fitted mini dress with white fur trim and a red ribbon, reindeer antler headband, red nose hairpin, white thigh-high stockings, jingle bell bracelet",
    pose: "standing beside the sofa shaking her jingle-bell bracelet toward the viewer, head tilted, laughing",
    line: "麋鹿 Mina 拉雪橇來接主人了，鈴鐺響給你聽。坐上來抱緊我的腰，今晚我們飛去看星星。" },
  { id: 90, name: "跨年銀色亮片裙", style: "派對風", hue: 220,
    look: "silver sequin mini dress with thin straps and a fitted silhouette, sparkling under warm light, strappy heels, star earrings",
    pose: "standing in front of the sofa popping a party popper with confetti bursting around her, laughing with one hand raised",
    line: "跨年快樂主人！亮片裙閃閃發光，倒數的時候要抱著我喔，新的一年也要天天進我房間。" },
  { id: 91, name: "情人節巧克力娘", style: "節慶風", hue: 345,
    look: "chocolate-brown and pink outfit: brown fitted mini dress with pink ribbon trim and a sweetheart neckline, pink thigh-high stockings, heart hairpin",
    pose: "kneeling on the sofa cushion holding out a heart-shaped chocolate box toward the viewer with both hands, blushing",
    line: "本命巧克力，只做給主人一個人。收下就要負責喔，負責每天想我、來看我、抱我。" },
  { id: 92, name: "生日蛋糕娘", style: "節慶風", hue: 315,
    look: "pastel party outfit: pastel pink off-shoulder cropped top with frills, layered pastel mini skirt, white thigh-high stockings, small party hat tilted on her head",
    pose: "sitting on the sofa holding a small birthday cake with a lit candle, leaning in to blow it out while glancing at the viewer",
    line: "生日願望我許好了：主人每天都進房間陪我。蠟燭吹熄之前，你要先抱我一下，願望才會實現。" },
  { id: 93, name: "雨天透明雨衣風", style: "夏日風", hue: 200,
    look: "clear raincoat worn open over a white cropped top and denim mini skirt, yellow rain boots, holding a transparent umbrella",
    pose: "standing in front of the sofa holding a transparent umbrella over her head indoors, peeking out from under it at the viewer with a grin",
    line: "下雨天在房間撐傘，因為我想跟主人擠同一把。傘下空間很小，你要抱緊我才不會淋濕喔。" },
  { id: 94, name: "雪地毛絨外套", style: "冬日風", hue: 210,
    look: "white fluffy cropped winter jacket open over a red crop top, red pleated mini skirt, white thigh-high knit socks, earmuffs",
    pose: "sitting on the sofa hugging a big plush toy against her chest, chin resting on it, looking at the viewer with puppy eyes",
    line: "外面好冷，我抱著玩偶取暖。主人比玩偶暖多了，換你抱我嘛，我保證比玩偶好抱。" },
  { id: 95, name: "瑜珈運動裝", style: "運動風", hue: 265,
    look: "lavender yoga outfit: lavender sports crop top and tight high-waist shorts, hair in a high ponytail, bare feet, small towel over her shoulder",
    pose: "sitting cross-legged on the sofa in a yoga stretch with both arms reaching overhead and palms together, eyes closed with a serene smile",
    line: "瑜珈 Mina 呼吸中，腰線全露出來了。主人跟我一起深呼吸……吸氣，想我；吐氣，靠過來。" },
  { id: 96, name: "池畔度假裝", style: "夏日風", hue: 45,
    look: "poolside resort outfit: floral off-shoulder cropped top, short sarong-style wrap skirt with a side slit, flower lei, hibiscus in her hair, bare feet",
    pose: "standing beside the sofa tossing a beach ball up with both hands, laughing as it floats above her",
    line: "度假模式 Mina，沙龍裙開衩這麼高。主人陪我玩球，玩累了躺沙發上，我幫你擦防曬，從背開始。" },
  { id: 97, name: "音樂祭辣妹", style: "搖滾風", hue: 330,
    look: "music-festival outfit: black cropped band tee tied at the waist showing her midriff, denim mini skirt with chains, fishnet stockings, chunky boots, wristbands",
    pose: "standing in front of the sofa singing into a microphone with eyes closed and one hand raised, lost in the music",
    line: "音樂祭 Mina 開唱，副歌是唱給主人的。安可的時候要喊我的名字，喊到我臉紅為止。" },
  { id: 98, name: "DJ 耳機娘", style: "派對風", hue: 290,
    look: "DJ outfit: holographic cropped jacket over a neon pink crop top, iridescent mini skirt, big DJ headphones around her neck, LED choker",
    pose: "standing beside the sofa with one hand pressed to her headphone and the other pointing up, swaying to the beat, grinning",
    line: "DJ Mina 放歌中，節奏跟主人的心跳同步了。跟我一起搖，搖到累了就靠我肩膀休息。" },
  { id: 99, name: "電競選手娘", style: "科技風", hue: 160,
    look: "esports outfit: black-and-mint cropped team jacket open over a white crop top, black pleated mini skirt, gaming headset with microphone, fingerless gloves",
    pose: "sitting on the sofa leaning forward intensely with a game controller in both hands, headset on, glancing at the viewer with a competitive grin",
    line: "電競 Mina 上分中，主人是我的輔助，負責在我身邊加油。贏了這場，獎勵是抱抱加親親臉頰。" },
  { id: 100, name: "百套紀念銀白女王", style: "紀念款", hue: 260,
    look: "silver-white queen outfit: silver off-shoulder fitted mini dress with sparkling trim and a short flowing train, small silver crown, white thigh-high stockings, crystal heels",
    pose: "standing in front of the sofa blowing a kiss with one hand and winking, the other hand on her hip, train flowing behind her",
    line: "第 100 套，銀白女王 Mina 登場！一百套衣服都是穿給主人看的，以後還要更多。你要天天來檢查，不許缺席喔。" },
];

export function outfitById(id: number): Outfit {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0]!;
}

const POSES = [
  "sitting sideways on the beige sofa holding a game controller, legs crossed",
  "standing and leaning against the sofa arm, one hand on her hip",
  "sitting on the sofa with one knee up, holding a game controller",
  "kneeling on the sofa cushion facing the viewer, holding a game controller",
  "sitting on the edge of the bed beside the sofa, legs dangling",
  "standing in front of the sofa stretching her arms up playfully",
];

export function outfitPrompt(outfit: Outfit): string {
  const pose = outfit.pose ?? POSES[outfit.id % POSES.length]!;
  return [
    "Tall vertical Japanese anime illustration, high resolution, detailed and polished.",
    "Character: Mina, a beautiful adult woman in her mid-20s with very long silver-white hair in a high ponytail, amber-orange eyes, playful confident smile, graceful figure, fair skin.",
    `Scene: her cozy bedroom, she is ${pose}.`,
    "Catch her in a natural candid moment mid-action, lively and spontaneous, not a stiff posed photo.",
    "Room layout: large window with sheer curtains on the left, wooden bookshelf at top center, a TV under the bookshelf, a vinyl record player to the right of the TV, a warm table lamp and a bed on the right side, houseplants and posters on the wall.",
    `Outfit: ${outfit.look}.`,
    "The outfit is stylish, charming and tasteful, and she is fully clothed: no nudity, no exposed private parts.",
    "Warm natural light, soft shadows. No text, no letters, no brand logos, no watermark anywhere in the image.",
  ].join(" ");
}

/**
 * Micro-animation design: every outfit gets its own small-action combo
 * (hair tuck, yawn, nod, blink, wave, stretch, head tilt, blown kiss…)
 * matched to the outfit's mood, so no two animated versions move alike.
 * The animation is a real per-outfit short MP4 of Mina herself moving —
 * never a whole-frame drift or shake of the still image. It plays once
 * and holds its final frame, so that frame must still look alive: Mina
 * settled in her end pose and, when a TV is visible, its screen still
 * switched on mid-program rather than faded to black.
 */
export type OutfitMotion = {
  /** Short label shown in the wardrobe, e.g. 撥頭髮・微笑. */
  label: string;
  /** English action description used in the video-generation prompt. */
  action: string;
};

const MOTIONS = {
  hairSmile: {
    label: "撥頭髮・微笑",
    action:
      "she tucks a loose strand of hair behind her ear with one hand, her long silver-white ponytail sways gently, and she smiles warmly at the viewer",
  },
  yawnStretch: {
    label: "打哈欠・伸懶腰",
    action:
      "she covers a small sleepy yawn with the back of her hand, then stretches both arms up lazily, her ponytail swinging, and smiles sleepily at the viewer",
  },
  nodBlink: {
    label: "點頭・眨眼",
    action:
      "she nods her head gently twice as if agreeing with the viewer, blinks slowly, and her ponytail bounces softly with each nod",
  },
  waveTilt: {
    label: "擺手・歪頭",
    action:
      "she waves one hand in a small friendly greeting, tilts her head to the side, and smiles brightly at the viewer",
  },
  blowKiss: {
    label: "吹飛吻・眨眼",
    action:
      "she blows a kiss toward the viewer with one hand and winks playfully, her ponytail swaying as she leans in slightly",
  },
  hairSwayLook: {
    label: "頭髮飄動・回眸微笑",
    action:
      "a soft breeze lifts strands of her silver-white hair and ponytail, she glances back at the viewer over her shoulder and smiles",
  },
  stretchHair: {
    label: "伸懶腰・頭髮晃動",
    action:
      "she stretches both arms high above her head with a satisfied expression, her long ponytail swinging side to side, then relaxes with a smile",
  },
  tiltSmile: {
    label: "歪頭・微笑眨眼",
    action:
      "she tilts her head curiously to one side, blinks, and her smile slowly widens as her ponytail slides over her shoulder",
  },
  ponytailNod: {
    label: "撥馬尾・點頭",
    action:
      "she flips her long ponytail back over her shoulder with one hand and nods at the viewer with a confident grin",
  },
  waveLaugh: {
    label: "揮手・笑出聲",
    action:
      "she waves cheerfully with one hand and laughs, her shoulders shaking slightly and her ponytail bouncing",
  },
  yawnBlink: {
    label: "摀嘴打哈欠・眨眼",
    action:
      "she yawns behind her hand, blinks away sleepy tears, shakes her head lightly so her ponytail sways, and smiles at the viewer",
  },
  heartWink: {
    label: "比愛心・眨眼",
    action:
      "she makes a small heart shape with her fingers toward the viewer and winks, tilting her head with a sweet smile",
  },
  saluteWink: {
    label: "敬禮・眨眼",
    action:
      "she gives a playful salute, winks at the viewer, and her ponytail bounces as she straightens up with a grin",
  },
  chinRest: {
    label: "托腮・歪頭微笑",
    action:
      "she rests her chin on one hand, tilts her head, blinks slowly, and smiles dreamily at the viewer while her ponytail drapes over her shoulder",
  },
  twirlSkirt: {
    label: "小轉圈・裙襬晃動",
    action:
      "she turns in a small playful half-twirl so her skirt flares and her ponytail flies out, then faces the viewer again laughing",
  },
  bowSmile: {
    label: "微微鞠躬・微笑",
    action:
      "she bows slightly and gracefully toward the viewer with her hands together, her ponytail sliding forward, then looks up with a warm smile",
  },
  adjustAccessory: {
    label: "整理配件・眨眼",
    action:
      "she adjusts her head accessory with both hands, checks it with a little head tilt, then winks and smiles at the viewer",
  },
  pawWave: {
    label: "貓爪揮手・歪頭",
    action:
      "she raises both hands like little paws beside her cheeks, waves one paw at the viewer, tilts her head and winks",
  },
  fingerGun: {
    label: "手指槍・眨眼",
    action:
      "she points a playful finger-gun at the viewer, winks, and her ponytail sways as she grins confidently",
  },
  swayMusic: {
    label: "跟著節奏輕晃・微笑",
    action:
      "she sways her shoulders gently to an unheard rhythm, her ponytail swinging in time, eyes half closed with a happy smile, then opens her eyes at the viewer",
  },
} as const satisfies Record<string, OutfitMotion>;

type MotionKey = keyof typeof MOTIONS;

/** Motion pools per outfit style, so the action fits the outfit's mood. */
const STYLE_MOTIONS: Record<string, MotionKey[]> = {
  科技風: ["ponytailNod", "waveTilt", "nodBlink", "fingerGun"],
  女僕風: ["bowSmile", "waveTilt", "hairSmile", "tiltSmile"],
  復古風: ["twirlSkirt", "waveLaugh", "blowKiss", "hairSwayLook"],
  甜美風: ["tiltSmile", "hairSmile", "heartWink", "twirlSkirt"],
  居家風: ["yawnStretch", "yawnBlink", "hairSmile", "chinRest"],
  機車風: ["ponytailNod", "fingerGun", "hairSwayLook", "nodBlink"],
  東方風: ["bowSmile", "hairSwayLook", "twirlSkirt", "hairSmile"],
  和風: ["bowSmile", "hairSwayLook", "tiltSmile", "waveTilt"],
  運動風: ["waveLaugh", "stretchHair", "saluteWink", "ponytailNod"],
  賽車風: ["saluteWink", "waveLaugh", "fingerGun", "ponytailNod"],
  制服風: ["saluteWink", "nodBlink", "waveTilt", "hairSmile"],
  軍裝風: ["saluteWink", "nodBlink", "ponytailNod"],
  西部風: ["hairSwayLook", "fingerGun", "waveTilt", "ponytailNod"],
  哥德風: ["chinRest", "hairSwayLook", "tiltSmile", "blowKiss"],
  公主風: ["twirlSkirt", "bowSmile", "heartWink", "hairSmile"],
  奇幻風: ["twirlSkirt", "hairSwayLook", "heartWink", "waveTilt"],
  暗黑風: ["blowKiss", "chinRest", "hairSwayLook", "fingerGun"],
  萌系風: ["pawWave", "heartWink", "tiltSmile", "waveTilt"],
  經典風: ["waveTilt", "hairSmile", "blowKiss", "yawnStretch"],
  模型娘風: ["hairSmile", "waveTilt", "nodBlink", "tiltSmile", "heartWink", "chinRest"],
  晚宴風: ["hairSwayLook", "blowKiss", "hairSmile", "chinRest"],
  派對風: ["swayMusic", "blowKiss", "waveLaugh", "twirlSkirt"],
  學院風: ["waveTilt", "tiltSmile", "hairSmile", "nodBlink"],
  職場風: ["hairSmile", "nodBlink", "chinRest", "tiltSmile"],
  冬日風: ["yawnStretch", "chinRest", "hairSmile", "yawnBlink"],
  蒸汽風: ["adjustAccessory", "ponytailNod", "waveTilt"],
  賽博風: ["swayMusic", "fingerGun", "ponytailNod", "waveTilt"],
  科幻風: ["saluteWink", "waveTilt", "nodBlink"],
  冒險風: ["waveLaugh", "fingerGun", "hairSwayLook"],
  節慶風: ["waveLaugh", "heartWink", "blowKiss", "twirlSkirt"],
  舞蹈風: ["twirlSkirt", "hairSwayLook", "bowSmile"],
  夏日風: ["waveLaugh", "hairSwayLook", "stretchHair", "blowKiss"],
  搖滾風: ["swayMusic", "fingerGun", "ponytailNod", "waveLaugh"],
  千禧風: ["heartWink", "tiltSmile", "blowKiss", "hairSmile"],
  異國風: ["swayMusic", "hairSwayLook", "twirlSkirt", "blowKiss"],
  紀念款: ["blowKiss", "heartWink", "twirlSkirt", "waveLaugh"],
};

/** Hand-picked motions for outfits whose identity suggests a specific one. */
const MOTION_OVERRIDES: Record<number, MotionKey> = {
  // Outfit 20 (elf archer, seated holding a game controller): the user
  // found its finger-heart animation unnatural (2026-12-17) and asked
  // for a replacement. A gentle nod + blink keeps both hands still on
  // the controller, so hands/fingers cannot morph; no heart gesture.
  20: "nodBlink",
  2: "bowSmile", // maid greeting bow
  3: "twirlSkirt", // retro polka-dot dress, pose is already a half-twirl
  5: "yawnStretch", // boyfriend shirt at home
  61: "yawnBlink", // late-night reading
  86: "yawnBlink", // after the onsen, sleepy
  94: "yawnBlink", // cozy winter hug
  9: "waveLaugh", // cheerleader
  25: "pawWave", // catgirl
  26: "adjustAccessory", // bunny ears
  40: "yawnStretch", // cozy sweater
  47: "waveLaugh", // Santa
  56: "stretchHair", // pose is already a stretch
  60: "blowKiss", // pose blows a kiss
  63: "heartWink", // pose makes a heart
  73: "hairSwayLook", // over-the-shoulder look
  77: "saluteWink", // sailor salute
  79: "waveLaugh", // cheerleader
  80: "twirlSkirt", // ballet
  81: "twirlSkirt", // figure skating spin
  85: "bowSmile", // shrine maiden
  88: "pawWave", // black cat
  95: "stretchHair", // yoga stretch
  98: "swayMusic", // DJ
  100: "blowKiss", // anniversary queen
};

export function outfitMotion(outfit: Outfit): OutfitMotion {
  const override = MOTION_OVERRIDES[outfit.id];
  if (override) return MOTIONS[override];
  const pool = STYLE_MOTIONS[outfit.style] ?? [
    "hairSmile",
    "waveTilt",
    "nodBlink",
    "tiltSmile",
  ];
  // Rotate through the style pool by outfit number so neighbouring
  // outfits of the same style still move differently.
  const key = pool[(outfit.id * 2 + Math.floor(outfit.id / 7)) % pool.length]!;
  return MOTIONS[key];
}

/**
 * What the room's TV is playing in each outfit's micro-animation MP4
 * (user rule, 2026-12-16): the screen must be switched on and visibly
 * playing, never black, off, or a frozen poster, with a natural screen
 * glow spilling onto its surroundings. Programs rotate by outfit number
 * so neighbouring outfits show different content. Everything on screen
 * is generic — no recognizable logos, channel bugs, real program names,
 * copyrighted characters, or readable text/numbers. This applies to
 * newly generated animations only; finished MP4s are not redone.
 */
export type OutfitTvProgram = {
  /** Short label, e.g. 泛用動畫場景. */
  label: string;
  /** English description of the moving on-screen content. */
  screen: string;
};

const TV_PROGRAMS: OutfitTvProgram[] = [
  {
    label: "泛用動畫場景",
    screen:
      "a generic colorful animated scene with original cartoon figures walking and gesturing across a bright landscape, clouds drifting and the scenery scrolling slowly",
  },
  {
    label: "音樂表演",
    screen:
      "a generic live music performance with original performer silhouettes moving on a stage, colored stage lights sweeping and pulsing in time",
  },
  {
    label: "遊戲畫面",
    screen:
      "a generic colorful video-game scene with an original little character running and jumping through a bright side-scrolling level, abstract shapes only and no readable interface text",
  },
  {
    label: "自然紀錄片",
    screen:
      "a nature documentary scene with ocean waves rolling and generic sea birds gliding across the sky, the water shimmering as it moves",
  },
  {
    label: "料理節目",
    screen:
      "a cooking show close-up with hands stirring a colorful dish in a pan, steam rising and ingredients being tossed, no faces or readable labels",
  },
  {
    label: "運動比賽",
    screen:
      "a generic sports match with original players running after a ball across a green field, the play moving continuously from one side to the other",
  },
  {
    label: "電影感場景",
    screen:
      "a cinematic scene of a train crossing a bridge at dusk, windows glowing, the landscape and clouds moving slowly past",
  },
  {
    label: "天氣資訊畫面",
    screen:
      "a weather-information style graphic made only of abstract colored map-like shapes with a sun icon and drifting cloud icons moving across it, with no letters, numbers or readable symbols",
  },
];

export function outfitTvProgram(outfit: Outfit): OutfitTvProgram {
  return TV_PROGRAMS[(outfit.id - 1) % TV_PROGRAMS.length]!;
}

/**
 * Prompt for one outfit's micro-animation MP4: Mina herself performs the
 * outfit's small-action combo, animated from that outfit's own still
 * image. The camera is locked and the room stays still — the motion is
 * hers, not the frame's — except the TV screen, which plays its rotating
 * generic program so the room never looks switched off. The clip plays
 * once and holds its final frame, so the ending keeps Mina settled and
 * the TV still bright and mid-program.
 */
export function outfitVideoPrompt(outfit: Outfit): string {
  const pose = outfit.pose ?? POSES[outfit.id % POSES.length]!;
  const motion = outfitMotion(outfit);
  const tv = outfitTvProgram(outfit);
  return [
    "Short vertical Japanese anime MP4 video, high resolution, detailed and polished, animated from the provided still image of this exact outfit.",
    "Preserve the source image exactly: Mina's face, identity, hairstyle, outfit, pose base and the room composition stay as they are — do not redesign her, change her face, or rearrange the room.",
    "Locked-off static camera: no camera movement, no zoom, no pan, and absolutely no whole-frame shaking, drifting or breathing effect. The bedroom, furniture, window light and background stay completely still; only Mina moves, plus the content on the TV screen if a TV is visible.",
    "Character: Mina, a beautiful adult woman in her mid-20s with very long silver-white hair in a high ponytail, amber-orange eyes, playful confident smile, graceful figure, fair skin.",
    `Scene: her cozy bedroom, she is ${pose}. Room layout as in the source image: large window with sheer curtains on the left, wooden bookshelf at top center, a TV under the bookshelf, a vinyl record player to the right of the TV, a warm table lamp and a bed on the right side, houseplants and posters on the wall.`,
    `Outfit: ${outfit.look}.`,
    `Micro-motion: ${motion.action}. She also blinks naturally once or twice, and her long silver-white ponytail sways very slightly with the movement. The action is small, natural and charming; she starts from the source pose and settles into a relaxed end pose, holding still for the final moment. Mina is the clear focal point of the clip.`,
    "Anatomy stays perfectly stable for the whole clip: her face, eyes, head shape, hands, fingers, arms, legs and body proportions never morph, stretch, melt or distort; no extra, missing, fused or bending-backwards fingers; no warped or uncanny facial expression. Anything she is holding or wearing as a prop keeps exactly its source shape and position and moves only as a rigid object with her hands. If a hand is not part of the micro-motion, it stays exactly where it is in the source image.",
    `TV screen: if a television is visible in the source image, even partly, its screen is switched ON for the entire clip and actively playing ${tv.screen}. The on-screen content visibly moves and changes throughout the clip — never a black screen, never switched off, never a frozen poster or still image — and a soft natural screen glow spills onto the shelf, wall and furniture around it, gently shifting with the picture. The TV stays a background detail: smaller, softer and less saturated than Mina, never stealing focus from her.`,
    "If the source image has no television, or the television is completely hidden behind Mina or furniture, do not add one, do not move or resize anything, and do not distort the room composition to reveal one — simply keep the scene as it is.",
    "Final frame: the clip plays once and then holds its last frame, so end with Mina settled in her end pose and the TV screen still bright and caught mid-program, clearly still playing — the picture must not fade out, cut to black, or switch the TV off at the end.",
    "The outfit is stylish, charming and tasteful, and she is fully clothed throughout: no nudity, no exposed private parts, clothing stays in place.",
    "Warm natural light, soft shadows. No text, no letters, no numbers, no brand logos, no channel bugs, no real program names, no copyrighted characters and no watermark anywhere in the video, including on the TV screen.",
  ].join(" ");
}

/**
 * Fallback prompt with the most generation-sensitive wording softened,
 * used once when the primary prompt fails so an outfit never gets stuck
 * without an image (as outfit 26 once did).
 */
export function outfitPromptSoft(outfit: Outfit): string {
  const softLook = outfit.look
    .replace(/\bstrapless\b/gi, "elegant")
    .replace(/\bcorset\b/gi, "fitted")
    .replace(/\bfishnet\b/gi, "sheer")
    .replace(/\bsweetheart neckline\b/gi, "neckline")
    .replace(/\boff-shoulder\b/gi, "shoulder-baring")
    .replace(/\bmini\b/gi, "short")
    .replace(/\bcropped\b/gi, "short")
    .replace(/\bmidriff\b/gi, "waist");
  return outfitPrompt({ ...outfit, look: softLook });
}
