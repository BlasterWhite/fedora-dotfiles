return {
  -- LSP : API native de Neovim 0.11+ (vim.lsp.config / vim.lsp.enable).
  -- nvim-lspconfig ne sert plus qu'à fournir les configs par défaut des serveurs.
  {
    "neovim/nvim-lspconfig",
    dependencies = {
      "williamboman/mason.nvim",
      "williamboman/mason-lspconfig.nvim",
      "hrsh7th/cmp-nvim-lsp",
    },
    lazy = false,
    opts = {
      servers = {
        rust_analyzer = {
          settings = {
            ["rust-analyzer"] = {
              cargo = { allFeatures = true },
              -- clippy à la sauvegarde (checkOnSave est désormais un simple booléen)
              checkOnSave = true,
              check = { command = "clippy" },
            },
          },
        },
      },
    },
    config = function(_, opts)
      require("mason").setup()

      -- capacités de complétion de nvim-cmp pour tous les serveurs
      vim.lsp.config("*", {
        capabilities = require("cmp_nvim_lsp").default_capabilities(),
      })
      for server, server_opts in pairs(opts.servers) do
        vim.lsp.config(server, server_opts)
      end

      -- mason-lspconfig installe les serveurs manquants et les active (vim.lsp.enable)
      require("mason-lspconfig").setup({
        ensure_installed = vim.tbl_keys(opts.servers),
      })
    end,
  },

  -- Completion (LSP only, no AI)
  {
    "hrsh7th/nvim-cmp",
    dependencies = {
      "hrsh7th/cmp-nvim-lsp",
      "hrsh7th/cmp-path",
      "L3MON4D3/LuaSnip",
    },
    config = function()
      local cmp = require("cmp")

      cmp.setup({
        snippet = {
          expand = function(args)
            require("luasnip").lsp_expand(args.body)
          end,
        },
        mapping = cmp.mapping.preset.insert({
          ["<CR>"] = cmp.mapping.confirm({ select = true }),
          ["<C-Space>"] = cmp.mapping.complete(),
          -- Tab / Maj+Tab pour naviguer dans les suggestions
          ["<Tab>"] = cmp.mapping(function(fallback)
            if cmp.visible() then cmp.select_next_item() else fallback() end
          end, { "i", "s" }),
          ["<S-Tab>"] = cmp.mapping(function(fallback)
            if cmp.visible() then cmp.select_prev_item() else fallback() end
          end, { "i", "s" }),
        }),
        sources = {
          { name = "nvim_lsp" },
          { name = "path" }, -- chemins de fichiers
        },
      })
    end,
  },

  -- Treesitter (branche main : plus de module "configs", ni ensure_installed/highlight)
  {
    "nvim-treesitter/nvim-treesitter",
    branch = "main",
    build = ":TSUpdate",
    lazy = false,
    config = function()
      local parsers = { "rust", "toml" }
      require("nvim-treesitter").install(parsers)

      vim.api.nvim_create_autocmd("FileType", {
        pattern = parsers,
        callback = function(args)
          vim.treesitter.start(args.buf)
          vim.bo[args.buf].indentexpr = "v:lua.require'nvim-treesitter'.indentexpr()"
        end,
      })
    end,
  },
}
