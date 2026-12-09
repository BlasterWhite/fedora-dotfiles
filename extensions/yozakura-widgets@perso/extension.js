// Yozakura Widgets — colonne de widgets de bureau pour GNOME Shell 50.
//
// La colonne est un simple acteur St dans le groupe des fenêtres : ce n'est pas une
// fenêtre, elle n'apparaît donc ni dans Alt+Tab ni dans le dock. Elle est placée juste
// au-dessus de la fenêtre « bureau » (vidéo Hidamari) ou du fond d'écran, et sous toutes
// les autres fenêtres. Tout est piloté par événements ; voir chaque module.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {BatteryCard} from './battery.js';
import {Clock} from './clock.js';
import {KanaCard} from './kana.js';
import {MediaCard} from './media.js';
import {WeatherCard} from './weather.js';

// Écran de référence des réglages x / y / width / height
const REF_WIDTH = 1920;
const REF_HEIGHT = 1080;

export default class YozakuraWidgets extends Extension {
    enable() {
        this._settings = this.getSettings();

        this._column = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'yz-column',
        });

        this._kana = new KanaCard();
        this._clock = new Clock(date => this._kana.setDate(date));
        this._weather = new WeatherCard(this._settings);
        this._battery = new BatteryCard();
        this._media = new MediaCard(this._settings);

        const stack = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'yz-stack',
            y_expand: true,
            y_align: Clutter.ActorAlign.END,
        });
        const halves = new St.BoxLayout({style_class: 'yz-halves'});
        halves.add_child(this._weather.actor);
        halves.add_child(this._battery.actor);
        stack.add_child(this._kana.actor);
        stack.add_child(halves);
        stack.add_child(this._media.actor);

        this._column.add_child(this._clock.actor);
        this._column.add_child(stack);
        // La colonne est dessinée une fois dans une texture, puis réutilisée telle quelle :
        // elle n'est recalculée que si son contenu change (≈ 1 fois / min). Sans ça, chaque
        // image d'une fenêtre animée par-dessus (terminal, vidéo…) redessinait tous les
        // textes, ombres et bordures : +4 points de CPU mesurés contre +0,5 avec le cache.
        this._column.set_offscreen_redirect(Clutter.OffscreenRedirect.ALWAYS);
        global.window_group.add_child(this._column);

        // Placement dans la pile : refait seulement quand Mutter réordonne les fenêtres
        global.display.connectObject('restacked', () => this._restack(), this);
        // Géométrie : changement d'écran, d'échelle ou de réglage
        Main.layoutManager.connectObject('monitors-changed', () => this._relayout(), this);
        St.ThemeContext.get_for_stage(global.stage)
            .connectObject('notify::scale-factor', () => this._relayout(), this);
        this._settings.connectObject('changed', (_s, key) => {
            if (['x', 'y', 'width', 'height'].includes(key))
                this._relayout();
        }, this);
        // Verrouillage : coupe la météo ; au déverrouillage, recale l'horloge
        Main.sessionMode.connectObject('updated', () => this._onSessionModeChanged(), this);
        // Sortie de veille : les minuteurs GLib sont en temps monotone, on recale l'horloge
        this._sleepSub = Gio.DBus.system.signal_subscribe('org.freedesktop.login1',
            'org.freedesktop.login1.Manager', 'PrepareForSleep', '/org/freedesktop/login1',
            null, Gio.DBusSignalFlags.NONE, (_c, _s, _p, _i, _sig, params) => {
                const [goingToSleep] = params.deepUnpack();
                if (!goingToSleep)
                    this._clock.resync();
            });

        this._relayout();
        this._restack();
        this._onSessionModeChanged();
    }

    disable() {
        // GNOME appelle aussi disable() au verrouillage de l'écran : tout est libéré,
        // aucun minuteur ne tourne pendant que la session est verrouillée.
        if (this._sleepSub) {
            Gio.DBus.system.signal_unsubscribe(this._sleepSub);
            this._sleepSub = 0;
        }
        global.display.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        St.ThemeContext.get_for_stage(global.stage).disconnectObject(this);
        Main.sessionMode.disconnectObject(this);
        this._settings?.disconnectObject(this);

        for (const w of [this._clock, this._kana, this._weather, this._battery, this._media])
            w?.destroy();
        this._clock = this._kana = this._weather = this._battery = this._media = null;

        this._column?.destroy();
        this._column = null;
        this._settings = null;
    }

    _onSessionModeChanged() {
        const locked = Main.sessionMode.isLocked;
        this._weather.setActive(!locked);
        if (!locked && this._wasLocked)
            this._clock.resync();
        this._wasLocked = locked;
    }

    _relayout() {
        const m = Main.layoutManager.primaryMonitor;
        if (!m)
            return;
        const scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        // pixels de scène par pixel de référence (1 sur un écran 1920×1080 à 100 %)
        const f = Math.min(m.width / (REF_WIDTH * scale), m.height / (REF_HEIGHT * scale)) * scale;
        const s = this._settings;
        this._column.set_position(
            m.x + Math.round(s.get_int('x') * f),
            m.y + Math.round(s.get_int('y') * f));
        this._column.set_size(
            Math.round(s.get_int('width') * f),
            Math.round(s.get_int('height') * f));
    }

    _restack() {
        const group = global.window_group;
        // ancre = la plus haute fenêtre de type « bureau » (Hidamari), sinon le fond d'écran
        let anchor = Main.layoutManager._backgroundGroup;
        for (const actor of global.get_window_actors()) {
            if (actor.get_parent() === group &&
                actor.meta_window?.get_window_type() === Meta.WindowType.DESKTOP)
                anchor = actor;
        }
        if (anchor?.get_parent() !== group)
            anchor = null;
        if (anchor) {
            if (this._column.get_previous_sibling() !== anchor)
                group.set_child_above_sibling(this._column, anchor);
        } else if (group.get_first_child() !== this._column) {
            group.set_child_below_sibling(this._column, null);
        }
    }
}
