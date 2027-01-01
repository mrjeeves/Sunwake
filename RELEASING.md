# Test and publish Sunwake

Work from a current checkout of [mrjeeves/Sunwake](https://github.com/mrjeeves/Sunwake). Start with `node prepare.mjs --check` on a released revision. Edit the files under `sunwake/`. The standalone page, AMS package, website and fleet installations all derive from this source.

## Test the working game

Use Node.js 22 or newer. Only the browser tests need Playwright and installed Chrome. Run these commands from the repository root. The tests render the working game offline in disposable contexts and write captures under `output/`.

```sh
node sunwake/build.cjs
npm install --no-save --package-lock=false playwright
node qa/offline.cjs
node qa/streets.cjs
node qa/markers.cjs
node qa/companions.cjs
node qa/habitats.cjs
node qa/crossings.cjs
node qa/mills.cjs
node qa/wheels.cjs
node qa/platform.cjs
node qa/edges.cjs
node qa/horizon.cjs
node qa/wren-bank.cjs bridges
node qa/wren-bank.cjs
node qa/wren-bank.cjs joinery
node qa/wren-bank.cjs courts
node qa/wren-bank.cjs verge
node qa/wren-bank.cjs woods
node qa/wren-bank.cjs shore
node qa/wren-bank.cjs organs
node qa/canopy.cjs
node qa/canopy.cjs review phone
node qa/canopy.cjs review portrait
node qa/canopy.cjs review tablet
node qa/bay-title.cjs
node qa/first-post.cjs
node qa/tunnels.cjs
node qa/fleet-resume.cjs
```

Use `ZONES=0,1,2,3,4,5,6,7,8,9` in the environment to run the canopy test across the whole world. The phone profile emulates touch, viewport and pixel ratio on the local GPU. The resume test simulates AMS transport and save transfer. Check real devices separately.

For woodland changes, add `PLOTS=1` to compare the actual detailed roots with the distant instance buffer in each zone. Set `SWOOP=1` and `N=255` to measure a complete dive and recovery at low and high altitude. Use `HD=1` for the desktop run and repeat with `TIER=2` and the phone profile. Include `TREELINE=1` with zone 6 to test late plot arrivals as well as the normal horizon fade.

With `PLOTS=1`, the Marigold pass also checks rendered flower heads under eastern and western sunlight and at night. For close views of roots and leaf litter, use `SHOTS=1`, `ROOTS=1`, `ZONES=1,3,6` and `VIEWS=1-root2,3-root0,6-root0`.

For ground cover, `PLOTS=1` checks moisture coverage, shrub roots and railway clearance. Compare the same low passes with `SHOTS=1`, `TOUR=1`, `ZONES=0,1,3,6` and `VIEWS=0-brush,1-meadow,3-meadow,6-brush,6-meadow`.

Use `SKY=1` to check the chase camera at the corners of the screen, across real slopes, and above and below the floating gardens. Set `BANKS=1`, `SHOTS=1`, `ZONES=0,1,2` and `VIEWS=1-bankClip,0-mill0,2-stairs,2-garden,2-mill0` for a shoreline, landing, handrails and winter garden inspection.

Use `ZONES=0`, `SHOTS=1`, `COURT=1` and `VIEWS=0-gate,0-court,0-parterre,0-hall` for the Lion Gate approach, planting beds and throne room. The gate view checks the four beds against the towers and the windows against the doors.

With the same court settings, use `VIEWS=0-wing,0-sills,0-flags,0-flues,0-soffit,0-cornice,0-belfry` to inspect tower joins, lantern hangers, chimneys and roof undersides. For the same stretch of shallow water by day and night, use `SHORE=1`, `ZONES=0`, `SHOTS=1` and `VIEWS=0-shore,0-inlet,0-tide`. Check the wet bank and the submerged edge from above.

Run the tunnels test with `ZONES=0,1,2,3,4,5,6,7,8,9` and `VIEWS=mouth,vault,ridge` to check the portal, interior and ground above a tunnel in each region. It also checks the terrain shader inputs for non-finite values.

The horizon test freezes a Marigold view while sweeping the full adaptive draw range. Set `ZONES=0,1,2,3,4,5,6,7,8,9` to exercise every zone. It checks the rendered image, including a shoreline and overlapping crowns loaded in both orders. It also reverses the light on a distant tree to verify that the cast shadow moves while ground cover stays fixed.

Set `HD=1` for a 1920 by 1080 desktop viewport. The canopy test reports median, 95th and 99th percentile times in milliseconds. The late count allows 0.3 ms of timer jitter above the 30 FPS budget. The test checks that distant tree roots match the planting grid, clear the tracks and include both narrow and wide crowns beyond 210 units in Marigold and Copper Woods. For repeatable views after streaming, set `ZONES=6`, `HD=1`, `SHOTS=1` and `VIEWS=6-meadow,6-margin,6-ridge`.

With `ZONES=6` and `TREELINE=1`, the canopy test measures the ridge shader against two backgrounds on approach and retreat. It checks the growth and opacity curves, stagger between trees, inner silhouette and quality changes. Two overlapping crowns test whether a fading tree hides a solid tree behind it. A 16-heading sweep checks the live instance buffer for trees along both screen edges. Repeat with `TIER=2` and the phone profile to start at minimum draw distance.

The canopy test also follows individual flowers from partial visibility into the foreground. Their roots and dimensions must stay fixed as they come into view. Set `SURVEY=1` in the ten-zone test to check for sharp depressions in each watershed and verify that the mountains retain their height. This also measures the finished terrain in Marigold's pasture and at the northern railway entrance to Glass River. Use `VIEWS=6-downs,6-slope,6-orchards,6-fields` with the screenshot options above to inspect the pasture.

Set `SPRINGS=1` in the ten-zone canopy test to check the island water connections, spring courses, hillside foundations and beacons. For Marigold use `VIEWS=6-headwater,6-riverbend,6-upland` to see the flower island, its outlet and the hillside garden.

The companion test clicks and taps the animals in flight, checks conversation changes, and dismisses and recalls individual friends across a zone reload. It checks Pip’s flight restrictions separately. The mill survey uses all 44 rendered rotors, checking terrain under the rotating sails and up to eight blade lengths ahead. Inspect `output/azure-mill.png` for the view from the valley.

The street check tests all 24 station walks for grade, bends, planting clearance and connections to public streets or piers. It samples shop approaches in every town for overlaps with neighbouring paths and buildings, including direct entrances on quays. It checks land paving from curb to porch, including stair treads, garden entrances, face orientation and terrain height.

It compares the deck, flight floor and bank at 88 landings and checks that 14 pier ends stay open. The bridges check captures both banks and the water in Marigold, plus Wren Post, a harbour bend and a high mountain crossing.

The joinery check verifies the wrap on the piers and posts, the four cupboard finishes and the planting beside Sunflower Bank. It captures the station lanterns and the Blue Basket. Set `MOBILE=1` to repeat the bridges or joinery check at the phone viewport.

The courts check matches guide lights to their stone, enamel, glass and roof geometry across all ten zones. It checks compass clearance and captures Goldfinch Cairn by day and night, the Fig Tree Inn, Maple Shrine and Puffin Light. Use `MOBILE=1` to check phone framing.

The verge check reads blade lengths, full-width range and wind response from the GPU. It compares short grass, fine grass, seed heads, coarse stems, clover and pressed grass in still air, a breeze and a gust. At 30 and 120 steps per second it checks that the glider holds grass apart beneath it while older strokes gradually recover over ten game minutes. It also checks adjacent grass, repeat passes, leaving the area, the Marigold road mask, stable plant placement under load, unique patches across detail levels and bent blades in Bellsong Wood. It accepts `MOBILE=1`.

The verge check also compares the GPU grass curve with the CPU foliage curve and checks that nearby plant detail stays steady as the frame budget changes. The canopy check approaches and retreats from trees and bushes in zones 1 and 6 and checks needles in zone 2. It samples the fine detail blend on both sides of the previous cutoff and checks that the main crown keeps its size through the distant transition.

Phones with a coarse primary pointer and a screen short edge below 600 CSS pixels use lighter foliage meshes in either orientation. The tablet test checks the existing touch budget. Compare the `foliage` counts for grass, crowns and herbs separately from whole-scene triangles. The counts include Bellsong Wood.

For a matched canopy comparison, keep the previous standalone page outside the checkout and set `BASE` to its absolute path for the first run. Clear `BASE` for the working source. Use the same `ZONES=6`, `N=192` and `STRESS=1` for both runs. The batch times measure throughput with a GPU readback every eight frames. Run without `STRESS` to check frame pacing.

The canopy test moves the camera through the terrain fade in both directions. It checks that the ground stays at the same height as shading changes, even with a streaming backlog. Set `PLOTS=1` to check that overlapping plots agree on height and slope and that only one surface draws per plot.

Target 60 FPS (16.7 ms) and check the worst frames against the 30 FPS floor (33.3 ms). Run `ADAPT=1` to check sustained 50 Hz, 30 Hz and recovery to 60 Hz separately. `PLOTS=1` also checks windfall clearance, regrowth, drainage and ground contact alongside the near and far tree counts. Add `SHOTS=1`, `GAPS=1` and `VIEWS=6-gap0,6-gap1,6-gap2,6-gap3` to see the nearest Marigold openings.

Save full paced ten-zone output as UTF-8 text, one log per profile. Run `node qa/frame-budget.cjs output/desktop.log output/phone.log` to flag runs under the target (allowing 0.5 FPS for refresh rounding). The check fails on a missing pass, a WebGL error or a missed 30 FPS frame budget. Avoid running another GPU test during capture.

The woods check sweeps through planted trunks at speed, tests streaming and unloading, samples 160 routes and runs the Ride controller through a low passage in each zone. A flat clearing checks that the route returns to its original course at ground level.

The shore check renders Marigold across the water and counts grass patches as frame times improve, slow down and recover. Set `MOBILE=1` for the phone profile. Set `ADAPT=1` on the canopy test to exercise the frame controller with simulated intervals, then fly at maximum foliage distance.

The edges test measures the visibility of a thin line at 16 subpixel positions on the scenery target. It checks the actual sample count and anisotropic filtering, the fallback without multisampling, and recovery after sustained load. It also holds a Marigold view still during Swoop and counts large pixel changes while varying wing clearance. Run on a GPU supporting 2× or 4× MSAA. The canopy test reports frame intervals in milliseconds including the worst frame. A phone viewport still uses the host GPU.

The organs check visits all six wind organs and traces through the reeds, hoods and crests to catch overlapping surfaces. It tests clearance through each postcard passage, contact with the pipes and key movement on collection, including idle uploads. Set `MOBILE=1` to repeat at phone size.

The platform test checks the clocks, countdowns and roof geometry. It compares both gable ends and the ceiling with the flight collision surfaces at Honeycomb and Marigold Post, including clearance under the eaves. It also checks the timber, brass, cabinet panels and parcel wrapping on the rendered meshes. Inspect the platform, parcels, counter and boarding views for material seams and lamp clearance. Run it with `MOBILE=1` for a phone viewport with reduced motion.

For Apricot Arcade, run the canopy test with `ZONES=0`, `SHOTS=1`, `ARCADE=1` and `VIEWS=0-market,0-evening,0-aisle,0-lamps,0-canvas,0-counter,0-pennants`. The aisle view checks clearance, cloth and fruit materials, variation between panels and the three channels of the weather texture. Add `BENCH=1` to time a flight along the stalls after warmup.

Use `WEAR=1` with the canopy test to check the regional finishes and shared
roof and wall ages. Add `SHOTS=1 VIEWS=2-house,3-trim,4-house,8-house` for
snow, marsh, dry and riverside examples. Check the finish from street level
and above the eaves, including the joints between adjacent roof panels.

For Suncrown, run `qa/canopy.cjs` with `ZONES=0 LANES=1 SHOTS=1` and
`VIEWS=0-sparrow,0-post,0-east,0-west,0-junction,0-parade,0-plan`. The Sparrow
view checks the signed shop approaches in both directions, clearance through
the shopping streets and the names reported in flight. Add `BENCH=1` for a
timed pass down Sparrow Lane.

Use `ZONES=0 COURT=1 ROYAL=1` to check the street tree clearances, both hands
of the castle clock against local time, direct sunlight on the bakery gable
and the Whalesong river bend. For views under and over the crowns, add
`SHOTS=1 VIEWS=0-avenue,0-canopy,0-books,0-tea`. Add `BENCH=1` to time the
flight along the storefronts. Use `VIEWS=0-quay,0-mooring,0-gable,0-towers,0-dial,0-lit`
with the screenshot options to inspect the water landing, roof and clock.

Use `ZONES=0 ROYAL=1` with `qa/canopy.cjs` to measure shade on the same cobbles
up to 162 m down Royal Road and check the wide shadow blend. Add
`BENCH=1 SHOTS=1 VIEWS=0-royal150` for the timed approach. For Bellsong Wood,
the Fig Tree Inn and the cliffs, use `ZONES=0 SURFACES=1 SHOTS=1 VIEWS=0-wood,0-bend,0-inn,0-wall,0-rockface`.

Run `qa/tunnels.cjs` with `VIEWS=post,back,mouth` across all zones to sweep the
glider through the openings in both directions and check the walls and roofs.
Use `ZONES=0 VIEWS=cab,side,engine,lookout` for the driver's stance, windows,
instruments and the view past the boiler.

Set `SKY=1` on the canopy test to sweep the glider through the garden gates,
over the turf, up from below and across the stone. The camera checks include
cliffs, narrow intervening ridges, overhead rock and a low pass over water.
With `ZONES=0 SKY=1 ARCADE=1 SHOTS=1`, use
`VIEWS=0-portal,0-shellsong,0-eave,0-rose,0-verge` for the rail approach,
the trees around Shellsong, the inn roof and two views of the paving edge.
Add `0-steps,0-curb` to see the raised paving in Plover Point.

Use `SURFACES=1 SHOTS=1 ZONES=0 VIEWS=0-wall,0-shadow,0-bark,0-shade` for the
Whalesong cliff and ornamental trunks under two lighting conditions. For a
forest pass use `ZONES=6,1,2 PLOTS=1 TREELINE=1 SWOOP=1`. This checks both
screen edges, the intermediate and outer fades, and branch and palette data.

Set `ELDERS=1 ZONES=0,1,2,3,4,5,6,7,8,9` to measure all 30 river elders from
151 to 230 m and from overhead. Add `SHOTS=1 VIEWS=0-elder226,0-elder198,0-elder142,0-elder84`
to see the southeast approach to Whalesong's lantern tower. `BENCH=1` times
the flight from the 226 m view. Zone 0 also checks canopy coverage above
Shellsong's arches at five distances up to 231 m.

Run `node qa/habitats.cjs` to check quest meeting points, companion movement
on land and water, and wet and dry weather across all ten coasts.

## Prepare the AMS release

Increase `version` in `sunwake-ams.json`. Replace X.Y.Z with that version and use a new output filename. The only game file inside the package is the self-contained page.

```sh
node sunwake/build.cjs
allmystuff apps pack sunwake-ams.json --html Sunwake.html --icon icon.png --out Sunwake-X.Y.Z.amsapp --json
allmystuff apps validate Sunwake-X.Y.Z.amsapp --json
node prepare.mjs Sunwake-X.Y.Z.amsapp
node prepare.mjs --check
git diff -- latest.json
```

Check that AMS reports success with no issues. Commit the reviewed source, artwork and tests alongside the release files. Check the staged diff and keep private files and local captures out of the repository. Use a fresh tag for each release so older metadata continues to resolve to the same bytes.

```sh
git add sunwake/ qa/ sunwake-ams.json Sunwake.amsapp icon.png latest.json
git diff --cached --check
git commit -m "Release Sunwake X.Y.Z"
git tag vX.Y.Z
git push origin vX.Y.Z
gh release create vX.Y.Z Sunwake.amsapp latest.json icon.png --verify-tag --latest --title "Sunwake X.Y.Z" --notes-file /path/to/release-notes.md
git push origin main
```

Keep the release asset named `Sunwake.amsapp`. Check the public download and the versioned URL from `latest.json` against the local SHA-256. Allow for caching when reading the latest metadata.
