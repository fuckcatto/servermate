# Servermate

Servermate connects Discord to AI assistants for server management. This buildless frontend can run on GitHub-backed Cloudflare Pages using public/ as the output directory.

Run locally with `python3 -m http.server 8080 --directory public`.

## Preview

The homepage provides a minimal path to Discord linking. The Your Servers view uses sample servers with a searchable, responsive two-column grid, a clipboard action, and simulated bot installation. The interactive playground is a deterministic local sandbox, not a live AI model or Discord integration. Three preset actions create a Gaming category with channels, create a Moderator role, and post a welcome embed. Each action updates the interactive sample server immediately. Reset clears it. No live server is affected.

The Discord, Claude and OpenAI marks are sourced from 21st.dev's logo library. The homepage adapts the 21st.dev Interactive Hover Button (969), Grid Background (7595), and Animated Beam (919) into CSS and HTML rather than adding a framework. The frontend requires no runtime framework or external services.

## Integration boundary

Before enabling live use, implement server-side Discord OAuth, session validation, fresh guild authorization, scoped tool execution, and secure credentials in a Worker. Optional community joining requires separate consent. Never put tokens in public/ or Git history.
