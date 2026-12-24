# Keys2Fitness application

This directory contains the Expo/React Native application. The main project overview, screenshots, conceptual ERD, team information, and roadmap are in the [project README](../README.md).

## Quick start

Run from this directory. Use [the Node version recommended for this checkout](../README.md#prerequisites).

```bash
npm ci
npm start
```

Use an Expo Go version compatible with **Expo SDK 58**, or a development build. Choose **Coach login** or **Client login** for the demo. For Firebase account testing, see [Firebase and demo data](../README.md#firebase-and-demo-data).

## Checks

```bash
npm test
python3 -B tests/workout-sandbox-test.py
npx tsc --noEmit
npm run lint
npm run check:branding
```

## Development references

- [Android and WSL setup](docs/android-setup.md)
- [Package and install a signed demo APK](docs/android-setup.md#package-a-signed-demo-apk)
- [Workout architecture](docs/workout-architecture.md)
- [UI/theme standards](docs/theme-standards.md)
- [UI skills and example commands](../README.md#ui-skills-and-project-standards)
- [Prototype policies and release review](docs/policy-review.md)
- [Required brand and title checks for every change](docs/theme-standards.md#check-on-every-code-change)
- [Feature verification notes](docs)
- [Development instructions](AGENTS.md)

Routes live in `src/app`; reusable components, controllers, models, services, and storage adapters live elsewhere under `src`.
