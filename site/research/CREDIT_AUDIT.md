# KnackHound catalog attribution

Reviewed November 19, 2026 against the catalog registry, local source records, and public project files.

- All 133 pinned skill entry points matched the bytes fetched from their recorded GitHub commit and path. Their credits link to those pinned sources. Repository names identify the publishing project.
- Twelve entries outside the pinned set have recovered upstream project credits. The [verified source map](../lib/verified-skill-sources.json) records the repositories and paths. Six matched the published instruction text. For Graphify, Grilling, Algorithmic Art, and the three HyperFrames entries, the current public files identify the projects, with differences between some current upstream revisions and the local copies.
- Gravitas is published by `udaysharmadev/Gravitas`. Its instruction text matched the public file. The repository credits Uday Sharma as maintainer and lists contributors. [Repository credits](https://github.com/udaysharmadev/Gravitas#contributors)
- One entry links to its original Notion page. The other 46 local catalog copies display “Original source unverified.” Their source records do not establish an author.
- The 157 resource cards link to their recorded source URL and display the repository or site hosting the project. The automated URL check returned 149 successful responses, five redirect responses, two HTTP 403 responses, and one HTTP 404 for a HEAD request. The PortSwigger page associated with the HEAD 404 was separately confirmed to load. An HTTP response is evidence about the link, not authorship.
- Every skill displays individual catalog artwork generated from its title and identifier. Gravitas has a checkmark motif inspired by its verification workflow. Resource cards use a source-provided preview when a distinct cached image is available, with catalog artwork for missing or shared previews.

## Motion reference

Reviewed the [Awwwards Animation gallery](https://www.awwwards.com/websites/animation/) after scrolling and the opening sequence on [Patike](https://www.patike.ch/). Patike uses its own brand mark as part of the opening experience. KnackHound's intro uses the approved KnackHound wordmark with a short GSAP reveal, once per browsing session. Catalog covers reveal as they enter the viewport in grid view.
