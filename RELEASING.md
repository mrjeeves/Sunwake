# Publish a Sunwake build

Start on an up-to-date, clean `main` branch with a new version. Review the packaged game for public distribution, then run these commands from the repository root. Substitute the local path and version throughout.

```sh
allmystuff apps validate /path/to/Sunwake-X.Y.Z.amsapp --json
node prepare.mjs /path/to/Sunwake-X.Y.Z.amsapp
node prepare.mjs --check
git diff -- latest.json
```

Check that AMS reports no issues, the version has increased and the app ID is unchanged. Test the game before publishing. Use a fresh tag for each release so older metadata continues to resolve to the same bytes.

```sh
git add Sunwake.amsapp icon.png latest.json
git commit -m "Release Sunwake X.Y.Z"
git tag vX.Y.Z
git push origin vX.Y.Z
gh release create vX.Y.Z Sunwake.amsapp latest.json icon.png --verify-tag --latest --title "Sunwake X.Y.Z" --notes-file /path/to/release-notes.md
git push origin main
```

Keep the release asset named `Sunwake.amsapp`. Check the public download and the versioned URL from `latest.json` against the local SHA-256. Allow for caching when reading the latest metadata.
