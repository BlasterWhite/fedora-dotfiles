# Yozakura Widgets

Colonne de widgets de bureau pour GNOME Shell 50 et 51 (Wayland) : horloge, date japonais / français, kana du jour, météo, batterie et lecteur de musique.

La colonne est un acteur de GNOME Shell, pas une fenêtre. Elle reste sous toutes les fenêtres, juste au-dessus du fond d'écran ou de la vidéo Hidamari, et n'apparaît ni dans Alt+Tab ni dans le dock.

## Ce qui consomme quoi

| Widget | Mise à jour | Coût au repos |
|---|---|---|
| Horloge, date | minuteur GLib recalé sur chaque début de minute | 1 réveil / min |
| Kana du jour | au changement de date | 1 fois / jour |
| Batterie | signal UPower `PropertiesChanged` (D-Bus système) | aucun |
| Musique | signaux MPRIS `NameOwnerChanged` / `PropertiesChanged` | aucun |
| Météo | Open-Meteo, libsoup 3 | 1 requête / 30 min au plus |

- Aucun processus lancé, aucun script périodique.
- Rendu mis en cache (*offscreen redirect*) : la colonne est dessinée une fois dans une texture et réutilisée, même quand une fenêtre animée passe par-dessus. Sans ce cache : +4 points de CPU mesurés sous une zone redessinée à 60 i/s ; avec : +0,5.
- Écran verrouillé : GNOME désactive l'extension, tout est libéré. La dernière météo est gardée en mémoire : le déverrouillage ne déclenche une requête que si elle date de plus de 30 min.
- Sans réseau, aucune requête. Le retour du réseau en déclenche une seulement si la donnée est périmée.

## Installation

Avec `../../install.sh` (option `--no-yozakura` pour l'ignorer), ou à la main :

```bash
glib-compile-schemas schemas
ln -sfn "$PWD" ~/.local/share/gnome-shell/extensions/yozakura-widgets@perso
# déconnexion / reconnexion (Wayland), puis :
gnome-extensions enable yozakura-widgets@perso
```

Polices nécessaires : **Zen Kaku Gothic New** (Light) et **Shippori Mincho**, installées par `install.sh`.

## Déplacer ou redimensionner

Les valeurs sont en pixels d'un écran de référence 1920×1080. L'extension les convertit selon la résolution et l'échelle réelles. Elles s'appliquent **immédiatement**, sans redémarrer la session.

```bash
S="gsettings --schemadir $HOME/.local/share/gnome-shell/extensions/yozakura-widgets@perso/schemas"
$S set org.gnome.shell.extensions.yozakura-widgets x 112        # gauche
$S set org.gnome.shell.extensions.yozakura-widgets y 104        # haut
$S set org.gnome.shell.extensions.yozakura-widgets width 420
$S set org.gnome.shell.extensions.yozakura-widgets height 880   # bas = y + height
# colonne à droite de l'écran :
$S set org.gnome.shell.extensions.yozakura-widgets x 1388
# revenir aux valeurs par défaut :
$S reset-recursively org.gnome.shell.extensions.yozakura-widgets
```

## Carte musique

- **Clic sur la carte** : ouvre Spotify, ou le ramène au premier plan s'il tourne déjà.
- **Bouton** : lecture / pause du lecteur affiché ; s'il n'y en a aucun, lance Spotify.

Autre application (nom de son fichier `.desktop`) :

```bash
$S set org.gnome.shell.extensions.yozakura-widgets music-app 'org.gnome.Rhythmbox3.desktop'
```

## Changer de ville

```bash
$S set org.gnome.shell.extensions.yozakura-widgets latitude 35.6895
$S set org.gnome.shell.extensions.yozakura-widgets longitude 139.6917
$S set org.gnome.shell.extensions.yozakura-widgets location-name 'Tokyo'
```

## Désactiver / désinstaller

```bash
gnome-extensions disable yozakura-widgets@perso          # désactiver (réactivable avec enable)
rm ~/.local/share/gnome-shell/extensions/yozakura-widgets@perso   # supprime le lien, pas le dépôt
dconf reset -f /org/gnome/shell/extensions/yozakura-widgets/      # efface les réglages
```

Polices (facultatif) : `rm -r ~/.local/share/fonts/{shippori-mincho,zen-kaku-gothic-new} && fc-cache -f`.

## Modifier le code

Sous Wayland, GNOME Shell garde les modules JS en mémoire. Après une modification de `*.js`, il faut se déconnecter puis se reconnecter. Une modification de `stylesheet.css` est prise en compte par `gnome-extensions disable` puis `enable`.
