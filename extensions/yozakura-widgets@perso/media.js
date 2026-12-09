// Lecteur de musique : MPRIS via D-Bus.
// - NameOwnerChanged (filtré sur l'espace de noms org.mpris.MediaPlayer2) pour voir
//   les lecteurs apparaître / disparaître ;
// - g-properties-changed de chaque lecteur pour le titre et l'état.
// Un seul ListNames au démarrage, ensuite uniquement des signaux.
// Clic sur la carte : ouvre ou ramène au premier plan l'application de musique
// (réglage music-app). Le bouton lit / met en pause, ou lance l'application si
// aucun lecteur ne tourne. Rien n'est lancé en dehors d'un clic.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

const MPRIS_PREFIX = 'org.mpris.MediaPlayer2.';
const MPRIS_PATH = '/org/mpris/MediaPlayer2';

const PlayerIface = `
<node>
  <interface name="org.mpris.MediaPlayer2.Player">
    <method name="PlayPause"/>
    <property name="PlaybackStatus" type="s" access="read"/>
    <property name="Metadata" type="a{sv}" access="read"/>
    <property name="CanPause" type="b" access="read"/>
    <property name="CanPlay" type="b" access="read"/>
  </interface>
</node>`;
const PlayerProxy = Gio.DBusProxy.makeProxyWrapper(PlayerIface);

export class MediaCard {
    constructor(settings) {
        this._settings = settings;
        this._players = new Map(); // nom de bus -> {proxy, id, stamp}
        this._current = null;
        this._stamp = 0;
        this._cancellable = new Gio.Cancellable();

        this.actor = new St.BoxLayout({
            style_class: 'yz-card yz-media-card',
            reactive: true,
            track_hover: true,
        });
        // GNOME 50 : les gestes remplacent ClickAction. Le geste du bouton lecture/pause,
        // plus profond, l'emporte : un clic sur le bouton ne déclenche pas celui-ci.
        this._click = new Clutter.ClickGesture();
        this._click.connect('recognize', () => this._openApp());
        this.actor.add_action(this._click);
        const text = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        const head = new St.BoxLayout();
        head.add_child(new St.Label({text: 'Musique', style_class: 'yz-label', x_expand: true}));
        head.add_child(new St.Label({text: '音楽', style_class: 'yz-label yz-label-ja'}));
        this._title = new St.Label({text: 'Rien en lecture', style_class: 'yz-media-title'});
        this._artist = new St.Label({text: '', style_class: 'yz-sub'});
        for (const l of [this._title, this._artist])
            l.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        text.add_child(head);
        text.add_child(this._title);
        text.add_child(this._artist);

        this._icon = new St.Icon({icon_name: 'media-playback-start-symbolic', style_class: 'yz-play-icon'});
        this._button = new St.Button({
            style_class: 'yz-play-button',
            child: this._icon,
            can_focus: false,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._button.connect('clicked', () => {
            if (this._current)
                this._current.proxy.PlayPauseAsync().catch(() => {});
            else
                this._openApp();
        });

        this.actor.add_child(text);
        this.actor.add_child(this._button);

        const bus = Gio.DBus.session;
        this._ownerSub = bus.signal_subscribe('org.freedesktop.DBus', 'org.freedesktop.DBus',
            'NameOwnerChanged', '/org/freedesktop/DBus', 'org.mpris.MediaPlayer2',
            Gio.DBusSignalFlags.MATCH_ARG0_NAMESPACE,
            (_c, _s, _p, _i, _sig, params) => {
                const [name, , newOwner] = params.deepUnpack();
                if (newOwner)
                    this._addPlayer(name);
                else
                    this._removePlayer(name);
            });

        bus.call('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus',
            'ListNames', null, new GLib.VariantType('(as)'), Gio.DBusCallFlags.NONE, -1,
            this._cancellable, (conn, res) => {
                try {
                    const [names] = conn.call_finish(res).deepUnpack();
                    names.filter(n => n.startsWith(MPRIS_PREFIX)).forEach(n => this._addPlayer(n));
                } catch (_e) {
                    // annulé ou bus indisponible : les signaux prendront le relais
                }
            });
    }

    // Lance l'application, ou affiche ses fenêtres si elle tourne déjà
    _openApp() {
        const id = this._settings.get_string('music-app');
        const app = Shell.AppSystem.get_default().lookup_app(id);
        if (app)
            app.activate();
        else
            this._artist.text = `${id} introuvable`;
    }

    _addPlayer(name) {
        if (this._players.has(name))
            return;
        const entry = {proxy: null, id: 0, stamp: 0};
        this._players.set(name, entry);
        new PlayerProxy(Gio.DBus.session, name, MPRIS_PATH, (proxy, error) => {
            if (error || this._players.get(name) !== entry)
                return;
            entry.proxy = proxy;
            entry.id = proxy.connect('g-properties-changed', () => {
                entry.stamp = ++this._stamp;
                this._refresh();
            });
            entry.stamp = ++this._stamp;
            this._refresh();
        }, this._cancellable, Gio.DBusProxyFlags.DO_NOT_AUTO_START);
    }

    _removePlayer(name) {
        const entry = this._players.get(name);
        if (!entry)
            return;
        if (entry.proxy && entry.id)
            entry.proxy.disconnect(entry.id);
        this._players.delete(name);
        this._refresh();
    }

    // Lecteur affiché : celui qui joue, sinon le dernier qui a changé d'état.
    _refresh() {
        let best = null;
        for (const e of this._players.values()) {
            if (!e.proxy)
                continue;
            const playing = e.proxy.PlaybackStatus === 'Playing';
            if (!best || (playing && !best.playing) || (playing === best.playing && e.stamp > best.e.stamp))
                best = {e, playing};
        }
        this._current = best?.e ?? null;

        if (!this._current) {
            this._title.text = 'Rien en lecture';
            this._artist.text = 'Cliquer pour ouvrir';
            this._icon.icon_name = 'media-playback-start-symbolic';
            return;
        }
        const p = this._current.proxy;
        const meta = p.get_cached_property('Metadata')?.recursiveUnpack() ?? {};
        const artist = meta['xesam:artist'];
        this._title.text = meta['xesam:title'] || 'Sans titre';
        this._artist.text = Array.isArray(artist) ? artist.join(', ') : (artist ?? '');
        this._icon.icon_name = best.playing ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
    }

    destroy() {
        this._cancellable.cancel();
        Gio.DBus.session.signal_unsubscribe(this._ownerSub);
        for (const e of this._players.values()) {
            if (e.proxy && e.id)
                e.proxy.disconnect(e.id);
        }
        this._players.clear();
        this._current = null;
        this._settings = null;
        this.actor.destroy();
    }
}
