# Sunwake

**[Play in your browser](https://sunwake-flight.sappysouffle33.chatgpt.site/)** · **[Download for AllMyStuff](https://github.com/mrjeeves/Sunwake/releases/latest/download/Sunwake.amsapp)** · [Release history](https://github.com/mrjeeves/Sunwake/releases)

Carry letters across ten regions in a paper glider. Follow the golden trail, race the train across Whalesong Bay, or stop for tea with Vellum.

![A paper glider above Whalesong Bay at sunrise](whalesong.jpg)

## Fly together

Download **Sunwake.amsapp** and open it in [AllMyStuff](https://allmystuff.works/). Start flying, then use **Play together** to invite friends. Up to six players can explore the same world. Each pilot keeps their own quests, inventory and progress.

## Build and edit

This repository is the source of truth for the editable game, its artwork and the AMS download. From the repository root, run the following with Node.js 22 or newer.

```sh
node sunwake/build.cjs
node prepare.mjs --check
```

Open `Sunwake.html` in a WebGL 2 browser to play offline. The build also writes the same page to `sunwake/index.html`. Both files are generated. No package install or AMS account is needed to build or play solo.

* [Game source](sunwake/) includes the page template, styles, gameplay, renderers and shaders. [build.cjs](sunwake/build.cjs) lists the script order and embeds the artwork and pinned Three.js runtime.
* The eight WebP sheets in [sunwake/](sunwake/) are the game’s painted assets. [pigments.js](sunwake/pigments.js) maps the sheets to materials. [leafwork.js](sunwake/leafwork.js) and [sward.js](sunwake/sward.js) generate leaves, flowers and bent grass blades at runtime.
* [sunwake-ams.json](sunwake-ams.json) and [icon.png](icon.png) define the AMS app. [prepare.mjs](prepare.mjs) checks the packaged page byte for byte against a fresh build, including embedded art, and verifies the manifest, icon and download metadata.

See [testing and release instructions](RELEASING.md) for the browser checks and package workflow. The hosted browser game and fleet installations update separately.

## For websites and app libraries

| Link | Use |
| --- | --- |
| [Latest download](https://github.com/mrjeeves/Sunwake/releases/latest/download/Sunwake.amsapp) | Link a download button here. The filename stays the same between releases. |
| [Latest build metadata](https://raw.githubusercontent.com/mrjeeves/Sunwake/main/latest.json) | Read the version, file size, icon and SHA-256 for `games.sunwake`. |
| [App icon](https://raw.githubusercontent.com/mrjeeves/Sunwake/main/icon.png) | Display the 192 × 192 PNG from the package. |

For a versioned download, fetch `url` from the metadata and verify the complete file against `bytes` and `sha256`. The checksum covers the entire AMS package, including its header. The versioned URL keeps the file and checksum together during updates.

The vendored Three.js runtime includes [its MIT license](sunwake/vendor/THREE-LICENSE.txt).
