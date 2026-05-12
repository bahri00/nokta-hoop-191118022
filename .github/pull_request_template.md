## Summary

- add wiki writeback package and file-backed knowledge store
- connect token-server escalation resolve flow to writeback and wiki endpoints
- expose mentor notes in the mobile app through a lightweight wiki screen

## Testing

- [x] `npm run typecheck`
- [x] `npm run test`

## Notes

- mentor writeback files are written under `services/token-server/data/` and ignored by git
- target PR base should be `seyyah/nokta-hoop:main`
