# Servermate

Servermate connects Discord to AI assistants for server management. This buildless frontend can run on GitHub-backed Cloudflare Pages using public/ as the output directory.

Run locally with `python3 -m http.server 8080 --directory public`.

## Preview

The homepage illustrates the planned connection. The Your Servers view uses sample servers with a searchable, responsive two-column grid, a clipboard action, and simulated bot installation. The interactive playground is a deterministic local sandbox, not a live AI model or Discord integration. It supports gaming/community setups, creating channels/roles, and posting welcome embeds. Each request proposes changes; approval applies them to persistent in-page state. Undo and reset are local.

Brand marks for Discord and OpenAI are sourced from 21st.dev's logo library. The composer interaction was adapted from 21st.dev's AI Prompt Input Box (43111) using native HTML, CSS, and JavaScript.

## Integration boundary

Before enabling live use, implement server-side Discord OAuth, session validation, fresh guild authorization, scoped tool execution, and secure credentials in a Worker. Optional community joining requires separate consent. Never put tokens in public/ or Git history.
