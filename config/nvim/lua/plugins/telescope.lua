-- Recherche floue : fichiers, texte, fichiers ouverts…
return {
  {
    "nvim-telescope/telescope.nvim",
    dependencies = { "nvim-lua/plenary.nvim" },
    cmd = "Telescope",
    keys = {
      { "<leader>ff", "<cmd>Telescope find_files<cr>", desc = "Chercher un fichier" },
      { "<leader>fg", "<cmd>Telescope live_grep<cr>", desc = "Chercher du texte dans le projet" },
      { "<leader>fb", "<cmd>Telescope buffers<cr>", desc = "Fichiers ouverts" },
      { "<leader>fr", "<cmd>Telescope oldfiles<cr>", desc = "Fichiers récents" },
      { "<leader>fh", "<cmd>Telescope help_tags<cr>", desc = "Chercher dans l'aide" },
      { "<leader><leader>", "<cmd>Telescope buffers<cr>", desc = "Fichiers ouverts" },
    },
    config = true,
  },
}
