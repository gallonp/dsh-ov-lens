# Security Policy

## Supported Versions

Security fixes are applied to the latest published `1.x` release of `dsh-ov-lens`.

## Security Boundaries

`dsh-ov-lens` is designed to be:
- Strictly **read-only** (`GET`-only routes on `ctx.connection.fetch`)
- **Host-isolated** for credentials (`~/.openviking/ovcli.conf` and `OPENVIKING_API_KEY` never leave the Host process)
- Confined to validated `viking://` URIs (no `file://`, host paths, or shell execution)

## Reporting a Vulnerability

If you discover a credential leak, path traversal, injection vector, or unintended write path, please do **not** open a public issue with exploit details.

Instead, report it privately via GitHub Security Advisories on [`gallonp/dsh-ov-lens`](https://github.com/gallonp/dsh-ov-lens/security/advisories/new) or email `gallonpig@gmail.com` with reproduction steps.
