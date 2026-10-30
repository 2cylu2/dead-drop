# DEAD DROP — Visual identity

October 30, 2026. Presentation-only refinement; GAME_RULES.md and the authoritative engine/API are unchanged.

## Direction

A playful after-hours caper: a numbered street atlas, a lamplit skyline, a discreet hat-and-coat fugitive, and private paper case notes. No horror imagery, flashing lights, decorative game mechanics, or random visual clues.

- Blue-black #10171E and slate #1C2730 establish the night city.
- Ivory #EEE8DA and pale slate #B8C1C7 carry readable text.
- Streetlight amber #E8B15A marks selected routes, primary actions and meaningful feedback.
- Paper #E8DDC5 separates private verified evidence from public chat.
- Muted vermilion is reserved for urgency and escape accents, paired with text.
- Local system display/body/serif/monospace fonts provide headline, instruction, clue and stamped-label hierarchy without external font requests.
- Original inline SVGs supply the skyline, twelve landmarks, action icons and brand mark. No new dependencies or image downloads.

## Gameplay clarity

District numbers, names and ring connections remain authoritative. Illustrations are decorative; neither their lights nor appearance conveys Ghost information. Hunter initials/colors accompany public names, with an accessible text list of routes. The private notebook is prioritized on narrow screens. A compact sticky phase/timer/lock-count strip keeps the next step available while scrolling.

Capture eligibility, private trap markers, saved/locked choices, historical clue timestamps and terminal trail disclosure retain existing permissions and behavior. Only terminal views put a Ghost marker on its actual district.

## Feedback and access

Use brief, nonmodal updates after acknowledged saves/locks and authoritative phase changes. Trap sightings are shown only to the owner. Ghost movement pulses all street connections equally, revealing no hidden path. New clue cards and terminal stamps animate briefly; nothing delays actions or server resolution. Text reports and notebook entries remain readable after transient feedback disappears.

The prefers-reduced-motion media query disables animation, transitions and smooth scrolling, including hover transforms. Color always accompanies names, labels, numbers or icons. Native radios, labeled inputs, visible keyboard focus and text route alternatives remain available.

## Audio

Sound and an original, low-volume ambient score are enabled by default for new visitors. The 32-second harmonic progression uses warm filtered pads, a sparse bass line and soft melody notes, synthesized locally without downloads. Save/lock/movement/trap/capture/escape cues remain separate from the music bus. Players can mute all audio, disable only music, or adjust volume; preferences are remembered.

Attempt playback on load where the browser permits. If autoplay is blocked, resume the same context on the first pointer or keyboard interaction. Show Sound ready until playback actually starts; do not bypass browser policies or claim sound is playing while suspended. Hidden tabs pause and cancel scheduled voices; returning resumes only when enabled. Mute/zero volume, pending resume, repeat starts and cleanup cannot restart an unwanted loop. Audio failures never interrupt gameplay. No audio reveals secret information or replaces visual feedback.
