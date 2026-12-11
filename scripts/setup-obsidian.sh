#!/usr/bin/env bash
# setup-obsidian.sh — Obsidian (AppImage) sur Fedora + vault versionné sur GitHub (repo privé)
#
# Usage :
#   (depuis le dépôt ricing)
#   ./scripts/setup-obsidian.sh                         # vault dans ~/Notes, repo GitHub "notes"
#   VAULT_DIR=~/Vault REPO_NAME=vault ./scripts/setup-obsidian.sh
#
# Relancer le script = mettre à jour l'AppImage. Il ne touche pas aux notes existantes.

set -euo pipefail

VAULT_DIR="${VAULT_DIR:-$HOME/Notes}"
REPO_NAME="${REPO_NAME:-notes}"
INSTALL_DIR="${INSTALL_DIR:-$HOME/.local/opt/obsidian}"
APPIMAGE="$INSTALL_DIR/Obsidian.AppImage"
DESKTOP_FILE="$HOME/.local/share/applications/obsidian.desktop"
ICON_FILE="$HOME/.local/share/icons/hicolor/512x512/apps/obsidian.png"

info() { printf '\033[1;35m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[!]\033[0m %s\n' "$*" >&2; }

# ---------------------------------------------------------------------------
# 1. Dépendances (git, gh, FUSE 2 pour l'AppImage)
# ---------------------------------------------------------------------------
if [[ "${SKIP_DNF:-0}" != 1 ]]; then
  missing=()
  command -v git  >/dev/null || missing+=(git)
  command -v gh   >/dev/null || missing+=(gh)
  rpm -q fuse-libs >/dev/null 2>&1 || missing+=(fuse-libs)
  if ((${#missing[@]})); then
    info "Installation de : ${missing[*]}"
    sudo dnf install -y "${missing[@]}"
  fi
fi

# ---------------------------------------------------------------------------
# 2. Obsidian AppImage (dernière release officielle)
# ---------------------------------------------------------------------------
if [[ "${SKIP_APP:-0}" != 1 ]]; then
  arch="$(uname -m)"
  info "Recherche de la dernière version d'Obsidian ($arch)…"
  url="$(curl -fsSL https://api.github.com/repos/obsidianmd/obsidian-releases/releases/latest \
    | ARCH="$arch" python3 -I -c '
import sys, json, os
arm = os.environ["ARCH"] in ("aarch64", "arm64")
for a in json.load(sys.stdin)["assets"]:
    n = a["name"]
    if n.endswith(".AppImage") and (("arm64" in n) == arm):
        print(a["browser_download_url"]); break
')"
  [[ -n "$url" ]] || { warn "AppImage introuvable dans la release."; exit 1; }

  mkdir -p "$INSTALL_DIR"
  info "Téléchargement : ${url##*/}"
  curl -fL --progress-bar -o "$APPIMAGE.tmp" "$url"
  chmod +x "$APPIMAGE.tmp"
  mv -f "$APPIMAGE.tmp" "$APPIMAGE"

  # Icône (extraite de l'AppImage, pas besoin de FUSE pour ça)
  tmp="$(mktemp -d)"
  # (obsidian.png à la racine est un lien symbolique : on extrait la vraie cible)
  icon_in_app="usr/share/icons/hicolor/512x512/apps/obsidian.png"
  (cd "$tmp" && "$APPIMAGE" --appimage-extract "$icon_in_app" >/dev/null 2>&1) || true
  if [[ -f "$tmp/squashfs-root/$icon_in_app" ]]; then
    mkdir -p "$(dirname "$ICON_FILE")"
    cp -f "$tmp/squashfs-root/$icon_in_app" "$ICON_FILE"
    gtk-update-icon-cache -q "$HOME/.local/share/icons/hicolor" 2>/dev/null || true
  else
    warn "Icône introuvable dans l'AppImage (l'appli marche quand même)."
  fi
  rm -rf "$tmp"

  # Entrée de menu + gestion des liens obsidian://
  mkdir -p "$(dirname "$DESKTOP_FILE")"
  cat >"$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Name=Obsidian
Comment=Notes en Markdown
Exec="$APPIMAGE" %U
Icon=obsidian
Terminal=false
Categories=Office;TextEditor;
MimeType=x-scheme-handler/obsidian;
StartupWMClass=obsidian
EOF
  update-desktop-database "$HOME/.local/share/applications" >/dev/null 2>&1 || true
  xdg-mime default obsidian.desktop x-scheme-handler/obsidian >/dev/null 2>&1 || true
  info "Obsidian installé : $APPIMAGE"
fi

# ---------------------------------------------------------------------------
# 3. Connexion GitHub + détection d'un repo existant
# ---------------------------------------------------------------------------
has_origin() { [[ -d "$VAULT_DIR/.git" ]] && git -C "$VAULT_DIR" remote get-url origin >/dev/null 2>&1; }

repo_exists=0
if ! has_origin && command -v gh >/dev/null; then
  if ! gh auth status >/dev/null 2>&1; then
    info "Connexion à GitHub (navigateur)…"
    gh auth login --hostname github.com --git-protocol https --web
  fi
  gh auth setup-git   # git utilise gh comme credential helper -> pas de mot de passe à taper
  if gh repo view "$REPO_NAME" >/dev/null 2>&1; then repo_exists=1; fi
fi

# ---------------------------------------------------------------------------
# 4. Vault : remote déjà là, clone du repo existant, ou création
# ---------------------------------------------------------------------------
if has_origin; then
  info "Remote déjà configuré : $(git -C "$VAULT_DIR" remote get-url origin)"
elif ((repo_exists)); then
  info "Le repo '$REPO_NAME' existe déjà : clonage dans $VAULT_DIR"
  mkdir -p "$(dirname "$VAULT_DIR")"
  clone="$(mktemp -d "$VAULT_DIR.clone.XXXXXX")"
  gh repo clone "$REPO_NAME" "$clone" || { rm -rf "$clone"; exit 1; }

  backup=""
  if [[ -d "$VAULT_DIR" ]]; then
    backup="$VAULT_DIR.bak-$(date +%Y%m%d-%H%M%S)"
    mv "$VAULT_DIR" "$backup"
  fi
  mv "$clone" "$VAULT_DIR"
  chmod 755 "$VAULT_DIR"   # mktemp crée le dossier en 700

  if [[ -n "$backup" ]]; then
    # Reprend les fichiers locaux absents du repo ; en cas de doublon, le repo gagne
    (
      cd "$backup"
      find . -path ./.git -prune -o \( -type f -o -type l \) -print0 |
        while IFS= read -r -d '' f; do
          [[ -e "$VAULT_DIR/$f" || -L "$VAULT_DIR/$f" ]] || cp -a --parents "$f" "$VAULT_DIR/"
        done
    )
    warn "Ancien dossier conservé dans $backup (supprime-le après vérification)."
  fi
else
  mkdir -p "$VAULT_DIR"
  cd "$VAULT_DIR"

  if [[ ! -f .gitignore ]]; then
    cat > .gitignore <<'EOF'
# État local de l'interface Obsidian (change à chaque clic -> conflits entre machines)
.obsidian/workspace.json
.obsidian/workspace-mobile.json
.obsidian/cache

# Corbeille Obsidian
.trash/

# Fichiers système
.DS_Store
Thumbs.db
EOF
  fi

  if [[ ! -d .git ]]; then
    info "Initialisation du dépôt git dans $VAULT_DIR"
    git init -q -b main
  fi

  if ! git config user.email >/dev/null; then
    warn "git user.email n'est pas configuré. Lance :"
    warn "  git config --global user.name  \"Ton Nom\""
    warn "  git config --global user.email \"toi@exemple.com\""
    warn "puis relance ce script."
    exit 1
  fi

  [[ -f README.md ]] || printf '# Notes\n\nVault Obsidian, synchronisé avec le plugin Git.\n' > README.md

  git add -A
  if ! git diff --cached --quiet || ! git rev-parse -q --verify HEAD >/dev/null; then
    git commit -q -m "vault: commit initial" && info "Commit initial créé"
  fi

  if command -v gh >/dev/null; then
    info "Création du repo privé '$REPO_NAME' et premier push…"
    gh repo create "$REPO_NAME" --private --source . --remote origin --push
  else
    warn "gh absent : crée un repo privé à la main puis :"
    warn "  git remote add origin git@github.com:<toi>/$REPO_NAME.git && git push -u origin main"
  fi
fi

echo
info "C'est prêt."
cat <<EOF
  1. Lance Obsidian (menu des applis) -> "Ouvrir un dossier comme vault" -> $VAULT_DIR
  2. Paramètres -> Plugins communautaires -> Activer -> Parcourir -> "Git" (Vinzent03) -> Installer + Activer
  3. Réglages du plugin Git :
       - Auto commit-and-sync interval : 10 (minutes)
       - Pull on startup : ON
       - Push on commit-and-sync : ON
EOF
