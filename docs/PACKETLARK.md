# PacketLark through KnackHound MCP

PacketLark's hosted tools use the same Streamable HTTP endpoint as the KnackHound catalog. With the beta enabled, the catalog remains public and PacketLark tools request OAuth authorization when first used.

1. Sign in to the PacketLark workbench at [packetlark.knackhound.online](https://packetlark.knackhound.online). An invitation is required to use a personal workspace. Verify your staging host in the workbench before running checks.
2. Connect your coding agent to [knackhound.online/api/mcp](https://knackhound.online/api/mcp). Approve the OAuth request when it first calls a PacketLark tool. If the client requires explicit OAuth login, initiate it for the same KnackHound server entry.
3. Ask the agent to run a saved suite or one-off GET or HEAD check. The agent can use `packetlark_list_environments`, `packetlark_run`, and `packetlark_get_run`. Preserve the run's request key when retrying a run and use a new key for a new run.

Example prompt:

> Run the Orders smoke suite on my approved staging environment. Tell me what failed and link the saved report.

## Operator setup

Create the Auth0 API with the exact full MCP URL as its audience, RS256 signing, and `packetlark:read` and `packetlark:run` scopes. Enable the GitHub connection for the clients and the Auth0 resource-parameter compatibility setting. Verify client registration and PKCE with current Codex and Claude Code in staging. The protected resource metadata is served at `/.well-known/oauth-protected-resource/api/mcp`.

Set these variables on the Hostinger KnackHound deployment:

| Variable | Value |
| --- | --- |
| `KNACKHOUND_HOSTINGER_RUNTIME` | Set to `1` for the managed Hostinger build and runtime, which can normalize archive file modes. |
| `PACKETLARK_MCP_ENABLED` | Leave unset until the integration has passed the stage checks. Set to `1` to enable. |
| `PACKETLARK_MCP_RESOURCE` | Exact HTTPS MCP URL for the environment |
| `PACKETLARK_AUTH0_ISSUER` | Auth0 HTTPS issuer origin |
| `PACKETLARK_SERVICE_ORIGIN` | Exact HTTPS origin of the matching PacketLark deployment |
| `PACKETLARK_SERVICE_PRIVATE_KEY_B64` | Base64-encoded Ed25519 private key in PEM PKCS#8 format |

Store the corresponding SPKI public key on PacketLark. Use separate key pairs for staging and production. Keep the derived service assertion distinct from the OAuth token. PacketLark verifies the assertion and workspace ownership before returning data or making requests.

Use the root KnackHound URL to test anonymous catalog access before and after activation. Turn off the feature flag to roll back the integration while keeping catalog calls available.
