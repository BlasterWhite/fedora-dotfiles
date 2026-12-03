// Météo : Open-Meteo (sans clé) via libsoup 3.
// Une requête toutes les 30 min au plus. Minuteur coupé quand la session est
// verrouillée ou sans réseau ; au retour, une seule requête si la donnée est périmée.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';
import St from 'gi://St';

const INTERVAL_S = 30 * 60;

// Gardé au niveau du module : GNOME désactive puis réactive les extensions à chaque
// verrouillage ; ce cache évite une nouvelle requête à chaque déverrouillage.
const cache = {time: 0, key: '', temp: '—', kanji: '', desc: ''};

// Codes météo WMO -> [kanji, description]
function describe(code) {
    if (code <= 1) return ['晴', code === 0 ? 'ciel clair' : 'peu nuageux'];
    if (code <= 3) return ['曇', code === 2 ? 'éclaircies' : 'couvert'];
    if (code === 45 || code === 48) return ['霧', 'brouillard'];
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return ['雨', code <= 57 ? 'bruine' : 'pluie'];
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['雪', 'neige'];
    if (code >= 95) return ['雷', 'orage'];
    return ['空', ''];
}

export class WeatherCard {
    constructor(settings) {
        this._settings = settings;
        this._timer = 0;
        this._lastFetch = 0;   // secondes monotones de la dernière requête lancée
        this._active = true;
        this._busy = false;
        this._cancellable = new Gio.Cancellable();
        this._session = new Soup.Session({timeout: 20, user_agent: 'yozakura-widgets'});
        this._network = Gio.NetworkMonitor.get_default();

        this.actor = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'yz-card yz-half-card',
            x_expand: true,
        });
        const head = new St.BoxLayout();
        this._place = new St.Label({style_class: 'yz-label', x_expand: true});
        head.add_child(this._place);
        head.add_child(new St.Label({text: '天気', style_class: 'yz-label yz-label-ja'}));
        const row = new St.BoxLayout({style_class: 'yz-weather-row'});
        this._temp = new St.Label({text: '—', style_class: 'yz-big-value', y_align: Clutter.ActorAlign.CENTER});
        this._kanji = new St.Label({text: '', style_class: 'yz-weather-kanji', y_align: Clutter.ActorAlign.CENTER});
        row.add_child(this._temp);
        row.add_child(this._kanji);
        this._desc = new St.Label({text: '', style_class: 'yz-sub'});
        this.actor.add_child(head);
        this.actor.add_child(row);
        this.actor.add_child(this._desc);
        this._updatePlace();
        if (cache.key === this._locationKey()) {
            this._lastFetch = cache.time;
            this._temp.text = cache.temp;
            this._kanji.text = cache.kanji;
            this._desc.text = cache.desc;
        }

        this._netId = this._network.connect('network-changed', () => this._schedule());
        this._settingsId = settings.connect('changed', (_s, key) => {
            if (key === 'location-name')
                this._updatePlace();
            if (key === 'latitude' || key === 'longitude') {
                this._lastFetch = 0;
                this._schedule();
            }
        });
        this._schedule();
    }

    _locationKey() {
        return `${this._settings.get_double('latitude')},${this._settings.get_double('longitude')}`;
    }

    _updatePlace() {
        this._place.text = `Météo · ${this._settings.get_string('location-name')}`;
    }

    /** Appelé par l'extension : false quand la session est verrouillée. */
    setActive(active) {
        if (this._active === active)
            return;
        this._active = active;
        this._schedule();
    }

    // Seul point qui décide quand interroger l'API.
    _schedule() {
        if (this._timer) {
            GLib.Source.remove(this._timer);
            this._timer = 0;
        }
        if (!this._active || !this._network.network_available)
            return;
        const age = GLib.get_monotonic_time() / 1e6 - this._lastFetch;
        if (this._lastFetch === 0 || age >= INTERVAL_S) {
            this._fetch();
            return;
        }
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_LOW, Math.ceil(INTERVAL_S - age), () => {
            this._timer = 0;
            this._fetch();
            return GLib.SOURCE_REMOVE;
        });
    }

    _fetch() {
        if (this._busy)
            return;
        this._busy = true;
        this._lastFetch = cache.time = GLib.get_monotonic_time() / 1e6;
        cache.key = this._locationKey();
        const lat = this._settings.get_double('latitude').toFixed(4);
        const lon = this._settings.get_double('longitude').toFixed(4);
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
            '&current=temperature_2m,weather_code&timezone=auto';
        const msg = Soup.Message.new('GET', url);
        this._session.send_and_read_async(msg, GLib.PRIORITY_LOW, this._cancellable, (session, res) => {
            this._busy = false;
            try {
                const bytes = session.send_and_read_finish(res);
                if (msg.get_status() !== Soup.Status.OK)
                    throw new Error(`HTTP ${msg.get_status()}`);
                const data = JSON.parse(new TextDecoder().decode(bytes.get_data()));
                const {temperature_2m: t, weather_code: code} = data.current;
                const [kanji, desc] = describe(code);
                this._temp.text = `${Math.round(t)}°`;
                this._kanji.text = kanji;
                this._desc.text = desc;
                Object.assign(cache, {temp: this._temp.text, kanji, desc});
            } catch (e) {
                if (e instanceof GLib.Error && e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                    return;
                this._desc.text = 'indisponible';
            }
            this._schedule(); // prochaine requête dans 30 min
        });
    }

    destroy() {
        this._cancellable.cancel();
        if (this._timer)
            GLib.Source.remove(this._timer);
        this._timer = 0;
        this._network.disconnect(this._netId);
        this._settings.disconnect(this._settingsId);
        this._session.abort();
        this._session = null;
        this._settings = null;
        this.actor.destroy();
    }
}
