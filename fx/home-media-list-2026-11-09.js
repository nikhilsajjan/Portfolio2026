/* Home media iterations (2026-11-09). Local only.
   index_2026-11-09_v13.html?it=<id> shows the work rows with project images;
   hovering one plays its loop (assets/previews/loops/<key>-<theme>.mp4). On
   phones, which can't hover, the loop nearest the middle of the screen plays.
   With a layout on, the summaries show all the time and hover changes
   only the image (2026-11-10). Mixable: ?it=<layout>,<add-on>,<add-on>. One layout at a time (the last
   one wins); add-ons stack on any layout. Index: home_media_iterations.html. */
window.HMM_LIST = [
  { id: 'current', kind: 'base', group: 'Baseline', name: 'Live home (no images)',
    what: 'The live home as it is: giant titles and no images until you hover, when a still image trails the cursor. Here to compare against.' },

  /* ---------- layouts: where the image sits ---------- */
  { id: 'thumb-left', kind: 'layout', group: 'Beside the title', name: 'Thumbnail before the title', place: 'row',
    what: 'A 16:9 thumbnail leads each row, the giant title beside it. Hover the row and the thumbnail plays.',
    phone: '96px thumbnail on the left of each row.' },
  { id: 'thumb-end', kind: 'layout', group: 'Beside the title', name: 'Thumbnail at the end', place: 'row',
    what: 'The title keeps the left edge; the thumbnail sits at the right end of the row, after the tags.',
    phone: '96px thumbnail on the right.' },
  { id: 'inline-chip', kind: 'layout', group: 'Beside the title', name: 'Image inside the title line', place: 'title',
    what: 'A small image chip sits in the line of type, after the title. Hover and it stretches wide and plays.',
    phone: 'Same, the chip sized to the 34px titles.' },
  { id: 'peek', kind: 'layout', group: 'Beside the title', name: 'Peeking card', place: 'row',
    what: 'A tilted card peeks from the right of each row, like the post-its. Hover pulls it out straight, bigger, playing.',
    phone: 'Smaller tilted card on the right; the one in the middle of the screen straightens and plays.' },

  { id: 'band', kind: 'layout', group: 'Under the title', name: 'Band that opens', place: 'afterhead',
    what: 'A thin strip of the image under every title. Hover opens it to a full frame and it plays.',
    phone: 'The strip in the middle of the screen opens and plays.' },
  { id: 'row-bg', kind: 'layout', group: 'Under the title', name: 'Image behind the row', place: 'row',
    what: 'The image fills each row faintly, in grey, behind the giant title. Hover brings its colour up a little and plays it behind the type.',
    phone: 'Same; the row in the middle plays.' },
  { id: 'in-letters', kind: 'layout', group: 'Under the title', name: 'Image inside the letters', place: 'letters',
    what: 'The giant titles are windows: the image shows through the letters. Hover and the loop plays inside the type.',
    phone: 'Same at 34px; the title in the middle plays.' },

  { id: 'split-stage', kind: 'layout', group: 'Beside the list', name: 'List + sticky stage', place: 'stage',
    what: 'Titles on the left half, one large frame on the right that holds still. It shows the first project; hovering a row swaps it in and plays.',
    phone: 'Each row gets its image full width above the title.' },
  { id: 'follow', kind: 'layout', group: 'Beside the list', name: 'Thumbnails + loop follows the cursor', place: 'row',
    what: 'Small thumbnails at the row ends; on hover a large playing loop trails the cursor, eased.',
    phone: '96px thumbnails on the right.' },

  { id: 'cards-2', kind: 'layout', group: 'Cards', name: 'Two-column cards', place: 'row',
    what: 'Every project becomes a card: image, title, company, tags. Two across. Hover plays.',
    phone: 'One column of cards.' },
  { id: 'cards-3', kind: 'layout', group: 'Cards', name: 'Three-column cards', place: 'row',
    what: 'Three across, smaller titles: everything on one screen.',
    phone: 'One column of cards.' },
  { id: 'stack', kind: 'layout', group: 'Cards', name: 'One big frame per project', place: 'row',
    what: 'A full-width 16:9 frame per project with the title under it. A long, image-led scroll.',
    phone: 'Same; the frame in the middle plays.' },
  { id: 'strip', kind: 'layout', group: 'Cards', name: 'Sideways strip', place: 'row',
    what: 'Tall cards in a row you scroll sideways (trackpad, shift + wheel or drag the bar). Snaps card by card.',
    phone: 'Swipe sideways; the card in the middle plays.' },
  { id: 'bento', kind: 'layout', group: 'Cards', name: 'Bento', place: 'row',
    what: 'A grid of mixed sizes: the first project takes a big tile, the rest smaller ones. Projects without images get a dot tile.',
    phone: 'Two columns, the first tile full width.' },

  /* ---------- add-ons: stack on any layout ---------- */
  { id: 'm-gray', kind: 'mod', group: 'Add-ons', name: 'Grey until played',
    what: 'Images sit in greyscale; colour comes in when the loop plays.' },
  { id: 'm-dots', kind: 'mod', group: 'Add-ons', name: 'Seen through the dot grid',
    what: 'Images show through square dots, like the grid at the top. Hover and the dots grow until the loop fills the frame.' },
  { id: 'm-dim', kind: 'mod', group: 'Add-ons', name: 'Dim the others',
    what: 'While one row plays, the other images fade back.' },
  { id: 'm-progress', kind: 'mod', group: 'Add-ons', name: 'Progress line',
    what: 'A thin line along the bottom of the playing image shows where the loop is.' },
  { id: 'm-label', kind: 'mod', group: 'Add-ons', name: 'Play label',
    what: 'A small mono label in the corner: "▶ loop", then "■ playing".' },
  { id: 'm-scale', kind: 'mod', group: 'Add-ons', name: 'Push in',
    what: 'The image eases in a little (4%) inside its frame while it plays.' },
  { id: 'm-square', kind: 'mod', group: 'Add-ons', name: 'Square crops',
    what: 'Thumbnails and cards crop square instead of 16:9.' },
  { id: 'm-hold', kind: 'mod', group: 'Add-ons', name: 'Keep the last one playing',
    what: 'Leaving a row doesn’t stop its loop; it plays on until you hover another.' },
  { id: 'm-inview', kind: 'mod', group: 'Add-ons', name: 'Play without hovering',
    what: 'On desktop too, the image nearest the middle of the screen plays as you scroll, no hover needed.' },
  { id: 'm-cursor', kind: 'mod', group: 'Add-ons', name: 'View cursor',
    what: 'Over a project, a small "view ↗" chip in the accent colour follows the pointer.' }
];

// suggested mixes for the combine panel
window.HMM_MIXES = [
  ['thumb-left', 'm-gray', 'm-dim'],
  ['split-stage', 'm-progress', 'm-label'],
  ['in-letters', 'm-hold'],
  ['cards-2', 'm-dots', 'm-scale'],
  ['band', 'm-progress'],
  ['follow', 'm-gray', 'm-cursor']
];
