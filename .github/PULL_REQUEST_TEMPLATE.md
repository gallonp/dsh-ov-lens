## Summary

- What problem does this PR solve?
- Observable behavior before and after:

## Checklist

- [ ] PR is focused and reasonably scoped (ideally ≤ 200 lines)
- [ ] Preserves strictly read-only boundary (`GET`-only routes, no write UI controls)
- [ ] Credentials stay on Host; URIs validated via `normalizeVikingUri()`
- [ ] Zero LLM token overhead & non-blocking real-time hooks
- [ ] Light/Dark `--dsw-alias-*` theme tokens and `zh`/`en` i18n updated (if UI changed)
- [ ] `npm run check` and `npm test` pass locally
