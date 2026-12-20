<div dir="ltr" align="center">

[**فارسی**](CONTRIBUTING.fa.md) / [**English**](CONTRIBUTING.md)

</div>

# Contributing to `persian-holidays`

Thank you for helping keep `persian-holidays` accurate and up to date! This guide covers our occasion inclusion policy, how to add or edit events, and the project's validation commands.

## Occasion Inclusion Policy

To keep the data reliable and consistent, contributions must follow these principles:

- **Official occasions only.** Please refrain from adding unofficial, commercial, or temporary trend-based observances.
- **International occasions:** Only observances adopted by the **United Nations and its subsidiary bodies** (such as UN, WHO, and UNESCO) are included. Global data is currently up to date through **December 2026** and will be updated periodically.
- **Iran:** Only occasions officially recognized by the **current government of Iran** are included.
- **Respect for religious and cultural diversity in Iran:** Out of respect for followers of other religions living in Iran, **ancient Iranian** and **Sunni** occasions are also supported.

If you are unsure whether an occasion qualifies, please open an [Issue](https://github.com/karfekr/persian-holidays/issues) first.

## Quick Start

1. Fork the repository and create a new branch for your changes.
2. Install dependencies with `pnpm install`.
3. Add or edit occasion data in the `data/` directory (see sections below), or make your code changes.
4. Commit using the [Conventional Commits](https://www.conventionalcommits.org/) format (checked by `commitlint`), e.g., `feat(data): add UN World Day`.
5. Open a Pull Request, describe your changes, and cite an official source for every new or edited occasion.

## Adding an Occasion with `scripts/add-event.mjs`

The interactive script guides you through creating a valid YAML occasion entry and appends it to the appropriate file:

```bash
pnpm run add:event
```

### When to use `add-event.mjs` vs. editing YAML directly

Use `pnpm run add:event` for standard, single-category occasions so that the file location, ID format, and required fields are handled automatically.
