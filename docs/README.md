# Açık Kitaplık handbook

Readers browse Turkish books, read them in the browser and download EPUB files. Editors work in a separate browser application that accepts PDF and EPUB input. A reader should be able to open a published title without a Python installation.

## Product and design

- [Product scope](PRODUCT.md)
- [From scanned page to reader](features/primary-flow.md)
- [Business rules](BUSINESS_RULES.md)
- [Architecture](ARCHITECTURE.md)
- [Keep editing separate from reading](decisions/001-design.md)

## Development and operations

- [Data and publishing formats](DATABASE.md)
- [Published interfaces](API.md)
- [Security and data handling](SECURITY.md)
- [Testing](TESTING.md)
- [Deployment and release checks](DEPLOYMENT.md)
- [Troubleshooting](TROUBLESHOOTING.md)

## Project memory

- [Engineering lessons](LESSONS.md)
- [Incident register](incidents/README.md)
- [Technical debt and risks](TECHNICAL_DEBT.md)
- [Roadmap](ROADMAP.md)
- [Change history](CHANGELOG.md)

## Maintaining this handbook

Use English for handbook changes. Update the affected page and the change history in the same pull request as the implementation. Distinguish observed behavior, proposed checks and verified incidents. Keep the repository root guide for setup and any specialist material it references.
