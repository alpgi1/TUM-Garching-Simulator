# Campus activity CPU check

Run `node tools/check/activity.mjs` from the repository root to time the
simulation and pose work performed by `activity.step()`. The test uses the
baked collision world, character, pedestrian graph, cycle lanes and car parks.
The player stands at MW, U6 and MI in succession, starting at noon on a
Thursday. Each stop has 180 warm-up steps and 900 recorded steps at a fixed
simulation rate of 60 Hz. Timings are in microseconds.
On supported Node versions, `threadMean` also reports the main thread’s
average CPU time per step. CPU accounting may have coarse resolution,
so only the 900-step average is shown.

The route digest samples positions and motion every 30 ticks at five decimal
places. Compare it only across builds using the same traffic and campus
calendar. Changes to timetable or pedestrian speed distributions can change
this digest even if the simulator remains deterministic.

## Isolating CPU work

Three runs per build on a shared x86-64 Linux worker with Node 24.22.3
alternated the two builds in the order AB, BA, AB. Each cell below is the
median of three per-run statistics. The comparison held the original Thursday
schedule fixed, with 182–188 pedestrians, 30 cyclists and 23 road vehicles.
All six route digests matched.

| Stop | Before median | After median | Before p95 | After p95 |
| --- | ---: | ---: | ---: | ---: |
| MW | 980 µs | 624 µs | 2,150 µs | 1,479 µs |
| U6 | 1,045 µs | 576 µs | 2,342 µs | 1,298 µs |
| MI | 288 µs | 180 µs | 1,074 µs | 840 µs |

A second experiment applied the new calendar and gait speeds to both builds
and repeated the same six-run comparison. All six digests matched within
that experiment too. MW's run medians ranged from 1,101 to 1,688 µs before
and 776 to 1,238 µs after. Its median improved while its p95 **increased**.
These measurements do not establish a sustained upper bound on latency.

| Stop with calendar | Before median | After median | Before p95 | After p95 |
| --- | ---: | ---: | ---: | ---: |
| MW | 1,185 µs | 973 µs | 2,535 µs | 3,393 µs |
| U6 | 1,295 µs | 718 µs | 3,294 µs | 2,669 µs |
| MI | 414 µs | 201 µs | 2,898 µs | 1,730 µs |

The 20 Hz traffic tick occurs every third frame. Its median alone misses the
cost of those ticks. Use the total and p95 when evaluating a change. Shared
worker load affects wall-clock times, particularly the upper percentiles.
These tests exclude scene submission, drawing, sound and the driver.
Use [the device checks](PERFORMANCE.md) on target hardware to assess frame
latency, display pacing and GPU cost.

## Checking movement

Run `node tools/check/activityParity.mjs` to compare the live crowd rig with
the complete player animation path on the same poses. The check covers all
bone transforms at 30, 60 and 144 Hz on uneven ground, continuous walking
roots between distant pose updates, turning the camera around, road yielding
across spatial cell boundaries and both directions of every cyclist route.
The phase and joint comparisons use the same motion inputs for each rig.
The player keeps its original full-body path.
