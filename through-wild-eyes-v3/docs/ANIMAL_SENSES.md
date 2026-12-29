# Animal senses: how each animal perceives the world

Research notes behind the animal vision views (Phase 10). Each view is a game visualisation built on these findings, not a
claim of exactly what the animal sees. "Evidence" says whether a finding comes from the species itself, a close relative,
or an inference from related animals. Collected December 2026.

| Animal | Active | Leading senses | Colour vision | Evidence |
|---|---|---|---|---|
| Grey-headed flying-fox | Night | Sight, smell, memory of places | 2 cone types; cones about 0.5% of light cells | Close relative (genus *Pteropus*) |
| Sulphur-crested cockatoo | Day | Sight | 4 cone types, one tuned to ultraviolet | Close relative (parrots, macaws, cockatoos) |
| Laughing kookaburra | Day | Sight tuned to movement | 4 cone types, 5 oil-droplet types | This species |
| Australian white ibis | Day | Touch at the bill tip, then sight | Bird norm of 4 cone types (not measured) | Close relative (genus *Threskiornis*) |
| Pacific black duck | Day and dusk | Near all-round sight, bill touch | 4 cone types, reaching into near-ultraviolet | Close relative (mallard) |
| Common brushtail possum | Night | Smell, whiskers, dim-light eyes | At least 2 cone types; rods dominate | This species |
| Eastern water dragon | Day | Sight tuned to movement, light-sensing third eye | Likely 4 cone types including ultraviolet | Inferred (related dragons) |

## Grey-headed flying-fox (vision view built)

- Does not echolocate; finds its way by sight and smell [1].
- Large, forward-facing eyes with binocular vision; mirror-like retinas reflect light back through the eye [2].
- Two cone types (blue, and green middle-to-long-wave); cones are about 0.5% of photoreceptors (people about 5%). Cones may
  help a roosting bat spot predators by day; at night all mammals see with rods, which carry no colour [1].
- Finds known and new feeding trees by smell; remembers feeding sites, roosts and even roost branches; uses rivers and roads
  as landmarks [2].

**In the game** (`js/vision.js`): after the normal frame is drawn it is copied and redrawn through a filter. At night: rods
only, one channel weighted towards blue-green light, a slight blue-grey tint and a little brighter. By day: a protanope-style
two-cone colour model (Machado et al. 2009) with colour muted to half. Detail is softened (two bilinear taps). The scent glow
of trees in flower is drawn in colour on top. Artistic licence: the visible scent glow.

## Sulphur-crested cockatoo

- All 14 long-lived parrots, macaws and cockatoos tested have ultraviolet-sensitive pigments; found across the parrot order [3].
- The fourth cone peaks at about 355–380 nm in parrots, but in violet (388–435 nm) in most other birds [4].
- The crest fluoresces under ultraviolet light; fluorescent feathers in Australian parrots are display feathers [5]. In
  daylight, ultraviolet reflection matters more than the glow [6].
- Budgerigars, the only parrot measured, see flicker up to about 82–93 Hz (people 55–72 Hz in the same test); small
  insect-catching songbirds reach 130–145 Hz [7]. No measurement for cockatoos: keep any slow-motion effect mild.

**Planned view:** full colour plus a false-colour "ultraviolet" tint on other cockatoos' crests; wide view. The tint is
licence: no screen can show a colour people lack.

## Laughing kookaburra

- Retina mapped; the geometry suits hunting from a perch above the ground [8].
- Two foveae per eye: the side-facing one is sharper and spots prey; the forward one shares a binocular view and tracks the
  prey as the bird drops. In kingfishers the two sit up to 52° apart (eagles about 15°), lining the forward view along the
  beak. Four single cone types plus a double cone, with five kinds of oil droplets [9].
- A related kingfisher picks out movement early in the retina and keeps its head very still while watching [10].

**Planned view:** perched, a still scene with moving prey outlined; diving, a narrow sight line along the beak.

## Australian white ibis

- Remote touch: pits in the bill-tip bone hold clusters of touch receptors that sense vibrations of moving prey, and pressure
  from hard-shelled prey, in the substrate. Found in 11 ibis species from 8 genera, including *Threskiornis*; more aquatic
  species have larger, denser organs [11].
- Colour vision not measured; the bird norm of four cone types is assumed.

**Planned view:** while probing, the view dims and buried prey shows as pulses near the bill tip.

## Pacific black duck

- Mallards (a close relative) have a 360° sideways view and little binocular vision. Birds see fine detail two and a half to
  three times farther than people, and their eyes are sensitive to motion [12].
- Fourth cone likely violet-tuned (see [4]), so its ultraviolet is likely weaker than a cockatoo's.

**Planned view:** a squeezed near-360° panorama; movement anywhere flashes at the edges. The duck's Look sense now covers
288°; the research says 360°.

## Common brushtail possum

- Long-wave cones peak at about 544 nm and are most of the cones; short-wave cones are about 3–10%; rods peak at about
  500 nm. Night vision probably sets how sharp it sees, and cones are kept few [13].
- Marks its home range with scent from a chest gland; long whiskers, large ears, active at night [14].

**Planned view:** grainy, low-colour night; scent trails on branches (its own and rivals'); a whisker ring for close objects.

## Eastern water dragon

- A light-sensing third eye on top of the head that forms no image; can stay under water for up to two hours [15].
- Own eyes not studied. The tawny dragon has four cone classes, its ultraviolet cone (about 355–380 nm) inferred from its
  genes; diurnal lizards share this pattern [16]. In other lizards the parietal eye compares ultraviolet or blue light with
  longer wavelengths [17].

**Planned view:** bright, saturated colour; moving insects stand out; a drop in overhead light flashes a band at the top of
the screen (licence: what the third eye is used for is not settled). The cockatoo's Look sense now covers about 243°, a
figure with no measurement behind it.

## Sources

1. Fruit bats are not "blind as a bat", ScienceDaily, 2007. https://www.sciencedaily.com/releases/2007/06/070615093131.htm
2. Importance of flying-foxes, Queensland Government. https://www.qld.gov.au/environment/plants-animals/animals/living-with/bats/flying-foxes/about-flying-foxes/importance-of-flying-foxes
3. Carvalho et al., Ultraviolet-sensitive vision in long-lived birds. https://dro.deakin.edu.au/articles/journal_contribution/Ultraviolet-sensitive_vision_in_long-lived_birds/21018265
4. van Hazel et al. 2013, origins of UV/violet vision in passerines and parrots. https://pmc.ncbi.nlm.nih.gov/articles/PMC4029201
5. Parrots will fluoresce for sex, Science News. https://www.sciencenews.org/article/parrots-will-fluoresce-sex
6. Pearn et al., UV reflectance and fluorescence in budgerigar plumage. https://pmc.ncbi.nlm.nih.gov/articles/PMC1691307
7. Boström et al. 2017, the flicker fusion frequency of budgerigars revisited. https://pmc.ncbi.nlm.nih.gov/articles/PMC5263199/
8. Moroney & Pettigrew 1987, visual optics of kingfishers. https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_14666700
9. Kingfisher eyes (cover note). https://pmc.ncbi.nlm.nih.gov/articles/PMC1772125
10. Sharp-eyed kōtare, Local Matters. https://www.localmatters.co.nz/?p=68950
11. Cunningham et al. 2010, bill morphology of ibises suggests a remote-tactile sensory system. https://academic.oup.com/auk/article/127/2/308/5148387
12. A bird's-eye view, Ducks Unlimited. https://www.ducks.org/conservation/waterfowl-research-science/a-birds-eye-view
13. Vlahos et al. 2014, photoreceptor topography in the common brushtail possum. https://researchportalplus.anu.edu.au/en/publications/photoreceptor-topography-and-spectral-sensitivity-in-the-common-b/
14. Brush-tailed possums, NSW Environment. https://www.environment.nsw.gov.au/node/16511
15. Eastern water dragon, Toohey Forest Environmental Education Centre. https://tooheyforesteec.eq.edu.au/support-and-resources/teacher-resources/eastern-water-dragon
16. Yewers et al. 2015, cone sensitivity in the tawny dragon. https://cob.silverchair.com/jeb/article/218/10/1556/772/Spectral-sensitivity-of-cone-photoreceptors-and
17. Parapinopsin in the iguana parietal eye. https://pmc.ncbi.nlm.nih.gov/articles/PMC3375259
