---
title: "Interactive Map"
description: "What the City's 100% design plans change on Colorado Boulevard in Eagle Rock, street by street, and every stop on the full BRT line."
layout: "map"

# The story tab. Each chapter is one screen: a question, a short answer, and a map showing only what the text talks about.
# scene: turns, mixed-eastbound, mixed-westbound, one-lane or parking (drawn by static/js/story-map.js)
# bounds: [west, south, east, north] zooms in and turns on street and school names. Leave it out to show all of Colorado.
# phone_bounds: the same, but closer in, so names fit on a phone screen.
chapters:
  - id: left-turns
    short: "Left turns"
    title: "Where can you still turn left?"
    scene: turns
    text: |
      Under the City's plans, 15 cross streets would have **no left turns**. You could only turn right, going in or coming out. Six more would keep only some left turns.

      **What it means:** to reach a street marked with a red ×, you may have to drive past it, then make a U-turn or loop around the block.

      The next two maps zoom in on the schools closest to Colorado.
  - id: dahlia-heights
    short: "Dahlia Heights"
    title: "Left turns near Dahlia Heights and Eagle Rock Montessori"
    scene: turns
    bounds: [-118.2018, 34.1376, -118.1938, 34.1406]
    phone_bounds: [-118.2000, 34.1378, -118.1946, 34.1403]
    text: |
      **Dahlia Heights Elementary** is on Floristan Ave, which would have no left turns.

      - **Coming from Pasadena:** you couldn't turn left onto Floristan. You would turn at Loleta, or go past and make a U-turn at Dahlia Dr.
      - **Leaving toward Glendale:** you couldn't turn left from Floristan onto Colorado.

      **Eagle Rock Montessori** is on Colorado, between Los Robles and Mt. Helena. Neither corner would have left turns. The closest left turns are at Eagle Vista Dr.
    link: "/schools/#dahlia"
    link_text: "See the Dahlia Heights drop-off routes"
  - id: st-dominic
    short: "St. Dominic & Eagle Rock Elementary"
    title: "Left turns near St. Dominic and Eagle Rock Elementary"
    scene: turns
    bounds: [-118.2168, 34.1357, -118.2078, 34.1405]
    phone_bounds: [-118.2153, 34.1357, -118.2101, 34.1402]
    text: |
      Caspar Ave leads from Colorado toward both schools. Under the plans, you couldn't turn left from Colorado onto Caspar in either direction.

      **What it means:** drivers who turn left at Caspar would use N. Maywood Ave or Eagle Rock Blvd instead. That puts more cars on the blocks around St. Dominic, where children walk to school.
    link: "/schools/#eagle-rock"
    link_text: "See the Eagle Rock Elementary drop-off routes"
  - id: mixed-flow
    short: "Buses in traffic: east"
    title: "Driving east: where do buses share the road with cars?"
    scene: mixed-eastbound
    text: |
      **Mixed flow** means buses use the same lanes as cars. Everywhere else, buses get a lane of their own.

      Driving toward Pasadena:

      1. Buses have their own lane from the Glendale line.
      2. Mixed flow **starts** near Ellenwood Dr.
      3. It **stops** at El Rio Ave. The bus lane comes back, and cars go from two lanes to one.
      4. It **starts** again just past Holbrook St and continues to the 134.

      **What it means:** the City's own plan already has buses and cars sharing lanes on part of Colorado.
    link: "/concerns/#mixed-flow"
    link_text: "Why neighbors are asking for more mixed flow"
  - id: mixed-flow-west
    short: "Buses in traffic: west"
    title: "Driving west: where do buses share the road with cars?"
    scene: mixed-westbound
    text: |
      Driving toward Glendale:

      1. Buses share the road with cars coming off the 134.
      2. Mixed flow **stops** at Linda Rosa Ave, where the bus lane begins.
      3. It **starts** at El Rio Ave.
      4. It **stops** near Ellenwood Dr.
      5. It **starts** again near Broadway and continues to the Glendale line.
    link: "/concerns/#mixed-flow"
    link_text: "Why neighbors are asking for more mixed flow"
  - id: one-lane
    short: "One car lane"
    title: "Where does Colorado drop to one car lane?"
    scene: one-lane
    text: |
      Today, Colorado has two car lanes each way. For about a mile, from Eagle Rock Blvd to Holbrook St, the plans leave **one lane each way**. Local buses would stop in that lane, so cars would wait behind them.

      - **Driving east,** the single lane starts sooner, at El Rio Ave.
      - **Driving west,** it starts at the 134.

      **What it means:** some drivers are likely to cut through on Las Flores Dr and Hill Dr to get around the backup. Las Flores only has room for one car at a time.

      South of Colorado, the likely cut-through is Merton Ave from Ellenwood Dr to Maywood Ave, then Chickasaw Ave to Argus Dr. Drivers could reach it on Ellenwood, Eagle Rock Blvd or Maywood. It passes St. Dominic School.
    link: "/concerns/#las-flores"
    link_text: "Read more about Las Flores Drive"
  - id: parking
    short: "Parking"
    title: "Where would street parking go away?"
    scene: parking
    text: |
      Metro counts 334 street parking spaces along the route in Eagle Rock today. After the project there would be **136**. That is a net loss of 198, or about 6 in every 10.

      - **West of College View and east of Dahlia,** almost every space goes.
      - **Around Eagle Rock Blvd and N. Maywood,** most spaces stay.

      **What it means:** customers, patients and people going to worship would have fewer places to park near the door, and more of them would look for parking on side streets.

      The map also shows popular businesses, places of worship and schools. These are the places people come to Eagle Rock to visit. With fewer parking spaces, they would be harder to get to and enjoy.

      Tap a red, gray or blue curb to see how many spaces it has. Tap any icon to see what's there.
    source: "Counts are the totals printed on Metro's parking sheets (V&A Inc., Aug. 2026). The curb-by-curb labels on the same sheets add up to 6 more removed spaces. Curb positions are approximate."
    link: "/concerns/#parking"
    link_text: "Why parking matters to local businesses"
---
