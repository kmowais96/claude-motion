# The playbook: where the rules come from

Each entry: who, the idea in a line or two, and what it becomes in this skill. Books are cited by author and year; links go to the pages checked when this skill was written (December 2026). Secondary summaries are marked as such.

## Story and directing

**Sidney Lumet, *Making Movies* (1995).** Before any choice of lens, colour or cut, the director answers "What is this movie about?" The answer decides everything after it.
→ §1 "the one sentence". Every lane decision is judged against it.

**David Mamet, *On Directing Film* (1991).** Tell the story through the juxtaposition of uninflected images rather than words; each shot should advance the protagonist's goal-directed struggle. ([summary](https://www.goodreads.com/book/show/12517), [reader paraphrase](https://castig.org/on-directing-film-by-david-mamet/))
→ "the protagonist and the want", and device 5 (juxtaposition). A caption should not explain what the picture could show.

**The Kuleshov effect / Soviet montage.** The same image means different things depending on what it is cut against.
→ Contrast pairs and before/after hooks.

**Kenn Adams's story spine (popularised by Pixar).** Once upon a time… Every day… One day… Because of that… Because of that… Until finally… Ever since then…
→ A ready skeleton for 45–90 s narrative reels (stories of the Salaf, Sahaba, scholars).

**Kurzgesagt's process.** Research and script come first and are the bottleneck; then the team looks for visual metaphors and transitions between ideas and decides which scenes deserve the most work; narration is recorded and then gives the animation its timing; music and sound are composed for each film. ([Kurzgesagt: our video process](https://kurzgesagt.org/youtube/), [secondary summary](https://medium.com/@savytecharticles/animated-video-production-how-kurzgesagt-videos-are-made-and-why-they-are-so-fascinating-f2b8a8abe0a3))
→ The order of the method: film, world and metaphor, beat sheet, then build. Voice timing drives picture timing.

## Picture

**Bruce Block, *The Visual Story* (3rd ed. 2021).** A picture is built from basic visual components: space, line, shape, tone, colour, movement and rhythm. Each can be controlled through contrast (difference, which raises intensity) and affinity (similarity, which lowers it), and visual intensity should track story intensity. ([Routledge](https://www.routledge.com/The-Visual-Story/Blockah2/p/book/9781315794839))
→ §2 contrast pair; the `intensity` field; `scan.py`'s felt-intensity curve against the plan.

**Frank Thomas & Ollie Johnston, *The Illusion of Life: Disney Animation* (1981).** The twelve principles: squash and stretch, anticipation, staging, straight-ahead and pose-to-pose, follow-through and overlapping action, slow in and slow out, arcs, secondary action, timing, exaggeration, solid drawing, appeal. ([Adobe on the principles](https://www.adobe.com/in/creativecloud/roc/blog/video/animation-principles.html))
→ The movement lane. IBM's design language adapts the same principles for interface motion and advises acceleration and reaction without overt stretchiness ([IBM](https://www.ibm.com/design/language/animation/classic-principles)), which is the right register for objects and type.

**Richard Williams, *The Animator's Survival Kit* (2001).** Timing (how long) and spacing (where each frame falls) are separate decisions; spacing is what makes weight.
→ The spacing check on the 10 fps hook strip; the timing table in `lanes.md`.

**Hitchcock's rule.** The size of an object in the frame should match its importance to the story at that moment. Commonly attributed to Hitchcock; the exact source is not established in the pages checked. ([No Film School](https://nofilmschool.com/2015/11/hitchcock-rule-help-you-tell-better-visual-stories))
→ Camera lane: push in when the idea narrows.

**Joseph Mascelli, *The Five C's of Cinematography* (1965).** Camera angles, continuity, cutting, close-ups, composition.
→ The camera lane's shot sizes, screen direction and continuity notes.

**Roger Deakins.** Naturalistic, motivated light: every source has a reason to exist in the scene, with as few sources as possible, often large and soft. Mostly secondary commentary; his 2004 American Cinematographer interview is the primary source. ([ASC, 2004](https://theasc.com/magazine/aug04/village/image6.html))
→ Light lane: one key, fixed direction, motivated sources.

**Pixar colour scripts (Ralph Eggleston, Lou Romano).** A strip of small paintings plans the colour of every sequence before production, so colour follows emotion: more intense as emotion rises, muted in sombre moments; in *Up* the saturation drains after loss and returns with the adventure. ([Hyperallergic](https://hyperallergic.com/610771/the-art-of-pixar-chronicle-books/), [MoMA audio guide](https://www.moma.org/audio/playlist/192/2581), [/Film on Up](https://www.slashfilm.com/503975/cool-stuff-lou-romanos-color-script-for-pixars-up/))
→ §2 colour script.

## Editing and rhythm

**Walter Murch, *In the Blink of an Eye* (1995, 2nd ed. 2001).** The Rule of Six: an ideal cut serves emotion (51%), story (23%), rhythm (10%), eye-trace (7%), the two-dimensional plane of the screen (5%) and three-dimensional space (4%). The ranking matters more than the numbers: never give up emotion before story. ([No Film School](https://nofilmschool.com/2016/11/6-rules-good-cutting-according-oscar-winning-editor-walter-murch), [UT Austin wiki](https://cloud.wikis.utexas.edu/wiki/spaces/rtf318/pages/80022510/Murch+s+Rule+of+Six))
→ §6: the order in which fixes are protected; eye-trace across transitions.

**James Cutting et al., "Quicker, Faster, Darker" (i-Perception, 2011).** Shot lengths in English-language films shortened steadily from 1935 to 2010; press coverage of Cutting's talks quotes averages of about 12 s around 1930 and about 2.5 s recently (secondary figures). ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3485803/))
→ Context for the 1.5–3.5 s average shot of cut-based reels, and a reminder that a continuous world with few cuts is a deliberate alternative.

## Sound

**Michel Chion, *Audio-Vision: Sound on Screen* (1990; English 1994).** *Synchresis*: the irresistible weld between a sound and a visual event that happen at the same moment, even when they are unrelated. *Added value*: sound enriches an image so well that the meaning seems to come from the image itself. ([FilmSound.org](https://filmsound.org/philips.htm), [Chion, "Projections of sound on image" (PDF)](https://dalena.github.io/art5001/supplements/MICHEL_CHION_PROJECTIONS_OF_SOUND_ON_IMAGE.pdf))
→ `hits` in the beat sheet, the sync check in `scan.py`, "accent, don't narrate".

**Randy Thom, "Designing a Movie for Sound" (1999).** Sound planned only after the picture is locked rarely becomes organic to the film; taking sound seriously means letting sound ideas shape decisions in the other crafts. ([FilmSound.org](https://filmsound.org/articles/designing_for_sound.htm))
→ The sound lane is filled in the beat sheet, before the build. The koi reel's sound lesson ("Without it, no weight") is staged by taking the bed away.

## Platform

**Instagram ranking.** Adam Mosseri named three signals in January 2025: watch time, likes per reach and sends per reach, with sends weighing slightly more for reaching people who don't follow you. No official change to that list was found as of late 2026. ([summary of the statements](https://www.dataslayer.ai/blog/instagram-algorithm-2025-complete-guide-for-marketers), [tracker](https://keywordseverywhere.com/news/instagram-algorithm-updates/))
→ §1 "the send". The video is designed so someone forwards it with a sentence.

**Originality (30 April 2026).** Accounts that mainly share content they did not create or meaningfully transform are no longer recommended to non-followers; reposts still reach existing followers. Mosseri suggested remixing, adding your own words or commentary, or using the repost button or a collab for credit. ([Tubefilter](https://tubefilter.com/2026/04/30/instagram-removes-algorithm-recommendations-repost-content-aggregator), [PetaPixel](https://petapixel.com/2026/04/30/new-instagram-policies-target-reposted-content/))
→ House rule: remakes are rebuilt, re-worded and credited.

**Safe zones and crops.** Meta publishes Reels safe zones as percentages: about 14% at the top, 35% at the bottom, 6% at each side, with the action rail over the right side of the lower 40%. The profile grid shows a 3:4 crop (1080×1440) of a 9:16 cover. Third-party conversions; overlays vary by device. ([Hopper HQ](https://www.hopperhq.com/blog/instagram-reel-size/))
→ The vertical composition bands in `lanes.md`.

**Hooks and retention.** Vendor benchmarks agree on the shape, not the numbers: a large share of viewers leave in the first three seconds (figures range from about 45% to 65%), and the hook should land within about a second on Reels. Treat these as direction, not targets. ([grow-it](https://www.grow-it.se/en/resources/short-form-video-retention-benchmarks), [Viralo](https://viralo.studio/blog/video-retention-rate-benchmarks-2026))
→ §3 numbers: frame 0 is a picture, motion by 0.3 s, three events in 3 s, payoff by 2–3 s.

**Reading speed.** Netflix caps English subtitles for adults at 20 characters a second (17 for children's shows), and eye-tracking studies find comprehension falls as subtitle speed rises. ([Szarkowska et al., review](https://pmc.ncbi.nlm.nih.gov/articles/PMC6007935), [CaptionX analysis](https://caption-x.com/blog/subtitle-reading-speed-study))
→ The caption limits: at most 24 characters a second when the text echoes the voice (the ear helps), at most 15 when text stands alone and competes with the picture.

## The reference reel

The koi reel ("Why do your Claude animations look cheap?") is the worked example of all of the above in 39 seconds: see `koi-teardown.md` and `../examples/koi-direction.json`.
