# Vite development credential file protection

Resolved the Vite serve configuration for all 5 units with their normal
Wrangler development environment (`development`). The file policy kept strict mode
enabled. Its deny matcher rejected `.envrc.credential`, `.envrc.local`,
`.env`, `.env.production`, `.dev.vars`, `.dev.vars.local`, and examples of
the built-in key, package manager, and Git patterns at the workspace and unit
roots. An ordinary source path did not match the deny list.

All 5 configuration files passed the unit-specific formatter check.
Verification evaluated the resolved configuration without opening credential
files or starting HTTP listeners.
