return {
  -- Affiche les raccourcis disponibles quand on commence une combinaison (ex. Espace)
  {
    "folke/which-key.nvim",
    event = "VeryLazy",
    opts = {
      spec = {
        { "<leader>f", group = "Chercher" },
      },
    },
  },

  -- Explorateur de fichiers en barre latérale
  {
    "nvim-neo-tree/neo-tree.nvim",
    branch = "v3.x",
    dependencies = {
      "nvim-lua/plenary.nvim",
      "MunifTanjim/nui.nvim",
      "nvim-tree/nvim-web-devicons",
    },
    cmd = "Neotree",
    keys = {
      { "<leader>e", "<cmd>Neotree toggle reveal<cr>", desc = "Explorateur de fichiers" },
    },
    opts = {
      close_if_last_window = true,
      filesystem = {
        follow_current_file = { enabled = true },
        use_libuv_file_watcher = true, -- se met à jour quand des fichiers changent
        filtered_items = { visible = true, hide_dotfiles = false }, -- affiche les fichiers cachés (grisés)
      },
    },
  },

  -- Onglets en haut pour les fichiers ouverts
  {
    "akinsho/bufferline.nvim",
    version = "*",
    dependencies = { "nvim-tree/nvim-web-devicons" },
    event = "VeryLazy",
    opts = {
      options = {
        diagnostics = "nvim_lsp",
        offsets = { { filetype = "neo-tree", text = "Fichiers", separator = true } },
      },
    },
  },

  -- Ferme automatiquement les parenthèses, crochets et guillemets
  {
    "windwp/nvim-autopairs",
    event = "InsertEnter",
    config = true,
  },
}
