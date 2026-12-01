# Contact Consolidation

A local-first, open-source tool for importing, normalizing, deduplicating and consolidating contacts across social networks, messaging platforms and address books.

## Motivation

Personal contacts are increasingly fragmented across platforms such as Instagram, WhatsApp, Telegram, LinkedIn and traditional address books.

Where a relationship originates should not determine where its contact information is maintained. The goal of this project is to consolidate these fragmented connections into a unified, platform-independent contact collection, with Google Contacts as the initial source of truth.

## Philosophy

### People, not platforms

A person is the primary entity. Social profiles, phone numbers, email addresses and messaging services are attributes of that person, not separate identities.

### Contact sovereignty

Users should own and control their contact information independently of the platforms through which they communicate.

### Local-first and privacy-first

Contact information is personal and potentially sensitive. Processing should happen locally whenever possible, without requiring a centralized backend or transmitting personal data to unnecessary third parties.

### Platform independence

Import and export integrations should be interchangeable. Google Contacts is the initial target, but the underlying contact model should not depend on any specific service.

### Human-controlled reconciliation

Automate deterministic operations where possible, but leave ambiguous identity matches and conflicting information to the user.

Never silently discard information or merge contacts based on unreliable assumptions.

### Progressive enhancement

Start with a small, useful CLI and incrementally introduce additional capabilities. Avoid introducing infrastructure or abstractions before they provide tangible value.

## MVP

The initial version is a CLI that processes locally exported contact data and produces consolidated contact information that can be imported into Google Contacts.

### Initial capabilities

- Import existing contacts from Google Contacts CSV exports.
- Import social connections from Instagram JSON exports.
- Normalize imported data into a common contact model.
- Preserve platform-specific identifiers and profile URLs.
- Identify duplicates using reliable identifiers.
- Report ambiguous matches and conflicting information.
- Export consolidated contacts as a Google Contacts-compatible CSV.
- Produce a summary of the consolidation process.

Existing Google Contacts data should be treated as the authoritative baseline. Imported data should enrich existing contacts rather than unnecessarily replace them.

The MVP must not modify external accounts or overwrite original input files.

## Architecture

The application should separate contact processing from platform integrations and user interfaces.

Conceptually, the processing pipeline consists of:

1. Import
2. Normalization
3. Identity matching
4. Reconciliation
5. Export

Platform-specific importers and exporters translate between external formats and a shared internal contact model.

The core processing logic should be independent of the filesystem, network, DOM and Node.js-specific APIs wherever practical, allowing it to be reused in a future browser application.

## Technical principles

- TypeScript with strict type checking.
- Prefer web standards and native APIs.
- Keep dependencies minimal and purposeful.
- Prefer explicit, readable implementations over unnecessary abstractions.
- Keep platform-specific logic separate from core processing.
- Make transformations deterministic and testable.
- Preserve source information where useful for reconciliation.
- Use synthetic or anonymized data for tests.
- Never commit personal contact exports or credentials to version control.

## Development approach

Development should be incremental, with each iteration delivering a small, independently testable improvement.

Implementation details should be evaluated against current requirements rather than anticipated future complexity.

Future features may inform architectural boundaries, but should not dictate premature implementation.

## Initial CLI

The initial implementation imports Instagram JSON relationship exports locally.
It does not read ZIP archives or modify the original export.

```text
npm start -- import-instagram --following <path> [--followers <path> ...]
```

For example:

```text
npm start -- import-instagram ^
  --following exports/instagram/connections/followers_and_following/following.json ^
  --followers exports/instagram/connections/followers_and_following/followers_1.json
```

The CLI writes normalized JSON to stdout. It supports the conventional Instagram JSON array shape used by
`following.json` and `followers_1.json`. The supported entries contain a username and, when available,
a profile URL. No real names, phone numbers, or email addresses are inferred.

Run synthetic tests with:

```text
npm test
```

Keep personal exports outside the repository or in a directory ignored by Git, such as `exports/`.
Do not redirect generated contact output into tracked files.

## TODO

The following capabilities are intentionally outside the initial MVP.

### Additional import integrations

- [ ] LinkedIn
- [ ] Telegram
- [ ] Facebook and Messenger
- [ ] WhatsApp, where export formats permit
- [ ] KakaoTalk, where export formats permit
- [ ] LINE, where export formats permit
- [ ] Generic vCard import
- [ ] Additional address book formats
- [ ] Automatic export format detection
- [ ] ZIP archive ingestion

### Contact processing

- [ ] Advanced identity resolution
- [ ] Configurable matching strategies
- [ ] Interactive conflict resolution
- [ ] Contact enrichment
- [ ] Persistent reconciliation decisions
- [ ] Incremental imports
- [ ] Import history and change tracking
- [ ] Additional export formats

### Google Contacts integration

- [ ] Google OAuth authentication
- [ ] Google People API integration
- [ ] Direct contact creation and updates
- [ ] Change previews before applying updates
- [ ] Safe, repeatable synchronization
- [ ] Preservation of existing contact metadata

### Web application

- [ ] Browser-based processing
- [ ] File selection and drag-and-drop
- [ ] Contact review and editing interface
- [ ] Visual duplicate and conflict resolution
- [ ] Optional local persistence
- [ ] Static hosting
- [ ] Offline support
- [ ] Installable PWA

### Mobile contact collection

- [ ] Receive shared social profile URLs
- [ ] Quick contact creation
- [ ] Add social profiles to existing contacts
- [ ] Record where and when a connection was made
- [ ] Record preferred communication channels

## Long-term vision

Provide a platform-independent way to manage personal connections without introducing another proprietary contact silo.

The application should act as a bridge between existing services, not become another service that users depend on to retain access to their own contacts.