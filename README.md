# create-teamcode

Made with :heart: by Davis Luxenberg

The Dairy TeamCode wizard CLI to create an FTC TeamCode project using the Dairy TeamCode plugin.

## Usage

Use any of the following.

```bash
npm create teamcode
pnpm create teamcode
yarn create teamcode
bun create teamcode
```

## Development

You must have [Bun](https://bun.sh) installed first.

```bash
bun install
bun start
```

## Building

Will build to `dist/index.js`.

```bash
bun run build
```

## Compiling

Will compile executables for all architectures to `dist`.

```bash
bun run compile
```

> [!NOTE]
> Does not seem to work on Windows, although this may just be my setup. Compiling on WSL works. You can also run `bun run compile:windows-x64` to just compile for windows, which does work.
