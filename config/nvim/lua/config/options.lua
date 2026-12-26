-- Touche leader = Espace (à définir avant de charger les plugins)
vim.g.mapleader = " "
vim.g.maplocalleader = " "

local opt = vim.opt
opt.number = true          -- numéros de ligne
opt.cursorline = true      -- surligne la ligne courante
opt.mouse = "a"            -- souris partout
opt.clipboard = "unnamedplus" -- copier/coller avec le presse-papiers du système
opt.ignorecase = true      -- recherche insensible à la casse...
opt.smartcase = true       -- ...sauf si on tape une majuscule
opt.expandtab = true       -- espaces au lieu de tabulations
opt.shiftwidth = 4
opt.tabstop = 4
opt.splitright = true      -- nouveaux splits à droite / en bas
opt.splitbelow = true
opt.signcolumn = "yes"     -- colonne fixe pour git et les erreurs (le texte ne bouge plus)
opt.scrolloff = 8          -- garde 8 lignes visibles autour du curseur
opt.undofile = true        -- historique d'annulation conservé après fermeture
opt.confirm = true         -- demande au lieu de refuser de quitter un fichier modifié

local map = vim.keymap.set
-- Fichiers
map("n", "<leader>w", "<cmd>write<cr>", { desc = "Enregistrer" })
map("n", "<leader>q", "<cmd>quit<cr>", { desc = "Quitter la fenêtre" })
map("n", "<leader>n", "<cmd>enew<cr>", { desc = "Nouveau fichier vide" })
-- Fichiers ouverts (buffers)
map("n", "<S-l>", "<cmd>bnext<cr>", { desc = "Fichier ouvert suivant" })
map("n", "<S-h>", "<cmd>bprevious<cr>", { desc = "Fichier ouvert précédent" })
map("n", "<leader>x", "<cmd>bdelete<cr>", { desc = "Fermer le fichier" })
-- Fenêtres (splits)
map("n", "<C-h>", "<C-w>h", { desc = "Fenêtre de gauche" })
map("n", "<C-j>", "<C-w>j", { desc = "Fenêtre du bas" })
map("n", "<C-k>", "<C-w>k", { desc = "Fenêtre du haut" })
map("n", "<C-l>", "<C-w>l", { desc = "Fenêtre de droite" })
-- Échap efface le surlignage de recherche
map("n", "<Esc>", "<cmd>nohlsearch<cr>")
-- Code (LSP) : les défauts de Neovim existent déjà (K, grn, gra, grr), on ajoute gd
map("n", "gd", vim.lsp.buf.definition, { desc = "Aller à la définition" })
map("n", "<leader>d", vim.diagnostic.open_float, { desc = "Voir l'erreur sous le curseur" })
