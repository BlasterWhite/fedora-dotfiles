// Horloge HH:MM et date japonais / français.
// Un seul minuteur GLib, recalé à chaque tour sur le début de la minute suivante
// (pas de rafraîchissement à la seconde, pas de dérive).

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

// GLib : 1 = lundi … 7 = dimanche
const JA_DAYS = ['', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日'];
const FR_DAYS = ['', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const FR_MONTHS = ['', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
    'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export class Clock {
    /** @param {(date: GLib.DateTime) => void} onDayChange appelé au démarrage puis à chaque changement de date */
    constructor(onDayChange) {
        this._onDayChange = onDayChange;
        this._timer = 0;
        this._day = null;

        this.actor = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'yz-clock-box',
        });
        this._time = new St.Label({style_class: 'yz-clock'});
        this._date = new St.Label({style_class: 'yz-date'});
        this.actor.add_child(this._time);
        this.actor.add_child(this._date);

        this.resync();
    }

    /** Met à jour tout de suite et recale le minuteur (démarrage, sortie de veille, déverrouillage). */
    resync() {
        if (this._timer) {
            GLib.Source.remove(this._timer);
            this._timer = 0;
        }
        this._tick();
    }

    _tick() {
        const now = GLib.DateTime.new_now_local();
        this._time.text = now.format('%H:%M');

        const day = now.format('%F');
        if (day !== this._day) {
            this._day = day;
            const dow = now.get_day_of_week();
            this._date.text = `${JA_DAYS[dow]} · ${FR_DAYS[dow]} ${now.get_day_of_month()} ${FR_MONTHS[now.get_month()]}`;
            this._onDayChange?.(now);
        }

        // millisecondes jusqu'à la prochaine minute pile (+20 ms de marge)
        const ms = (60 - now.get_second()) * 1000 - Math.floor(now.get_microsecond() / 1000) + 20;
        this._timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._timer = 0;
            this._tick();
            return GLib.SOURCE_REMOVE;
        });
    }

    destroy() {
        if (this._timer) {
            GLib.Source.remove(this._timer);
            this._timer = 0;
        }
        this._onDayChange = null;
        this.actor.destroy();
    }
}
