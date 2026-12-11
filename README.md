# Corporate Platform

A planned full-stack corporate website and private business management platform using Next.js, Payload CMS, PostgreSQL, TypeScript, and Tailwind CSS.

> **Status: Foundation stage.** This repository currently contains planning and engineering documentation. The application has not yet been implemented, dependencies have not been installed, and builds, tests, Docker, CI, and deployment have not been verified. Planned capabilities below are not claims of completed functionality. See [the development log](docs/DEVELOPMENT_LOG.md).

## Contents
- [Overview](#overview)
- [Planned features](#planned-features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Documentation](#documentation)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Development standards](#development-standards)
- [Testing and security](#testing-and-security)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Overview

Corporate Platform is intended to combine two areas:
1. **Public corporate website:** company information, services, announcements, contact information, and other public content.
2. **Private management platform:** an authenticated environment for authorised users to manage content and internal business operations.

The proposed architecture is a modular monolith. This keeps the initial system easier to develop and operate while maintaining clear boundaries between application modules.

## Planned features

The following are objectives, not implemented features:
- Responsive public-facing corporate website.
- Content management through Payload CMS.
- Administrative interface and user authentication.
- Role-based access control and permissions.
- PostgreSQL-backed application data.
- Media and document management using S3-compatible storage.
- Contact and communication workflows.
- Application logging and error handling.
- Automated tests and quality checks.
- Containerised local development and deployment support.

## Technology stack

| Area | Planned technology |
|---|---|
| Web framework | Next.js App Router |
| UI | React |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| CMS and administration | Payload CMS |
| Database | PostgreSQL |
| Package manager | pnpm |
| Containers | Docker and Docker Compose |
| Media storage | S3-compatible object storage |
| Email | SMTP-compatible provider |
| Testing | Vitest and Playwright (planned) |
| Code quality | ESLint and Prettier (planned) |

Versions and final dependencies must be confirmed in the project configuration before implementation or deployment.

## Architecture

The current design proposes a modular monolith with these responsibilities:
- **Presentation:** public pages and authenticated management screens.
- **Application:** business rules and workflows.
- **Content management:** Payload CMS collections, globals, and admin interface.
- **Data:** PostgreSQL persistence and database access.
- **Infrastructure:** media storage, email delivery, containers, and deployment configuration.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The design remains a proposal until the corresponding code is implemented and tested.

## Documentation

| Document | Purpose |
|---|---|
| [Project audit](docs/PROJECT_AUDIT.md) | Audit scope, findings, and outstanding verification |
| [Architecture](docs/ARCHITECTURE.md) | Proposed application structure and technical decisions |
| [Database schema](docs/DATABASE_SCHEMA.md) | Planned data model |
| [User roles](docs/USER_ROLES.md) | Proposed roles and access boundaries |
| [Design system](docs/DESIGN_SYSTEM.md) | Interface and visual design guidance |
| [Security](docs/SECURITY.md) | Security requirements and controls |
| [Testing](docs/TESTING.md) | Intended testing approach |
| [Deployment](docs/DEPLOYMENT.md) | Proposed deployment process |
| [Development log](docs/DEVELOPMENT_LOG.md) | Work completed and items not yet verified |

Read [CLAUDE.md](CLAUDE.md) before using an AI coding assistant. It contains project-specific development instructions.

## Requirements

The proposed development environment requires:
- Git.
- Node.js 24.22.1 or later, subject to confirmation against the final framework and dependencies.
- Corepack and pnpm.
- Docker Desktop with WSL2 on Windows 11, or a compatible Docker Engine installation.
- A code editor such as Visual Studio Code.

These requirements have not yet been validated as a complete working environment. Check the audit and development log before relying on them.

## Getting started

The repository is still at the foundation stage. The following is a proposed initial setup sequence, not a verified installation procedure.

1. Clone the repository:
   ```bash
   git clone https://github.com/christopher-mulenga/corporate-platform.git
   cd corporate-platform
   ```
2. Enable Corepack:
   ```bash
   corepack enable
   ```
3. Create a local environment file:
   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```
   **macOS / Linux**
   ```bash
   cp .env.example .env
   ```
4. Review `.env.example`, then provide the required local values in `.env`.
5. Review the Docker Compose configuration before starting local services:
   ```bash
   docker compose up -d postgres mailpit
   ```
6. Install dependencies and run the application after the package manifest, lockfile, and scripts have been completed.

There is currently no verified application start command. Add one here only after the relevant package script exists and has been tested.

## Environment configuration

Use [.env.example](.env.example) as the reference for environment variable names. Keep `.env` local and provide production values through your deployment platform's secret manager.
- Never commit credentials or environment files containing secrets.
- Do not place database passwords, API keys, signing secrets, or SMTP credentials in source code.
- Use separate credentials for development, testing, and production.
- Rotate any secret that has been exposed.

The exact required variables may change as implementation progresses.

## Development standards

- Read `CLAUDE.md` and relevant project documentation before changing architecture.
- Keep modules focused and separate business logic from presentation components.
- Use TypeScript consistently and validate untrusted input at application boundaries.
- Update documentation when implementation decisions change.
- Keep generated files, local environment files, and dependency directories out of version control.
- Use focused changes and clear commit messages.

## Testing and security

Automated testing and quality checks are planned but have not yet been confirmed as operational. The intended approach includes unit tests, integration tests, end-to-end tests, static type checking, linting, production build verification, and dependency/security checks.

Security requirements are documented in [docs/SECURITY.md](docs/SECURITY.md). Implementation should include server-side authorisation, least-privilege permissions, input validation, safe file uploads, secure sessions and cookies, secret management, rate limiting, logging, and regular dependency review.

Do not interpret the presence of test or CI configuration files as evidence that checks pass. Refer to the development log for verified results.

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the proposed deployment process. Production deployment should wait until the application, database migrations, environment configuration, backups, media storage, HTTPS, and monitoring have been implemented and verified.

Docker and CI/CD configuration are currently unverified. Record a successful local build and deployment test before describing the project as deployable.

## Roadmap

| Area | Current status |
|---|---|
| Planning and documentation | In progress |
| Architecture and design specifications | Drafted; subject to review during implementation |
| Application dependencies | Not yet installed |
| Public website | Not yet implemented |
| CMS and admin interface | Not yet implemented |
| Database integration | Not yet verified |
| Authentication and permissions | Planned |
| Automated tests | Not yet verified |
| Docker workflow | Not yet verified |
| CI/CD | Not yet verified |
| Production deployment | Not ready |

### Next milestones
1. Complete and record the development-environment audit.
2. Confirm framework versions, package manager version, and architecture decisions.
3. Add dependencies and generate the pnpm lockfile.
4. Implement the Next.js and Payload CMS foundation.
5. Configure PostgreSQL, authentication, and permissions.
6. Build and test the public website.
7. Implement management modules incrementally.
8. Add automated tests and enforce CI checks.
9. Verify Docker and deployment workflows.
10. Update this README with screenshots and tested instructions as functionality becomes available.

## Contributing

Contributions, issue reports, and technical suggestions are welcome.

Before submitting a change:
1. Check the documentation and existing issues.
2. Keep the change focused and explain its purpose.
3. Add or update tests when behaviour changes.
4. Update relevant documentation.
5. Do not submit credentials, private data, or generated build artefacts.

For substantial changes, open an issue first to discuss the proposed approach.

## License

This project is distributed under the **MIT License**. See the [LICENSE](LICENSE) file for the complete license text.

Unless otherwise stated, the MIT License applies to the project code. Third-party packages, fonts, images, trademarks, and external assets remain subject to their respective licenses and terms.

---

**Repository:** [github.com/christopher-mulenga/corporate-platform](https://github.com/christopher-mulenga/corporate-platform)

**Maintainer:** [Christopher Mulenga](https://github.com/christopher-mulenga)