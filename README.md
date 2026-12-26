# Ricing Tokyo Night — GNOME / Fedora

Thème Tokyo Night pour GNOME (testé sur Fedora 44 / GNOME 50 et Fedora 45 / GNOME 51), installable sur un autre PC en une commande, **sans sudo**.

## Contenu

| Élément | Détail |
|---|---|
| Thème GTK | adw-gtk3-dark + couleurs Tokyo Night (`config/gtk/gtk.css`) |
| Icônes | Tokyonight-Dark |
| Terminal | kitty (sans barre de titre, onglets, splits), terminal par défaut |
| Prompt | Starship, preset Tokyo Night |
| Éditeur | Neovim (lazy.nvim) : explorateur Neo-tree, onglets bufferline, which-key, Telescope, LSP rust-analyzer + clippy, complétion nvim-cmp, Treesitter, autopairs, gitsigns, lualine (`config/nvim`) |
| fastfetch | logo perso 3 vagues + infos en sections |
| Extensions | Blur my Shell, Just Perfection, Rounded Window Corners, AppIndicator, Clipboard Indicator, [Spotify Controls](https://github.com/Sonath21/spotify-controls) (copie compatible GNOME 51 dans `extensions/`), Vitals, [Claude Usage](https://github.com/BlasterWhite/claude-usage-gnome) |
| Applications | fastfetch, Claude Code, VS Code (archive officielle), Neovim + tree-sitter CLI (archives officielles, SHA256 vérifié), Spotify et Discord (Flatpak) — ignorées si déjà installées |
| Widgets de bureau | [Yozakura Widgets](extensions/yozakura-widgets@perso/README.md) : horloge, kana du jour, météo, batterie, musique (extension perso, pilotée par événements) |
| Fond d'écran | Akihabara (par défaut) ou skyline Tokyo Night générée |
| Divers | Spotify en XWayland (barre de titre GNOME), redimensionnement Super + clic droit |

## Installation sur un autre PC

```bash
git clone <url-de-ton-dépôt> ~/ricing
cd ~/ricing
./install.sh
```

Puis **déconnexion / reconnexion** (obligatoire sous Wayland pour charger les extensions).

Options :

```bash
./install.sh --wallpaper tokyonight   # fond d'écran skyline au lieu d'Akihabara
./install.sh --no-kitty               # garder le terminal actuel
./install.sh --no-spotify-fix         # ne pas toucher à Spotify
./install.sh --no-claude-usage        # sans l'extension Claude Usage
./install.sh --no-yozakura            # sans les widgets de bureau Yozakura
./install.sh --no-nvim                # ni Neovim ni sa config
./install.sh --no-apps                # n'installe aucune application
```

Prérequis : GNOME, `zsh`, `curl`, `git`, `gpg`, `python3`, `unzip`, `flatpak` (présents de base sur Fedora Workstation).
Les applications ne sont pas retirées par `restore.sh`.

## Ce que fait le script

1. **Sauvegarde** l'état actuel dans `~/ricing-backup-<date>/` avec un `restore.sh` pour tout annuler.
2. Télécharge depuis les sources officielles, avec vérification :
   - kitty : signature GPG de l'auteur (empreinte `3CE1 780F 78DD 88DF 4519 4FD7 06BC 317B 515A CE7C`)
   - Starship : somme SHA256
   - extensions : uniquement la version qui déclare **exactement** ta version de GNOME (sinon elle est ignorée, pas d'installation cassée). Même règle pour Yozakura, d'après son `metadata.json`
3. Copie les configs dans `~/.config/`.
4. Ajoute **une seule ligne** à `~/.zshrc` pour charger Starship (le reste de ton `.zshrc` n'est pas touché).
5. Ajoute les raccourcis Super+T / Ctrl+Alt+T **sans écraser** tes raccourcis existants.

## Obsidian (à part, optionnel)

Script séparé de `install.sh` parce qu'il crée un dépôt GitHub et peut demander `sudo` (git, gh, fuse-libs s'ils manquent) :

```bash
./scripts/setup-obsidian.sh                                  # vault ~/Notes, repo GitHub privé "notes"
VAULT_DIR=~/Vault REPO_NAME=vault ./scripts/setup-obsidian.sh
```

- Installe l'AppImage officielle dans `~/.local/opt/obsidian` + entrée de menu + liens `obsidian://`. Relancer = mettre à jour.
- Si le repo GitHub existe déjà (2ᵉ PC), il est cloné dans le vault ; un dossier local existant est d'abord renommé en `.bak-<date>` et ses fichiers absents du repo sont recopiés. Sinon, le vault et le repo privé sont créés via `gh`.
- Ensuite dans Obsidian : ouvrir le dossier comme vault, installer le plugin communautaire **Git** (Vinzent03), sync auto toutes les 10 min, pull au démarrage.

## Annuler

```bash
~/ricing-backup-<date>/restore.sh
```

## Raccourcis kitty

| Raccourci | Action |
|---|---|
| Ctrl+T | nouvel onglet (même dossier) |
| Ctrl+W | fermer l'onglet |
| Ctrl+Shift+Entrée | nouveau split |
| Ctrl+flèches | changer de split |
| Ctrl+Shift+L | changer la disposition |
| Super + glisser | déplacer la fenêtre |
| Super + clic droit | redimensionner |

## Raccourcis Neovim

Leader = **Espace**. Appuie sur Espace et attends : which-key affiche la liste des raccourcis.

| Raccourci | Action |
|---|---|
| Espace e | explorateur de fichiers (`a` créer, `d` supprimer, `r` renommer, `Entrée` ouvrir, `?` aide) |
| Espace f f | chercher un fichier par son nom |
| Espace f g | chercher du texte dans le projet |
| Espace Espace | liste des fichiers ouverts |
| Maj+H / Maj+L | fichier ouvert précédent / suivant |
| Espace x | fermer le fichier |
| Espace w | enregistrer |
| Espace n | nouveau fichier vide |
| Ctrl+h/j/k/l | changer de fenêtre (split) |
| gd / K | aller à la définition / documentation |
| Espace d | voir l'erreur sous le curseur |

## Personnaliser

- **Logo fastfetch** : `python3 config/fastfetch/wave_logo.py ~/.config/fastfetch/logo.txt 34 14` (largeur, hauteur)
- **Couleurs** : palette Tokyo Night — fond `#1a1b26`, texte `#c0caf5`, bleu `#7aa2f7`, violet `#bb9af7`, cyan `#7dcfff`
- **Mettre à jour le dépôt** après une modif sur ce PC :
  ```bash
  cp ~/.config/kitty/kitty.conf config/kitty/
  cp ~/.config/starship.toml config/
  cp ~/.config/fastfetch/{config.jsonc,logo.txt} config/fastfetch/
  rm -rf config/nvim && cp -a ~/.config/nvim config/nvim
  ```

## Notes

- Le shell GNOME (barre du haut, menus) garde le style par défaut : le thème Tokyo Night du shell demande `sassc` (sudo) pour être compilé.
- `wallpapers/akihabara.jpg` est une photo tierce : si le dépôt est **public**, retire-la ou vérifie sa licence.
- **Après une mise à jour de GNOME** (ex. 50 → 51), les extensions qui ne déclarent pas la nouvelle version passent en « OUT OF DATE » et sont désactivées. Relance `./install.sh` pour récupérer les versions compatibles depuis extensions.gnome.org. Pour Yozakura et Claude Usage, ajoute la version dans `shell-version` de leur `metadata.json`, puis déconnecte-toi / reconnecte-toi.
- **Neovim** : `install.sh` remplace `~/.config/nvim` (l'ancienne config va dans la sauvegarde). Au premier lancement, lazy.nvim installe les plugins et nvim-treesitter compile les parsers `rust` et `toml` (il faut un compilateur C, présent si `gcc` est installé).
- **Spotify Controls** : la version officielle (v15) s'arrête à GNOME 50. `extensions/spotify-controls@Sonath21` en est une copie (Athanasios Raptis, GPL-3.0) dont seul le `metadata.json` change, pour déclarer GNOME 51. `install.sh` l'utilise tant qu'extensions.gnome.org ne propose pas de version pour ton GNOME.
- `dconf/vitals.ini` contient un capteur de ventilateur ASUS : sur un autre PC il sera simplement ignoré.
