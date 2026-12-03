// Batterie : proxy D-Bus sur l'appareil d'affichage UPower.
// Aucun sondage : mise à jour uniquement sur g-properties-changed.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';

const UPowerDeviceIface = `
<node>
  <interface name="org.freedesktop.UPower.Device">
    <property name="IsPresent" type="b" access="read"/>
    <property name="Percentage" type="d" access="read"/>
    <property name="State" type="u" access="read"/>
  </interface>
</node>`;
const UPowerDeviceProxy = Gio.DBusProxy.makeProxyWrapper(UPowerDeviceIface);

// https://upower.freedesktop.org/docs/Device.html#Device:State
const STATES = {
    1: 'en charge',
    2: 'sur batterie',
    3: 'vide',
    4: 'chargée',
    5: 'charge en attente',
    6: 'décharge en attente',
};

export class BatteryCard {
    constructor() {
        this.actor = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'yz-card yz-half-card',
            x_expand: true,
        });
        const head = new St.BoxLayout();
        head.add_child(new St.Label({text: 'Batterie', style_class: 'yz-label', x_expand: true}));
        head.add_child(new St.Label({text: '電池', style_class: 'yz-label yz-label-ja'}));
        this._value = new St.Label({text: '—', style_class: 'yz-big-value'});
        this._state = new St.Label({text: '', style_class: 'yz-sub'});
        this.actor.add_child(head);
        this.actor.add_child(this._value);
        this.actor.add_child(this._state);

        this._cancellable = new Gio.Cancellable();
        this._proxy = null;
        this._propsId = 0;
        new UPowerDeviceProxy(Gio.DBus.system, 'org.freedesktop.UPower',
            '/org/freedesktop/UPower/devices/DisplayDevice',
            (proxy, error) => {
                if (error) {
                    if (!error.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        this._state.text = 'UPower indisponible';
                    return;
                }
                this._proxy = proxy;
                this._propsId = proxy.connect('g-properties-changed', () => this._update());
                this._update();
            }, this._cancellable);
    }

    _update() {
        const p = this._proxy;
        if (!p)
            return;
        if (!p.IsPresent) {
            this._value.text = '—';
            this._state.text = 'secteur';
            return;
        }
        this._value.text = `${Math.round(p.Percentage)} %`;
        this._state.text = STATES[p.State] ?? '';
        this._value.style_class = p.State === 1 ? 'yz-big-value yz-accent-lilac' : 'yz-big-value';
    }

    destroy() {
        this._cancellable.cancel();
        if (this._proxy && this._propsId)
            this._proxy.disconnect(this._propsId);
        this._propsId = 0;
        this._proxy = null;
        this.actor.destroy();
    }
}
