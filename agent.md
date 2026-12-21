# CareSync Backend Agent Guide

## Project

- This repository contains the CareSync backend API.
- Use Node.js, Express, TypeScript, MongoDB, and Mongoose.
- Keep backend work in this repository; the frontend is a separate project.
- Follow the milestone sequence in `documentation/backend_plan.md`.

## Commands

- `npm run dev` starts the development server.
- `npm run build` runs the TypeScript build.
- `npm start` starts the compiled server.

## Environment and secrets

- Load local settings from `.env`; use `.env.example` for blank placeholders.
- MongoDB connection settings use `MONGODB_URI`.
- Never commit real credentials, tokens, or private connection strings.
- Validate environment settings at startup and report missing or invalid values clearly.

## Implementation conventions

- Use TypeScript with the existing NodeNext module configuration and `.js` import suffixes for local modules.
- Organize new features under `src/modules/<feature>/` and keep feature-specific models, validation, services, controllers, and routes together.
- Keep shared configuration in `src/config/`, middleware in `src/middlewares/`, and shared helpers in `src/utils/`.
- Keep route handlers small; put business logic in services when a feature needs it.
- Use async error handling and consistent API responses as the global middleware milestone is implemented.
- Do not create empty placeholder files just to match a proposed folder tree.

## Security requirements

- Verify Google ID tokens on the backend; never trust a client-supplied identity.
- Store the CareSync JWT in an HttpOnly cookie. Do not expose it to frontend JavaScript.
- Restrict credentialed CORS to the configured frontend origin.
- Enforce authentication, role permissions, and resource ownership in backend routes.
- Do not mark payments paid until the gateway callback is verified.

## Milestone workflow

For each milestone in `documentation/backend_plan.md`:

1. Implement only that milestone's scope.
2. Run the applicable build and feature checks.
3. Review the diff for correctness and secrets.
4. Report manual test steps and results clearly.
5. Wait for the user's confirmation before creating the milestone commit.
