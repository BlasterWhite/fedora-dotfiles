// Kana du jour : 46 hiragana en dur, choisis d'après le jour de l'année.
// Recalculé uniquement quand la date change (appelé par l'horloge).

import Clutter from 'gi://Clutter';
import St from 'gi://St';

// [hiragana, lecture, katakana, mot, lecture du mot, traduction]
// を et ん ne commencent aucun mot : le mot d'exemple les contient.
const KANA = [
    ['あ', 'a', 'ア', '雨', 'あめ', 'pluie'],
    ['い', 'i', 'イ', '犬', 'いぬ', 'chien'],
    ['う', 'u', 'ウ', '海', 'うみ', 'mer'],
    ['え', 'e', 'エ', '駅', 'えき', 'gare'],
    ['お', 'o', 'オ', '音', 'おと', 'son'],
    ['か', 'ka', 'カ', '傘', 'かさ', 'parapluie'],
    ['き', 'ki', 'キ', '狐', 'きつね', 'renard'],
    ['く', 'ku', 'ク', '雲', 'くも', 'nuage'],
    ['け', 'ke', 'ケ', '煙', 'けむり', 'fumée'],
    ['こ', 'ko', 'コ', '心', 'こころ', 'cœur'],
    ['さ', 'sa', 'サ', '桜', 'さくら', 'cerisier'],
    ['し', 'shi', 'シ', '島', 'しま', 'île'],
    ['す', 'su', 'ス', '鈴', 'すず', 'clochette'],
    ['せ', 'se', 'セ', '蝉', 'せみ', 'cigale'],
    ['そ', 'so', 'ソ', '空', 'そら', 'ciel'],
    ['た', 'ta', 'タ', '竹', 'たけ', 'bambou'],
    ['ち', 'chi', 'チ', '蝶', 'ちょう', 'papillon'],
    ['つ', 'tsu', 'ツ', '月', 'つき', 'lune'],
    ['て', 'te', 'テ', '手紙', 'てがみ', 'lettre'],
    ['と', 'to', 'ト', '鳥', 'とり', 'oiseau'],
    ['な', 'na', 'ナ', '夏', 'なつ', 'été'],
    ['に', 'ni', 'ニ', '虹', 'にじ', 'arc-en-ciel'],
    ['ぬ', 'nu', 'ヌ', '布', 'ぬの', 'tissu'],
    ['ね', 'ne', 'ネ', '猫', 'ねこ', 'chat'],
    ['の', 'no', 'ノ', '海苔', 'のり', 'algue nori'],
    ['は', 'ha', 'ハ', '花', 'はな', 'fleur'],
    ['ひ', 'hi', 'ヒ', '光', 'ひかり', 'lumière'],
    ['ふ', 'fu', 'フ', '冬', 'ふゆ', 'hiver'],
    ['へ', 'he', 'ヘ', '部屋', 'へや', 'chambre'],
    ['ほ', 'ho', 'ホ', '星', 'ほし', 'étoile'],
    ['ま', 'ma', 'マ', '祭り', 'まつり', 'fête'],
    ['み', 'mi', 'ミ', '水', 'みず', 'eau'],
    ['む', 'mu', 'ム', '虫', 'むし', 'insecte'],
    ['め', 'me', 'メ', '目', 'め', 'œil'],
    ['も', 'mo', 'モ', '森', 'もり', 'forêt'],
    ['や', 'ya', 'ヤ', '山', 'やま', 'montagne'],
    ['ゆ', 'yu', 'ユ', '雪', 'ゆき', 'neige'],
    ['よ', 'yo', 'ヨ', '夜', 'よる', 'nuit'],
    ['ら', 'ra', 'ラ', '蘭', 'らん', 'orchidée'],
    ['り', 'ri', 'リ', '林檎', 'りんご', 'pomme'],
    ['る', 'ru', 'ル', '留守', 'るす', 'absence'],
    ['れ', 're', 'レ', '歴史', 'れきし', 'histoire'],
    ['ろ', 'ro', 'ロ', '蝋燭', 'ろうそく', 'bougie'],
    ['わ', 'wa', 'ワ', '私', 'わたし', 'moi'],
    ['を', 'wo', 'ヲ', '本を読む', 'ほんをよむ', 'lire un livre'],
    ['ん', 'n', 'ン', '蜜柑', 'みかん', 'mandarine'],
];

export class KanaCard {
    constructor() {
        this.actor = new St.BoxLayout({style_class: 'yz-card yz-kana-card'});
        this._kana = new St.Label({style_class: 'yz-kana', y_align: Clutter.ActorAlign.CENTER});
        const info = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'yz-kana-info',
            y_align: Clutter.ActorAlign.CENTER,
            x_expand: true,
        });
        info.add_child(new St.Label({text: 'Kana du jour', style_class: 'yz-label'}));
        this._reading = new St.Label({style_class: 'yz-kana-reading'});
        this._word = new St.Label({style_class: 'yz-kana-word'});
        this._meaning = new St.Label({style_class: 'yz-kana-meaning'});
        info.add_child(this._reading);
        info.add_child(this._word);
        info.add_child(this._meaning);
        this.actor.add_child(this._kana);
        this.actor.add_child(info);
    }

    /** @param {GLib.DateTime} date */
    setDate(date) {
        const [kana, romaji, kata, word, wordKana, fr] = KANA[(date.get_day_of_year() - 1) % KANA.length];
        this._kana.text = kana;
        this._reading.text = `${romaji} · ${kata}`;
        this._word.text = word === wordKana ? word : `${word}（${wordKana}）`;
        this._meaning.text = fr;
    }

    destroy() {
        this.actor.destroy();
    }
}
