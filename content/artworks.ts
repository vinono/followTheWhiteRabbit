export type RabbitEdge = "top" | "bottom" | "left" | "right";

export type Artwork = {
  file: string;
  alt: string;
  label: string;
  title: string;
  width: number;
  height: number;
  allowedEdges?: RabbitEdge[];
};

/** Change this object and the source array below to make a new exhibition. */
export const exhibition = {
  title: "Follow the white rabbit",
  eyebrow: "Exhibition note",
  collectionLabel: "In transit",
  description: "A quiet exhibition of encounters in transit.",
  about: [
    "穿过旋梯与长廊，城市沉入地下。车门开合之间，陌生人肩并着肩，各自停留在屏幕的微光里。",
    "有人闭眼漂流，有人把头轻靠在另一个人肩上，也有人在专座前相视而笑，或隔着人群几乎相遇。地铁不问归处，只载着这些未曾说出口的片刻向前。",
    "请停下来。等待那只白兔出现。",
  ],
};

// Files stay in the ignored /media directory. Set NEXT_PUBLIC_MEDIA_BASE_URL in
// production to serve exactly the same keys from object storage/CDN.
const mediaUrl = (file: string) => {
  const baseUrl = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, "");
  return baseUrl ? `${baseUrl}/${file}` : `/api/artwork/${file}`;
};

// Keep only object keys here. The original files remain outside Git.
const source: Omit<Artwork, "label">[] = [
  { file: "18024745366153796.jpg", alt: "仰望深色建筑中庭，光环与螺旋结构向高处收束", title: "Rabbit Hole / 兔子洞", width: 1080, height: 810, allowedEdges: ["bottom", "right", "left"] },
  { file: "17941740331294347.jpg", alt: "地铁换乘通道内，人们背影沿着顶部斜光向前行进", title: "Passage / 通道", width: 1019, height: 1019, allowedEdges: ["top", "left", "right"] },
  { file: "17940891781080539.jpg", alt: "一名女子站在地铁车门旁，望向玻璃中的倒影", title: "Threshold / 临界", width: 1080, height: 1080, allowedEdges: ["bottom", "right"] },
  { file: "17956356046161242.jpg", alt: "一名短发女子站在地铁车门旁低头看手机", title: "Blue Light / 蓝光", width: 1080, height: 1080, allowedEdges: ["left", "bottom", "right"] },
  { file: "17958200719158700.jpg", alt: "拥挤的地铁车厢里，一名女子倚墙低头看手机", title: "Carried Away / 被带走", width: 1080, height: 1080, allowedEdges: ["top", "right", "bottom"] },
  { file: "17980396618076789.jpg", alt: "拥挤的地铁车厢里，多名乘客各自低头看手机", title: "Same Direction / 同向", width: 1080, height: 1077, allowedEdges: ["left", "top", "bottom"] },
  { file: "17940310438200636.jpg", alt: "两名戴耳机的乘客在地铁里各自看手机", title: "Private Channel / 私人频道", width: 1080, height: 1080, allowedEdges: ["right", "bottom"] },
  { file: "17979063664108938.jpg", alt: "地铁扶杆之间，一名女子侧身望向车厢另一端", title: "Between Bodies / 人群之间", width: 1080, height: 1080, allowedEdges: ["left", "right"] },
  { file: "17896087102320087.jpg", alt: "地铁车门开启时，几名乘客的脚停在门槛内侧", title: "Next Stop / 下一站", width: 1440, height: 1440, allowedEdges: ["top", "right"] },
  { file: "17892799627283956.jpg", alt: "一名戴耳机的女子倚靠车厢，闭眼握着手机", title: "Drift / 漂流", width: 1080, height: 1080, allowedEdges: ["left", "bottom"] },
  { file: "17907252379238166.jpg", alt: "地铁车厢内，一名戴眼镜的女子将头轻靠在身旁男子的肩上小憩", title: "Resting Shoulder / 借一寸肩", width: 1080, height: 1077, allowedEdges: ["top", "right", "bottom"] },
  { file: "17945301433178352.jpg", alt: "地铁爱心专座标牌下，一对年轻男女正侧头含笑对望", title: "Courtesy Seat / 爱心专座", width: 1080, height: 1080, allowedEdges: ["left", "bottom"] },
  { file: "17916287581237768.jpg", alt: "一名戴眼镜和耳机的女子坐在地铁里低头阅读", title: "Private Frequency / 私人频率", width: 1080, height: 1080, allowedEdges: ["top", "left", "right"] },
  { file: "18005019427046922.jpg", alt: "一名低头女子的长发遮住侧脸", title: "Veil / 帘幕", width: 1080, height: 1080, allowedEdges: ["right", "bottom"] },
  { file: "17886990100240451.jpg", alt: "一名戴耳机的长发女子在地铁里低头站立", title: "Inward / 向内", width: 1080, height: 1080, allowedEdges: ["left", "top"] },
  { file: "17966449912043585.jpg", alt: "拥挤的地铁里，一名女子举手握住扶手", title: "Hold / 握住", width: 1080, height: 1080, allowedEdges: ["right", "bottom"] },
  { file: "17882414959241973.jpg", alt: "地铁乘客之间，一只印有文字的白色布袋占据画面中央", title: "Passing Words / 掠过的字", width: 1080, height: 1080, allowedEdges: ["top", "left"] },
  { file: "17977682125051553.jpg", alt: "拥挤的车厢里，两名女子隔着人群相向站立", title: "Almost Meeting / 几乎相遇", width: 1080, height: 1080, allowedEdges: ["top", "bottom", "left", "right"] },
];

export const artworks: Artwork[] = source.map((artwork, index) => ({
  ...artwork,
  label: String(index + 1).padStart(2, "0"),
}));

export const getArtworkUrl = (artwork: Artwork) => mediaUrl(artwork.file);
