# Changelog

Versions follow [semantic versioning](https://semver.org). The repository starts at 1.2.0. The two earlier versions were built before it existed, and they are described from the development notes.

## 2.3.1 — 2027-01-02

**Plugins**
- HLTB for Steam: in the library and in Big Picture its strip over a game's art is hidden while there is nothing but dashes in it, as its row on store pages already was. That is the case for games HowLongToBeat does not know, and for every game while the site turns the plugin away. The strip comes back with the first time in it.

## 2.3.0 — 2027-01-02

**Library**
- A game's page has three more layouts (from Discord), under *Game page: layout* in the Library tab. *Title* puts the logo, *Play* and the numbers in the middle of the art. *Dock* is a glass bar on the art's edge with *Play* in its middle. *Horizon* sets *Play* on the art's edge and mirrors the art below it, and the line between the two is your achievements. *Bar*, the page as it was, stays the default.
- *Horizon*: with every achievement unlocked, colours run along the whole line and light up the mirror. *Horizon: finished line* picks them: the theme's accent, the brightest colours of the game's art, or one of your own (*Finished line* in the Colors tab). *Transitions: Instant* keeps them still.
- *Horizon: player count* hides the number the Player Count plugin adds, for a cleaner page.
- Numbers that plugins put in the play bar stand in the same row in the new layouts. In *Dock* they go to the right of *Play*, and what a narrow window has no room for is left out. The rating of ProtonDB is a pill in the corner of the art.
- The words on *Store Page*, *DLC*, *Community Hub* and the other links of a game's page are readable again. Since Steam's client of 16 December they were a third of white.

**Speed**
- Three animations that Steam runs without end took a new frame at every refresh of the screen: the light in the progress bar, the blank tiles of Community Content, and the dots after *Syncing library*. They take far fewer frames now, which is less work for the computer while a game downloads.
- The store's front page: Steam's own page, folded away under the theme's, no longer runs its loading animations out of sight.

## 2.2.10 — 2026-12-31

**Speed**
- Scrolling where Steam draws without the graphics card (from Discord). The blurred art behind the window was worked out anew for every frame, and is now drawn once per picture. Measured with Steam's GPU acceleration off: the covers on the library home went from 13 frames a second to about 90, the game list the same, a game's page from about 10 to about 30. With acceleration on, nothing looks or moves differently.

## 2.2.9 — 2026-12-31

**Plugins**
- ProtonDB: the *Community Hub* button on the page of a game from a series no longer carries a rating. It was that of the series' hub, not of the game.

## 2.2.8 — 2026-12-31

**Store**
- The prices are back in the list of a game's DLC and on the pages of curators (from Discord). They stand beside the picture there, and the theme cut them off with its corners.
- *How long to beat* on a game's page is hidden while HLTB for Steam has no time to show, and comes back with the first one. Since about 10 December HowLongToBeat can turn the plugin away, and then every game stands there with a row of dashes.

**Community**
- Activity: the *+6* after a friend's row of games opens all of them, each with its name. By day it stands in the row as a cover of its own, and in *By friend* it does the same.
- Inventory: *Your new items*, which Steam shows after something has come, is a pane of the theme in place of a green bar over a grey box.
- Activity: a friend's new games are all there. Steam puts a picture to three of them and names the others in a line below, which the page did not read.

**Library**
- A game without controller support: the line through the controller crosses it again. The block had been given room at its edges, and the line had stayed where it was.

**Plugins**
- ProtonDB (unicxrn's plugin) has the theme's look. In the library its panel is one line over the play bar: the rating, the score, what it rests on, the anti-cheat. On a game's page in the store it joins the facts beside the cover, where it used to stand far below the price. In the store's lists each rated game has a small dot in its rating's colour.
- ProtonDB Library Badges has it as well: the dots before the names in the game list and in the library's filters, and its tile in the play bar.
- The panel with a plugin's settings: Steam's older switches, white fields and links in its own blue are in the theme's look, and a wide field or button stays inside its card.

## 2.2.7 — 2026-12-29

**Store**
- A DLC's page has the new layout. Until now it kept Steam's top, because a DLC has no library art of its own. Its scene is the art of the game it belongs to, its cover is the store's wide picture, and the game it needs is named over the price. Soundtracks, software and old games without library art get the layout as well, over their page's own background or their first screenshot.
- The reviews are back at the top of a game's page for those who use the SteamDB extension. Its row under Steam's reviews was taken for the last of them, and as it holds no verdict the poster showed none. SteamDB's rating now stands beside the reviews.
- The buttons that extensions add beside *Community Hub* (SteamDB, PCGamingWiki, Proton) stand in one row with it.

**Library**
- A hidden achievement: *Click to reveal spoilers* covers the words under it. The two lay over each other (#55).

**Community**
- A comment field has one ring when you write in it, not one inside the other (#55). The same for the search fields.
- *Friends in Common* has cards in the theme's look, tall enough for the third line of a friend who is in a game (#55).

## 2.2.6 — 2026-12-27

**Settings**
- The store and community options have a tab of their own, *Store & community*. They used to sit at the end of the *Library* tab. The names are the same, so what you chose stays chosen.
- The *Library* and *Store & community* tabs have headers: home, game list and friends, game page; store, community.
- In the settings window the cards end where the list of tabs above them ends, on short tabs as well.

## 2.2.5 — 2026-12-27

**Big Picture**
- Moving along the games on the home is smoother, for the same reason as the library in 2.2.4: about 136 frames a second where it was 115, and the longest pause on a step is 49 ms where it was 79. A game's achievements scroll a little faster too.

## 2.2.4 — 2026-12-27

**Library**
- Long lists scroll far more smoothly: the game list at about 79 frames a second where it was 26, a game's achievements at about 65 where it was 45. Since Steam's client of 16 December the theme's rules reach the client in a form the browser had to try on every element of the window, several hundred of them each time a row came in. The theme now puts them back into a form that is tried only where it fits.

## 2.2.3 — 2026-12-27

**Community**
- The market answers many times faster. Some rules looked at what a block holds and then painted the pieces inside it, and at every change the browser worked out all such pieces on the page anew: 78 ms on the market's front page, 35 in its search and 54 on an item's page, where it is 5, 2 and 6 now. A profile's list of games gains the same way.
- The market also opens with less work: about half a second of it on the front page, where it was over a second, and a third less on an item's page. The theme named the parts of the page one after another, and each name had the browser work the whole page out again.

**Look**
- *Buttons*: the bars of sections of a hub, a group and a Workshop take the shape too, as the buttons in them do.

## 2.2.2 — 2026-12-27

**Community**
- The Activity page no longer stays blank and falls back to Steam's own for people with many friends (#54). It started up Steam's comments for every post of the week before it drew anything; now it is drawn within a second or two from what is there, the other days join it as they arrive, and a post's comments start up when you open or rate it.
- *Rate up* on the Activity page leaves the page where it is, where it threw it to the bottom and loaded older days (from Discord).
- Community pages answer changes many times faster: what makes a sheet keep to its kind of page had the browser work out the whole page's styles anew at every change. Hubs, badges, profiles, discussions, the community home and the store's search gain the most.

**Store**
- *Store: game page* (Library tab): *Steam* brings back Steam's own layout of a game's page in the theme's colours, as it was before 2.1 (from Discord).

**Look**
- *Buttons* (Look tab): *Sharper* or *Square* for Play, the tabs, the chips, the fields and the other buttons, and for the accent that lights under them (from Discord). *Corners* keeps to panels and covers.

## 2.2.1 — 2026-12-24

**Community**
- Badges that are earned by tasks, such as Community Ambassador: their icons stood in one column, up to 28 of them, and stretched the badge and the one beside it over several screens (#52). They are lines of small icons under the badge now.

**Library**
- *Game list: hide button* leaves nothing behind (#53). With the list away its strip of glass is gone and the page goes on to the window's edge; the button comes out there when you point at the edge, at any height. With the list open the button is hidden until the pointer is near it. The list comes back where it was scrolled to.

**Settings**
- The theme's settings open as a window in the middle, wide enough for a description to fit on a line or two, where they were a narrow panel at the side (from Discord). The panel that leads to them is on the theme's dark ground.

## 2.2.0 — 2026-12-23

**Community**
- The games' hubs are in the theme. The game's art stands behind the head, the accent is the game's own, and the sections are one bar. Screenshots, artwork, videos and broadcasts fill their lines from edge to edge, each picture in its own shape, with the votes on it when the pointer is there. News opens on the latest one, large. Reviews stand three in a row, and guides have their categories and filters beside them.
- A hub's first page is laid out anew. On top is the game, as on its store page: its art, its cover and its logo, how many are playing and which of your friends do, and the ways to the store, the group chat and the stats. Then what is new in every section the game has: the latest news, screenshots and artwork, discussions, guides and reviews side by side, the Workshop and videos. Everything else popular this week stands below as a wall that grows as you scroll. The cards are Steam's own: they open over the page, and their votes work as before.
- Forums and topics, of a game and of a group: topics as rows of glass with what counts on the right, replies as cards, the forum's list, search and rules in one column beside them. The head and the bar are the hub's or the group's.
- Groups: the head takes its colours from the faces of the members. Overview, announcements, discussions, events with their calendar, members and comments are all dressed.
- The Workshop of a game, and an item's page: items, collections, guides, screenshots, artwork and videos, with their discussions, comments and change notes. Pictures are shown larger, in a file of that size.
- Steam's own forums, the search in any forum, somebody's posts, and the search for people that the field in the bar leads to.
- Where a hub's *View Stats* and *friends who play* lead: a game's global achievements, its leaderboards, and your friends with their hours.
- One review on a page of its own, and what a hub's card opens over the page: the picture with its comments, or the review.
- All of it is under the switch *Community: pages* (Library tab): *Steam* brings Steam's pages back. The new pages come with a full restart of Steam after the update.
- Pages with a wall of cards open faster and go on faster as you scroll: the cards stand at once and their pictures come into them, where one slow picture kept everything under *Loading*. The market's pages answer faster too.

## 2.1.3 — 2026-12-23

**Store**
- The filters over a game's reviews (*Review Type*, *Language*, *Playtime* and the rest): the letters came out doubled. Steam's lists are light and give their dark letters a white edge, which stayed under the theme's light ones (#51). The buttons, the slider and the circles in them are the theme's as well, and so is the typeface.
- The note at a *?* in those lists can be read, where it was light grey on light grey.

## 2.1.2 — 2026-12-22

**Community**
- Someone's profile: the menu behind *More…* and the list of past names open over the panels, where they came out behind them (#50).
- The friends on a profile: the cards are as tall as Steam's again. The picture and the level's badge were cut off at the bottom, and a level of four digits ran out of its badge (#50). Someone who is in a game has the game's name on the card, which was cut off too.
- Steam's older menus (*More…* on a profile, the game above the screenshots) have one frame instead of two and stand under their button, where they covered its lower edge.

## 2.1.1 — 2026-12-22

**Store**
- In the search, Steam's own card for the game under the pointer no longer comes out over the theme's panel, which says the same. It stays where there is no panel: with *Covers*, with *Filters* open and in a narrow window.
- The panel shows the row's small picture at once, until the large one is here, where it stood empty for a moment.
- A game that has a playtest as well: the poster and the bar at the bottom carry the game's own price and button. The playtest, which Steam puts first, stands further down; it takes the poster only where the game cannot be bought yet.
- What only some games' pages have is in the theme too: *Early Access Game* and *Coming Soon To Early Access* with the developers' word, *Report bugs and leave feedback*, *This game requires a VR headset*, the note about refunds, the choice of an amount, and a soundtrack's list of tracks.
- On the pages of bundles and packages, the games' tags and the sums can be read, where they were nearly black on the dusk.

## 2.1.0 — 2026-12-22

**Store**
- The front page is the theme's own. It opens on a scene: one game's art from the top of the window, its cover, name, reviews, tags and price. Under it stand the sections (*For you*, *Your wishlist*, *Deals*, *Top sellers*, *New*, *Upcoming*, and in a sale Steam's own, like *90% Off or More*) and twelve covers of the one that is open. A cover puts its game on the scene, and the page takes its colours; pressed again, it opens the game. Below: a shelf of your deals with the first one open, the best sellers and the new and popular as lists, your discovery queue, the low prices, your genres, and a shelf after a game you played. What you own, ignore or have excluded in Steam's preferences is left out, and so is what is for adults only. The rest of Steam's page, with its events and banners, is a button away at the end. New switch *Store: front page* (Library tab): *Steam* brings back Steam's page.
- The store's search is a catalogue: a table with the share of good reviews in figures, the release date and the price, sorted by its heads, and beside it the game under the pointer with its description and screenshots. Or a wall of upright covers, by the *Table | Covers* switch. *On sale*, *Not in library*, *Not on wishlist* and *No free games* are buttons over it, and *Filters* opens all of Steam's. Every genre, *See all* and *Open as a list* on the front page lead there. New switch *Store: search* (Library tab): *Steam* brings back Steam's page.
- On both, the store's menu is a pill of glass over the art. In the menu, a category with a name of four lines no longer runs out of its tile.
- A game's page opens on a scene: the game's art across the top and, on its lower edge, a poster. The game's tall cover stands beside its logo, what it is about, its reviews, its release date, its maker, its tags and its price, all on the first screen, and with HLTB for Steam its times are among them. The logo is the game's current one, as the library has it: the store's own copy is out of date for about half the games (Hades II's still says *Early Access*). Under the poster the trailers and screenshots play in one wide frame, with a quiet row of the pictures under it, the one on show edged in the accent. Theater mode, full screen, the trailer's settings and its seek bar take the theme too. Once the price has scrolled away, a bar comes up from the bottom with the game's price, its discount and Steam's own button (*Add to Cart*, *Play Game*…), which presses Steam's. A game with no art of its own, as most DLC, keeps Steam's top.
- A game's passport: one card at the top of the right column in place of the ten Steam stacks there. What the game can do, its controllers, its languages (yours first, with what each has: interface, audio, subtitles), its achievements, Metacritic and Points Shop items as numbers, its age rating, its details, its links and its awards.
- The reviews open on a scoreboard: the score in large figures with its verdict, the last thirty days with a small chart of their own, the count in every language, and a chart of the reviews month by month, good ones up and bad ones down. Under it the reviews take the page's whole width: the helpful in two columns, the recent in three.
- The system requirements are a table, minimum beside recommended, and next to it stands a card for this PC: its system, processor, memory and graphics card, a verdict (*Recommended*, *Minimum*, *Below minimum*), and the free space on each drive against what the game needs. Processors and graphics cards given by name are listed, not compared. What the PC is made of comes from Steam itself and goes nowhere else.
- The rest of a game's page, top to bottom: the section headings are underlined by a fine line in the accent, where Steam drew its blue gradient; *View All*, *See all updates*, *Compare Editions*, *See All*, the curators' *View all* and *Browse all reviews* are the theme's quiet buttons; *Read more* is a small button over a fade, where a slab cut the picture under it; the event a game is part of sits on dark glass with its *Explore event* button; the carousels' arrows are small round buttons of glass; a DLC's *New* is a chip in the accent; the age rating, the notice about a third-party EULA and the links under the details (*View update history*…) are the theme's cards and rows; the band of related games no longer ends in a hard edge above the reviews, and the lines beside the review score are faint.
- The wishlist can be a shelf of covers. New switch *Store: wishlist* (Library tab), and a *List | Shelf* switch on the wishlist itself, in the row with Steam's *Options* and *Sort by*. The shelf shows every game on the list, in the list's order, with its sort, filters and search. Each cover glows in its own colours and carries its price and discount. Point at one, and it rises and shows the release date, the reviews, three tags and Steam's own *Add to Cart* (or *In Cart*) and *remove*. A game with no upright cover shows its wide one. *Last used* (the default) opens the wishlist the way you left it, *List* and *Shelf* always open it that way, and *Off* keeps Steam's list with no switch.
- On the wishlist's list, the card under the pointer takes on its game's art, faintly, from the right.
- A game's store page takes the game's current art, and its colours from it. Newer games keep each picture under an address of its own, and the theme took the old one, which holds an out-of-date picture for some games and nothing for others (as #46 was in the library).
- The wishlist, the cart and the charts no longer fall back to Steam's look now and then. When Steam draws one of these pages anew, it takes away the classes the theme puts on the page; the theme puts them back at once.
- The store's menu bar takes the theme the moment it appears, where Steam's blue band and *Cart* button could show for a moment (#36).

**Community**
- The Activity page is the theme's own (#30). It opens on a scene: the game most active among your friends this week, with its art, its cover and who did what with it, and four more beside it, a press away. Under it stand who is playing now and who is online, Steam's own field for a status, and the feed. *By day*, each day is a mosaic: what happened with one game that day is one tile with its art, many games at once are a row of covers, and new friends, workshop items, screenshots, reviews and statuses have tiles of their own. *By game* and *By friend* show the same days gathered the other way. Buttons over the feed leave one kind: new games, achievements, first launches, wishlists, new friends, workshop, screenshots, reviews, statuses. An achievement fewer than one player in ten has is ringed in gold, with its share. *Rate up* presses Steam's own button; comments, screenshots and reviews open Steam's own entry over the page. *My activity* is drawn the same way. New switch *Community: activity* (Library tab): *Steam* brings back Steam's page.
- The rest of the COMMUNITY menu and of the menu under your name is in the theme too. New switch *Community: pages* (Library tab): *Steam* brings back Steam's pages, untouched.
  - One bar of pages stands at the top of each, with a search for people, in place of a menu that has to be opened from the title row.
  - The community's home is a mosaic, with the games of your hubs as covers. Discussions show your recent games as tiles with their art. The Workshop's home is a grid of covers. The market and your games, which Steam builds anew, take the theme's colours, rounded cards and accent.
  - Friends, groups and invites, badges with each game's art behind its set, a set's own page, the inventory with the item beside the grid, trade offers and both histories, a game's achievements, content of every kind, reviews, all the comments of a profile.
  - A profile keeps its owner's background, artwork and columns exactly where they are, because people cut one to continue the other. Its panels are glass, with a tint of the owner's profile colour.

**Settings**
- The new switches of the store and the community say that Steam has to be restarted after a change. Millennium offers to reload the interface only, and the web pages keep the old setting until Steam starts again.

## 2.0.17 — 2026-12-21

**Steam's client of 16 December**
- A game's *Activity* feed: each entry is the theme's rounded card again, where it was Steam's grey box (#49). Millennium's table gives the entry another module's class, and the theme names the client's own now.
- A game's achievements page takes the theme again. The client builds it anew, and Millennium's table has no name for it at all. The sheet is dusk, the "N of M unlocked" bar is in the accent, and the close button is the theme's. The friends bar, the filters, the search field and the hidden-achievements card are rounded and dusk, where they were Steam's slate. The switches light up in the accent.

**Library**
- On a game's page, the *Controller* block stands on the same rounded slab as the achievement summary beside it (#49).
- New setting *Library home: background* (Library tab). With *Background → Game art*, the library home can be plain dusk while game pages keep their art (#47).

## 2.0.16 — 2026-12-20

**Steam's client of 16 December**
- The library filters can be seen again (from Discord). The button beside the game list's search lit up, but its panel was cut off at the edge of the list, out of sight.
- *Home* and *Collections* over the game list are lit in the accent while you are on them, and so are the list's two filters (recently played, ready to play) when they are on, where they were Steam's blue.
- In a game, with *Overlay panels → Glass*, a panel pinned over the game drops its ground and shows the game round it again (#20).
- In the list's drop-down, a row that is switched off no longer lights up under the pointer.

## 2.0.15 — 2026-12-19

**Steam's client of 16 December**
- The home's *Continue* banner, and the art and colours behind the home, are the game's current ones again (#46). The client has a new address for that art, and the theme was left with the old one, which holds an out-of-date picture for some games and nothing for others. The overlay's colour, a pinned game and the sign-in screen's slideshow took the art the same way.
- In Big Picture, a game's page takes that game's art and colours again, where it kept those of the game before.

## 2.0.14 — 2026-12-19

**Store**
- The home takes the theme during a seasonal sale. The tall covers under the sale's art are rounded, and the card that slides up over them is dusk with round tags, where it was Steam's blue; "90% off or more" stands on a pane of the theme's, not on a blue slab.
- The banners of the Steam Awards and the Year in Review have the shape of the Discovery Queue's: rounded, without the thick edge, the button in the accent. Their art stays.
- Last month's top releases: the covers behind them are tinted with the accent and dimmed, where they were bright blue.
- "LIVE" on a cover, a bundle's own discount struck out beside the sale's, and the two check boxes over *Top Sellers* have the theme's look.

## 2.0.13 — 2026-12-19

**Steam's client of 16 December**
- The game's art is back behind a game's page and the library home (#45). Steam's update renamed its classes; Millennium gives the theme's class names their new ones, but its table misses a few, and Steam's grey ground covered the art.
- *What's New shelf* switched off hides the shelf again (from Discord).
- Big Picture takes the theme again. Its options (*Big Picture*, *Big Picture home*, *Big Picture hours chip*) were picked by the class on Big Picture's window, which the new client names by hash, and Millennium does not rename classes in a theme's options: they name both now, and the window's title as well. Its settings and a game's page had Steam's ground over the art as well.
- In a game, the overlay's panels take *Overlay panels → Glass* again, and the desktop dialogs' near-opaque ground, which the new client let through to them, is kept off them again.
- Notification toasts are rounded glass again, and the URL bar's buttons and the workshop and trading-card rows on a game's page keep their look: the theme found them by parts of Steam's old class names, which the new client no longer has.

**Library**
- Under a piece of news, rating, discussing and sharing are one row of buttons. Each group stood on a plate of its own; in longer languages the second dropped under the first, plate against plate, and the third stretched beside them.
- A game's card inside a piece of news has the look it has in the store: rounded, with the discount in the accent and no blue label.
- On a game's page, the bar in the achievement summary is in the accent, where it was Steam's blue on black, and the square corners behind the summary are gone. They were a frame Steam draws round every section of that column.

## 2.0.12 — 2026-12-08

**Library**
- A game can be pinned (#44). Point at the art on its page: a pin comes up in the top left corner. Pinned, that game's art and colours are the theme's for the whole client, on every page, in place of the game in view, and stay so between sessions. The pin stays lit on that game's art; pressing it again lets the game go.

## 2.0.11 — 2026-12-07

**Store**
- On a game's page, the bar with *Add to wishlist* and *View your queue* lost the dark corners round it. Its rounded card sits in a square dark box of Steam's that is exactly as large, and that box showed at the card's corners (from Discord).

## 2.0.10 — 2026-12-05

**Store**
- A game's page stands on the theme's art alone again. Steam has started laying one of the game's screenshots behind the top of the page, twice (a blurred copy and a faint one) in a block of fixed height, with a dark glow under the trailer. Over the theme's art they left a ledge across the page where they end and blotches in the dark corners (from Discord).

## 2.0.9 — 2026-12-04

**Library**
- The button that comes up on a cover (Play, or Download for a game not installed) is at the bottom right. At the bottom left, where Steam has it, it covered the number of copies your family owns. That badge and the download icon of a game not installed now stay together at the left; Steam put the icon at one end of the row or the other, cover by cover (#43).
- *Game list: hide button* works beside the store and the other web pages too, when *Store: game list* is Pinned. Tucked away in one place, the list is tucked away in the other (from Discord).

**Look**
- *Corners* has a new value: Square (from Discord).

**Menus**
- A menu in a window of its own (a friend's menu, the account menu, the menus of the top bar) is solid. Its glass had nothing behind it to blur and let the window under it read through, sharp.
- On Linux, menus lost their black corners. Linux draws these windows opaque, so there the menu fills its window, with square corners (#42).

**Friends**
- An avatar frame round your own picture at the top of the friends list is whole. It was clipped to a square, and with chats docked to the friends list its right side was cut off (from Discord).

**In-game overlay**
- With Steam's *Show toolbar as list view* (Settings → In Game), the toolbar is one glass panel round all its rows. The panel was drawn behind the first row only, and the rest hung over the game (from Discord).

## 2.0.8 — 2026-11-30

**Theme language**
- Italiano, translated by @MakinDay ([#41](https://github.com/Yareli0i/glass-dusk/pull/41)) and read through by @DarkAxel09: Look → Theme language → Italiano puts the library home's header, the Big Picture chip and the dates in Italian. Hours are a word there, as the Italian Steam client writes them: "54 ore giocate".

**Game page**
- A logo at the bottom of the art no longer fades out with it. The fade into the glass is on the picture alone, as it already was with HLTB for Steam installed (from Discord).
- New switch *Game page: art edge* (Library tab): *Sharp* ends the art in a clean line above the bar instead of fading it into the glass.

## 2.0.7 — 2026-11-28

**Theme language**
- Español, translated by @SoulSolDieR74 ([#40](https://github.com/Yareli0i/glass-dusk/pull/40)): Look → Theme language → Español puts the library home's header, the Big Picture chip and the dates in Spanish.

## 2.0.6 — 2026-11-28

**Library**
- New switch *Game list: hide button* (Library tab, off by default). A button on the game list's edge tucks the list away to a thin strip of its glass and brings it back; the home or the game page takes the width. It is remembered between sessions, and with the list on the left it works the other way round (#37).

**Store**
- On the store's front page, the small deals in *Discounts & Events* showed only their prices: their pictures had shrunk to nothing. The row under the deals (an event, a featured developer) was squeezed and cut off as well (from Discord). Steam had added a level inside the carousel, and the theme's rules for it counted levels. The theme now marks the deals itself, so a change in that nesting no longer breaks them.

## 2.0.5 — 2026-11-27

**Plugins**
- **Friends Panel**, the plugin that docks Steam's friends list beside the library, is a third pane of glass next to the game list: the same gaps, corners, fill and lit edge. The friends window's grey bars in its header and foot are gone, and its rail of avatars (the dock collapsed) fits the pane.
- The dock's colours follow the window at once. The plugin copied the theme's colours into the dock every half minute, and copied the theme's defaults rather than the Colors tab, so the dock wore an earlier game's accent, or the default blue.
- The store page no longer covers the dock, and with *Store: game list* on, the list beside the store moves out from under it. On a web page the dock no longer runs over the tabs and the foot bar.
- The still hides the dock along with the rest of the client; the dock had stayed on top of the picture.
- New switch *Friends list side* (Library tab): Right or Left. On the left, a chat opened on the STORE or COMMUNITY tab still appears on the dock's left side: the plugin places that window itself.

**Store**
- Store pages no longer appear in Steam's own style for a moment before the theme (#36). The store's styles waited for a mark the theme's script sets, and Millennium runs that script only once the whole page has been parsed. The stylesheet now recognises a store page by itself until the script has run, so the page is drawn in the theme from its first frame. A few details that belong to one kind of page (the front page's shelves, reviews, the points shop) still arrive with the script a moment later.

**Friends**
- Friends in *Quick access*, the row pinned above the list, show their status by colour again (#39): blue online, green in a game, grey offline, a little dimmer while away. The theme had given every name the same white.

## 2.0.4 — 2026-11-16

**Plugins**
- [Command Palette](https://github.com/NotAmiru/Steam-Command-Palette) (Ctrl+K: games, Steam pages, actions, the store) takes the theme's colours: the menus' glass, the field with the accent's hairline while you type, results as rounded rows in the accent's wash, matched letters in the accent. Before, it stood with no ground at all over the page behind it, and its selected row was white with white text on it.
- With *Plugins → Plugin's own* the palette keeps the grey Steam gives its menu window; the theme had cleared that too.

## 2.0.3 — 2026-11-14

**Library**
- The caption over the bottom of a cover in shelves and collections (hours played, the date last played, whatever the shelf is sorted by) was white on near-clear glass, and on pale art could hardly be read (from Discord). It sits on the theme's dark glass now, readable on any cover.

## 2.0.2 — 2026-11-14

**New**
- The main window says so when the theme cannot reach it. Where Millennium did not add Steam's readable class names, the store looks right and the library is stock Steam, with nothing to say why. A line in the window's foot bar now names the cause, with a link to what has helped. It shows only in that case, and once dismissed stays away for two weeks.

**Menus**
- The first and the last item of a menu poked past the menu's rounded corner when highlighted, and the menu's rim was drawn across them: the tabs' menus in the top bar (*Home*, *Collections*, *Downloads*) and the right-click menu of a game (from Discord). Their outer corners follow the menu's own curve now.

## 2.0.1 — 2026-11-13

**Library**
- The game list stopped answering the pointer after Steam's client update of 11 November. A row under the pointer got no wash at all, neither the soft one nor its own game's colours, and the selected row turned Steam's slate blue under the pointer. Steam had moved a class in the list's markup; the theme finds the rows either way now, and the selected row keeps its accent.

## 2.0.0 — 2026-11-13

**New**
- **Two-tone accent.** The art now lends two colours instead of one. The second is the art's next strongest hue, kept within 50° of the first and brought to the same brightness, so the pair always sits together and the same text reads on both. The Play button, the open tab at the top, the announcements button, *Continue* and the achievement bars run from one to the other, and so does the main button of every dialog. Switch *Accent style*: Two-tone by default, Solid for one colour.
- **The colour flows.** Opening another game, the accent moves from the old colour to the new one in a fifth of a second instead of jumping, and the art behind the glass fades over. Both go in a few steps, not on every frame, so a change costs a handful of repaints. Switch *Transitions*: Flowing or Instant. The system's "reduce motion" turns it off as well.
- **The glass has a finish.** A fine grain lies over the panes, and their top and left edges are lit in the accent, as if the game's light fell on them. The library's two panes, the rail of the game list beside the store and Millennium's settings have it. Switch *Glass finish*: Grain and lit edge, Grain, Lit edge, or Plain for the smooth glass of earlier versions. Scrolling a game page measured the same with the finish and without.
- **The still.** Left alone on the library for five minutes, Steam becomes the art of the game in view: the hero unblurred across the window, the game's logo, the time and the date. The first move of the pointer, a key or a click brings the client back, and that click or key does nothing else: it cannot press what lies under the picture. It stays away while a video plays, while something is downloading, over the store and other web pages, and when the window is hidden. The picture drifts a few dozen pixels over minutes, one step every two seconds, so nothing stands in one place for hours and the client draws next to nothing. Switch *When idle*: After 5 minutes, After 2, After 15, Never.
- **Two weeks in colour.** Under the greeting on the library home lies one bar: every game played in the last two weeks is a part of it, as wide as its share of the hours and in its own two colours. Point at a part and the line under the bar names the game and its hours; a click opens it. Switch *Home: two weeks in colour*.
- **Each game answers in its own colour.** The theme has always kept the colour each game's art gave. The row under the pointer in the game list is now washed in the colours of that game, not of the open one. A game not seen yet gets its colours once the pointer has rested on it for a quarter of a second, so sweeping down the list asks for nothing. With *Accent colour → Fixed* the one colour stays.
- **One accent on every tab.** With *Accent colour → Game art* the pill on STORE, COMMUNITY and your profile wore the Colors tab's *Accent*, and only the one on LIBRARY the game's. The colour now stays a game's wherever the window is. On a game's page in the store it is that game's, taken from the art the page itself uses, so the window and the page agree. With no game in view (the store's front page, the community, downloads) it is the last game's, kept between sessions. The Colors tab's *Accent* is what shows before any game has been seen, for art with no colour in it, and with *Fixed*.

**Big Picture**
- The game's art lies under every screen now, not the home alone, and it is the picture itself, softened, where it used to be a wash of colour. A game's page wears its own art; the library, the settings and the rest keep the last one, further back.
- The focused game's numbers stand under the carousel, to the right of Steam's own label: time played, when it was last played, and achievements with their bar. They replace the chip in the top bar, which had not shown for some time: a constant in that code had taken the name of the theme's word list and broke it.
- Big Picture uses the same colours as the desktop for every game, and the second colour too: the open tab, the action button of a game's page and the glow of the focus run from one to the other. On a light accent (Cyberpunk's yellow) filled surfaces are cut deeper, so the white words on them read.
- A game's page: Steam's grey sheet under it is gone, the action button is one pill in the game's colours, and the buttons beside it are round glass.
- The Steam menu and the Quick Access menu are smoked glass over the blurred screen, and the item the controller is on wears the game's colours. They are pages of their own that Millennium loads nothing into; the theme reaches them from the Big Picture window.
- What the controller is on always shows: a ring in a light cut of the game's colour, with its glow. In the settings, rows and buttons had lost their focus highlight to the theme's own plates, so a focused button looked like any other. They have it back, in the accent. What Steam frames itself (a news card, a capsule of the store) wore a white hairline with square corners, a cover in the library's grid had only a glow under it, and a tile of *Recently updated* showed nothing at all: they all wear the same ring now.
- Settings are two panes of glass with soft rows. The page you are on, the switches, the kind of news on the home's cards, *New to library* and the store's capsules under *Recommended* follow the accent.
- **The home, art first.** The focused game's art, sharp, fills the first screen and the carousel sits at its foot: the look of Steam's Big Art Mode, whether or not that setting of Steam's (Settings → Home) is on. Steam's mode is one class and seven rules; the theme uses the same values on the same blocks, so the home scrolls and pins its tabs as it does in Steam's own mode. The softened art stays underneath and shows where the picture fades out. Switch *Big Picture home*: Big art, or Steam's, which leaves the layout to Steam's setting.
- The art shows under the library and the settings as well. Steam paints both on an opaque ground of its own, and the glass there lay on flat paint.
- The softened art keeps its proportions on any screen. It was drawn for 16:9 and stretched to fit: a third too wide on an ultrawide, too tall on 4:3. Its canvas now takes the shape of the screen and is drawn again when the window changes shape.
- A picture is asked for once, however fast the carousel runs, and a request for a game already left behind is dropped instead of being read to the end. Custom art can be tens of megabytes.
- The icons and the clock of the top bar have a soft dark edge and a fade of dusk behind them, so they read over art at full brightness. *Recent Games* over the carousel has the same.
- *Recently updated on this device* was square grey tiles; they are the smoked glass of the news cards. *+6* after the friends on a capsule was a slate square.
- An optional screensaver for Big Picture is in `extras/screensaver`: the theme's dusk with two drifting fields of its colours, the time and the date, as a page of the kind Steam's own screensaver is, to be copied into Steam by hand. It is experimental: the theme does not install it, it was not tried inside Steam, and Steam serves a screensaver apart from the client, so it cannot show the game you had in view. Its README says what is known and what is not.

**Friends and chat**
- The friends list: your own tile is rounded and ringed in the colour of your status. A friend's status is a ring round the avatar instead of a bar down its side, in Steam's own colours for it: blue online, green in a game, amber away, grey offline. A friend in a game has a breath of that green across the row. The plate under the pointer is rounded and stops short of the window's edges.
- The heads of the groups (*In Game*, *Online Friends*, *Offline*, your categories) are small capitals with the count in a pill. Group chats have round badges.
- A conversation: its head was Steam's grey slab and the open channel of a group a grey plate with a blue bar; both are glass and accent now. The day between messages is small capitals between two hairlines, the field you type in lights its edge, and *scroll to bottom* is a pill, in the accent when something new waits below.
- Messages keep Steam's layout, and a speaker's name keeps Steam's colour for their status. Only the rest changes colour: times in the faint ink, links and mentions in the accent, a link's preview on a soft card.
- The friends list and the chat let a little of the open game's art through their glass.

**Library**
- Community content on a game's page (guides, artwork, screenshots, videos) was Steam's grey cards, with white chips and blue icons under the pointer. They are glass cards now, with the accent around the one under the pointer and dark chips.
- A major update in a game's activity feed kept Steam's blue ground, its blue frame and a blue bar hanging off the left edge. The event's own picture is its ground now, in colour, and the accent marks the kind of news and the edge.
- The head of a game's achievements page lies over its art, and under bright art (Cyberpunk's yellow, a white sky) the white words on it could hardly be read. The picture is at half its brightness there now and reads over any art.
- Steam's blue or slate was left on the announcements button while there is news, the two filters beside the game list's drop-down, the round button that closes the achievements page, a hidden achievement's tile, the header of *Community Content* and *Change preferred copy* under a shared game.
- The search field of the game list and the Library Filters button stood flush, two rounded plates with a notch where their corners met. They are 8 px apart, like the Home bar and its button (from Discord).
- A game more than one of the family owns: the row under Play (*From your Steam library*) took a card of its own, corners against the bar's corners. The two are one card (from Discord).
- On a page too short to scroll (a game added from outside Steam) the art stopped short of the pane's edge, where Steam keeps room for a scrollbar that never came. It runs to the edge (from Discord).
- A *Featured* update on a game's page had one pixel of the accent down its right edge: the card's gradient began again under its border (from Discord).
- **The home's own controls work from the keyboard.** Every one of them says what it is (a cover in the recent row names its game and when it was played, a part of the two-week bar its game and hours, Play its game). The Continue card can be reached with Tab and opened with Enter or Space. The preview of a recent game opens for the cover Tab has landed on and closes with Escape. Each control shows where the keyboard is, and a rebuild of the header no longer takes the focus away.

**Speed**
- Scrolling the game list ran at less than half the frames it runs at without the theme: 49–55 a second against about 130, measured by scrolling it from a script with the theme's style sheets on and off. Two rules were the cost, each on pages where it matched nothing: `:has()` on a parent, with a bare `div` after it. With `:has()` on the element styled the list runs at 101–108. The glass, its grain and the blurred art cost the list nothing; each was switched off in turn to see.
- The windows that follow the main one (menus, friends, settings) wrote the accent and the art to the page every second and a half whether or not anything had changed. The home's numbers were counted every few seconds with Steam minimised or on the store. The still asked Steam about its downloads on every pass. None of that happens now.

**Overlay**
- The class of the overlay's backdrop is found a second way, in Steam's own bundle, when Millennium's helper is not there; and a class that arrives as two names no longer breaks the rule built from it. Checked against the current client: the name in `css/overlay.css` is still Steam's.

**Settings and dialogs**
- The arrow of every drop-down was Steam's blue. Links in the settings pages and in a game's Properties, and Steam Cloud's "available", were its light blue. They follow the accent.
- Storage: a drive's bar, the dot for free space and the square button beside the bar were slate. Voice: the bar of the microphone test. Family: *Me* was a green tag.
- Recordings & Screenshots: the bands its head and foot stand on faded into Steam's slate.
- A text field you are typing in gets a hairline of the accent. Selected text is the accent in every window, the store included, instead of Steam's blue.

**Store**
- A game's page: Steam's blue glow behind its top, the headings inside the description, the ticks in the table of languages, *Bundle* and *Includes N items*, the plates under what a game supports, and the lime *In library* tab on a package you own.
- The kind of news on an event card (*Small Update / Patch Notes*, *Game Discount*), on a game's page and on the sale pages.
- The line under the open list on the front page, *Your New Release Queue*, the open page in the charts' side list and *Pre-Purchase* beside a price.

## 1.7.14 — 2026-11-09

**Friends**
- The hint for favourites at the top of the friends list (*Drag Friends & Chats here for easy access*) was Steam's cyan, text and dashed frame, and its *Got it!* was a fixed blue. The hint is in the theme's soft ink now, and *Got it!* wears the accent like every other button.

**Store**
- The discounts in the front page's *Discounts & Events* were Steam's lime squares again. Steam now paints the percent itself over the theme's plate there, as it did on the wishlist; it goes clear, and the chip is the accent again.

## 1.7.13 — 2026-11-07

**Library**
- The art of the game you have open never showed behind the glass, and *Background art* had nothing to change: Normal, Subtle and Vivid looked the same (from Discord). The window loads two of the theme's style sheets, and the one for every window came last. It put the art layer under the window's dark ground, so none of it showed, and gave it a filter of its own that the switch does not reach. The main window's rules come first now, so the art shows, in the strength the switch sets.

**Store**
- In a hub, pointing at a game's discount turned the whole window the accent colour ([#35](https://github.com/Yareli0i/glass-dusk/issues/35), reported by @Kvtg-dotcom). Steam opens the discount's tip on a layer that covers the window, and puts that layer inside the price block, where the theme took it for one of the price's chips and painted it. Only the chips themselves are painted now.
- Valve's hardware pages (Steam Machine, Steam Frame, Steam Controller) had black text on the theme's dark ground ([#33](https://github.com/Yareli0i/glass-dusk/issues/33), reported by @junkFOx-x). They are light pages of their own. The theme now leaves them, the Steam Deck page and About Steam as Steam draws them, as the README already said it would.

## 1.7.12 — 2026-11-03

**Client**
- Drop-downs: the text and the arrow no longer stick out of the field's rounded corners. A collection's sort drop-down is a pill, like a shelf's.
- The like buttons under a post, the zoom button on a screenshot and the buttons of an alert at the window's foot have rounded corners.

**Store**
- Wishlist and the newer pages: a plain discount was a green square on the plate of a double one. Both are the same chip in the accent colour now.
- Front page: the capsule in the middle of the main carousel has rounded corners.
- Reviews: a filter under the pointer stays dark, and the thumb of a negative review keeps inside its rounded head.

## 1.7.11 — 2026-11-03

**Store**
- Reviews: the date, the text of a long review and the "found this helpful" lines each sat on a plate with no room inside. They had been taken for the reviewer's PC specs ([#33](https://github.com/Yareli0i/glass-dusk/issues/33), reported by @Veterian).

## 1.7.10 — 2026-11-03

**Settings**
- *Wallet balance*: Look → Wallet balance → Blur until hover hides the balance in the top bar until you point at it ([#34](https://github.com/Yareli0i/glass-dusk/issues/34), suggested by @junkFOx-x).

**Library**
- A game's banner was cut off at the bottom and read as off-centre: Steam had put a height limit on it that the theme no longer lifted ([#33](https://github.com/Yareli0i/glass-dusk/issues/33), reported by @Veterian).
- Menus: the item whose submenu is open was a white bar with its text gone (#33).
- Downloads: the glass had a gap on one side only (#33).
- A shelf's grip sat low on its bar (#33, reported by @Scrapper1824).
- The card over an item in *Available Content* is readable now, in Steam's own face (#33).

**Store**
- The tags under the *Because You Played* cards were grey (#33).

## 1.7.9 — 2026-11-01

**Library**
- Downloads: a row you dragged hung well below the cursor ([#33](https://github.com/Yareli0i/glass-dusk/issues/33), reported by @Scrapper1824). The glass over the page moved the point the row is placed from. The row in hand and the places it can land are in the theme now too.
- Small Mode (View → Small Mode) is in the theme: it kept Steam's grey ground and gradients (#33).
- Downloads: the block with the graph was a square of Steam's navy inside the rounded glass, and it stopped short of the edge on one side (#33, reported by @Veterian).
- The game list's search field had two plates, one over the other, with their corners showing. The filter button lost its square under the pointer, and a shelf's sort drop-down the grey behind its arrow (#33).
- Friends' names are in the colours of their status again: the theme had them all white. Your own avatar glows in yours, and the rule over the online friends is no longer Steam's blue (#33).
- The friends shown beside a game in the list sat in a square grey box (#33).
- The lists in *Add Non-Steam Game*, *Players* and *Game Servers* were Steam's grey (#33).
- The window that asks how to launch a game is solid now, like the *Starting game* window, instead of letting the desktop through (#33).
- Tips everywhere were dark text on Steam's pale grey; they are on the theme's dark ground (#33).
- Web pages: the address pill sat against the top of its strip (#33).

## 1.7.8 — 2026-10-30

**Store**
- Wishlist: with an extension that adds to the rows, such as Allkeyshop's prices, the footer lay over the last games, see-through, its text on theirs (from Discord). Steam works out the list's height from a fixed row height. The footer now moves down past the last game whenever the rows run longer than that.

## 1.7.7 — 2026-10-30

**Library**
- In a narrow window *Achievements* dropped off the play bar as soon as a game started, and came back a good while after it closed ([#31](https://github.com/Yareli0i/glass-dusk/issues/31), reported by @Samet-Yilmazz). The bar shows one row of stats and hides what does not fit, and the controller button that comes with a running game took the last of the room. The stats now close up when room is short, and *Cloud Status* is the first to go.
- Opening *Library Filters* left a grey bar on the search field ([#32](https://github.com/Yareli0i/glass-dusk/issues/32), reported by @Scrapper1824). It came in with 1.7.4.
- A shelf's heading: the text had no room inside its drop-down, the sort one kept a grey square inside the pill, the grip sat off the middle of its bar, and the arrows filled their buttons (#32).
- The lists drop-downs open, such as the one that picks a shelf, were in Steam's grey (#32).

**Store**
- A piece of news in its window: the votes, comments and share buttons at its foot were Steam's, and so were the close and previous / next buttons beside it (#32).
- One game's news: the panel at the left, the band at the top and the first day's heading read as one piece, round on the outside and square where they meet (#32).

## 1.7.6 — 2026-10-30

**Theme language**
- Français, translated by @ImWarzox: Look → Theme language → Français puts the library home's header, the Big Picture chip and the dates in French.

**Library**
- The *Recent Games* shelf: the big card's *Play* button covered the start of *TIME PLAYED*, which Steam sets further left than the lines under it ([#24](https://github.com/Yareli0i/glass-dusk/issues/24), reported by @Scrapper1824). The heading lines up with them now, and the button on a capsule is the theme's own *Play*, round and in the accent, instead of Steam's green square.
- The rest of that shelf is in the theme too. Its big card is laid out like the home's *Continue* card: the game's hero across the whole card, its logo at the top left, the time played on the dark at its foot. A game with no hero or logo keeps Steam's picture over a dark glass footer. The dates over each group take the theme's small heading, and *New to library* is a dark tab with the accent instead of Steam's blue slab.
- A game's activity: the news cards had a square hairline around their rounded corners, Steam's own frame showing past them (#24).
- The *+2* after the friends who play a game, under its capsule, was a square grey tile (#24).
- Notifications: every row but the pinned ones sat on a square grey slab, lighter while unread (#24).

**Store**
- In the search box's suggestions, *On Wishlist* and *In Library* were black on the theme's dark chip, both the icon and the words that open on hover ([#29](https://github.com/Yareli0i/glass-dusk/issues/29), reported by @FenrirM70).
- The reviews line in the preview beside *New & Trending* touched the edges of its plate (#24).
- One game's news (*Steam News* and the like): the band with the game across the top was Steam's grey, and so was a piece of news opened in its window (#24).

**Big Picture**
- The top bar: an item under the pointer sat on a grey square, and the one the controller is on on a white square with black icons. Both are rounded now, the controller's in the accent (#24).
- The status beside your round avatar was a square bar down its side; it is a dot at its foot.

## 1.7.5 — 2026-10-29

**Accent**
- Opening another game, the *Play* button changed colour twice: it kept the last game's colour, went to the colour of the game on the library home, and only then to its own ([#27](https://github.com/Yareli0i/glass-dusk/issues/27), reported by @Takeshi06). Between two pages the old one is gone a moment before the new one's art is in, and the theme filled that gap with the home's art. It now goes by the game the page is for, and remembers each game's colour, so a game you have opened before comes up in its colour straight away, and a new one turns over once, as its art comes in.
- The *Accent* from the Colors tab stopped coming back once the library had been open: the store and the other web pages went on wearing the last game's colour until Steam was restarted (from Discord). Steam now keeps the library in the window, hidden, while a web page is shown, and the theme took it for the page on screen.
- Game art with no colour in it, black and white, gave Steam's blue. It leaves the Colors tab's *Accent* on instead.

## 1.7.4 — 2026-10-29

**Game list**
- The edge of the list you could drag to change its width was not the edge you could see: Steam's grip sat in the gap beside the list's glass. It now reaches over the glass edge, with the list on either side ([#26](https://github.com/Yareli0i/glass-dusk/issues/26), reported by @PlzCarryMe).
- *Library Filters* opened over the list itself, the very games it filters. It opens beside the list now, level with the search row, so the list stays in view while you pick ([#24](https://github.com/Yareli0i/glass-dusk/issues/24), reported by @Scrapper1824). Its headings and the chips of picked tags and friends lost Steam's blue, and the button no longer grows a grey tab while the panel is open.

**Library**
- On a game's page, the tab under the pointer (*Discussions*, *Guides*…) showed a square grey box inside its pill.
- Properties: the bar beside the chosen beta branch, the radio buttons, and the size and drive under *Installed Files* were Steam's blue.
- The dialog that asks how to launch a game with several ways to start is in the theme: rows on glass, the accent on *Play* (#24).

**Millennium**
- Millennium's own settings (Steam → Millennium) sat in Steam's grey with a blue title. They are on the theme's glass now, like the library, with the page you are on in the accent (#24).

**Store**
- On the front page, the preview beside *New & Trending*, *Top Sellers* and the rest went away whenever the game list came out beside the store (#26): the store drops it once the page is 910 px wide or less, and with the list out the page often is. It now stays down to 760 px.
- News Hub: the section you are on was marked in Steam's blue (#24).

**Big Picture**
- Once the home was scrolled, a grey band lay under the top bar and the tabs: Steam's own wide blur over the art. It is smoked glass now, and Big Picture no longer blurs the whole width on every frame there (#24).
- The hours chip of the focused game could land beside a section heading halfway down the home, since Steam now calls those headings *Header* too. It keeps to the top bar (#24).

**Sign-in**
- With four accounts or more, *Who's playing?* looked cramped: Steam shrank the accounts to fit while the *Add Account* tile stayed full size. The card now takes the window's width and the tiles close up, so four accounts keep full-size tiles, and *Add Account* always matches them (from Discord).

## 1.7.3 — 2026-10-28

**Library**
- On the page of a game with every achievement unlocked, the ribbon covered *You've unlocked all achievements* and the bar under it ([#25](https://github.com/Yareli0i/glass-dusk/issues/25), reported by @aalhelou). The slip is Steam's own, and it shows without the theme too: Steam leaves room on the left for the ribbon, then a later rule of its own takes that room away. The theme gives it back and fits the ribbon inside the slab.

**Store**
- On a game's page, pointing at the head of a review (its thumb and hours, most often in the narrow *Recently Posted* column) turned the whole window one colour, the one of the accent, until the pointer moved on ([#23](https://github.com/Yareli0i/glass-dusk/issues/23), reported by @Kvtg-dotcom). Steam shows its *Read full review* tip there on a layer that covers the window, and the theme took that layer for the thumb and painted it. It tells them apart now.

## 1.7.2 — 2026-10-26

**Library**
- *Your Collections* sat on Steam's slate gradient instead of the theme's glass ([#21](https://github.com/Yareli0i/glass-dusk/issues/21), reported by @timinside).

**Address bar**
- Once you had copied a page's address from the address bar, its *Copied!* tip stayed on screen and turned up again over whatever you did next ([#22](https://github.com/Yareli0i/glass-dusk/issues/22), reported by @timinside). The cause is Millennium's reclass, which the theme needs: it gives every name in Steam's style maps a readable second name, and Steam takes the tip down only when its animation ends under the name it expects, which no longer matched. The theme puts that one name back.

## 1.7.1 — 2026-10-24

**In-game overlay**
- A clock or timer pinned over the game sat in a dark box of glass. Pinned and left on screen once the overlay closes, Steam drops the ground of these panels (the clock and timer, notes, achievements, the timeline, a browser) so the game shows round them; *Overlay panels → Glass* put it back. It keeps out of them now ([#20](https://github.com/Yareli0i/glass-dusk/issues/20), reported by @timinside).

## 1.7.0 — 2026-10-24

**Store**
- The whole store is in the theme now, not only the front page, a game's page and search. Hubs (every category, tag and genre page, Specials, Demos and the rest), the store menu with its flyouts and the search panel, the wishlist, the cart, the charts, the personal calendar, the recommender, the older list pages (New Releases, Upcoming, curators, Popular Tags, developer and publisher pages, the Discovery Queue page, Community Recommendations, Labs), the Points Shop and the News Hub sit on the same dark glass, with the same buttons, chips and cards.
- Your account's pages on the store are restyled too: account details, store preferences, languages, ignored products, purchase history, licences, product activation, devices, cookies, family, notification settings and playtests.
- Links and the rest of Steam's blue text follow the accent colour.
- A game's page: the media strip, system requirements, *Read more*, awards, the new reviews section and the right column lost the last of Steam's blue and grey.
- In the lists under the front page's tabs, the name of the row under the pointer turned dark on dark. It stays readable now.
- What Steam added or redrew lately is in too: the front page's *Top New Releases* (it sat in a teal frame), a piece of news opened on its own (a grey page in the middle of the News Hub), the curators the News Hub suggests, the month's top releases on the charts (the *Silver* group was a pale slab), event pages with light art of their own such as *Cooking Fest* (the trailers, the list of games and its filters had no ground, so the text could not be read), *Show more* under a shelf, and a bundle's discount, cost and savings, which stayed in Steam's lime and blue. Since then Steam rebuilt the cart on its newer components, which left its buttons in Steam's blue again, and put an *Explore Your Discovery Queue* band in purple and blue on every hub: both are in the theme now.
- Left as Steam draws them, on purpose: the price and *Add to Cart* blocks, the landing pages (About Steam, Steam Deck and hardware) and the art of sale events, which come with art of their own.

**Speed**
- The wishlist no longer stutters. Under the theme its scrolling ran at less than half the frame rate it has without it, and the pointer lagged by up to a third of a second. Rules that only one kind of page needs (the front page's blocks, the calendar, the charts, the recommender, your account, the cart, a game's reviews, the Points Shop, the News Hub, parts of the hubs) now load on that page alone, and the rest keep away from the selectors that made every page pay for them. It now scrolls nearly as smoothly as without the theme; what stutter is left is Steam's own.
- The store's front page, search and a game's page lost their stutter too. While a page scrolls, Steam has the browser restyle the whole page now and then, and every rule loaded counted, including the client's own two style sheets (menus, chat, plugins), which Millennium loads into web pages as well and which do nothing there: they are switched off on web pages now. The front page went from 24 long frames in five seconds of scrolling to 2, as without the theme, and search from 9 to none.
- On a game's page the reviews are styled by marks the theme puts on them, not by their shape: scrolling Cyberpunk 2077's page, with its thousands of reviews, went from 25-28 long frames in five seconds to 4-7, and a smaller game's page scrolls as it does without the theme.

## 1.6.14 — 2026-10-20

**Sign-in**
- *Sign-in screen* has another new choice, *Slideshow*, which is what was asked for on Discord: the art of one of your games after another fills the window behind the chooser and the signing-in screen, each fading into the next every three seconds or so while it slowly comes closer, and the colour follows the picture. It takes the 24 games you played last.
## 1.6.13 — 2026-10-20

**Sign-in**
- *Sign-in screen* has a new choice, *Your games* (asked for on Discord): the covers of your own games drift past behind the chooser and the signing-in screen, in rows on a tilted plane, each at its own pace and every other one the other way, like Steam's own wall made of your library. The games played last come first, up to 120 of them; the colour stays the last game's.
## 1.6.12 — 2026-10-20

**Game list**
- *Store: game list* keeps to the client's web pages ([#19](https://github.com/Yareli0i/glass-dusk/issues/19), reported by @PlzCarryMe). Millennium's settings page is drawn by the client itself and does not make room for the list, so the list covered its right side, with the *Use* buttons and the menu arrows. With *On hover*, pointing at one of those menus brought the list out. The list now stays off such pages, and only the list itself brings it out.
## 1.6.11 — 2026-10-19

**Game list**
- With *Store: game list* on, bits of the last game page opened in the library came through over the store and the other web pages while one was loading: the play bar's *Cloud Status* in a dark box, while Steam synced a game's saves ([#18](https://github.com/Yareli0i/glass-dusk/issues/18), reported by @kofbd). Nothing of the library behind the list is drawn now.
- The *Collections* button beside *Home* is a round button like the sort and filter ones under it, with its four squares in the theme's ink, and it takes the accent while the Collections page is open (asked about on Discord). Steam drew it as grey squares on two grounds at once, pressed into the corner of the list's glass.
## 1.6.10 — 2026-10-18

**Sign-in**
- The account chooser Steam shows when it starts (*Who's playing?*), and the signing-in screen after it, are in the theme ([#17](https://github.com/Yareli0i/glass-dusk/issues/17), asked for by @kofbd). New switch *Sign-in screen*: the art of the game you played last with its colour (by default; plain dusk until there is a game to take it from), plain dusk, or Steam's wall of covers dimmed, each with the chooser on a card of glass, rounded avatars and the spinner in the theme's colour. *Steam* leaves both as Steam draws them.

**Game list**
- Your game list can stay beside the store and the other web pages of the client ([#17](https://github.com/Yareli0i/glass-dusk/issues/17), asked for by @kofbd). New switch *Store: game list*: *Pinned* keeps Steam's own list there, with its collections, search and filters; *On hover* leaves a strip at the window's edge and the list comes out when you point at it; *Rail* shows your last games' covers, and a button opens the full list (the theme remembers which). The page narrows beside the list. Off by default.
- When Steam starts on the store, the library is shown for a moment so the list is there, and the store page loads once more after it, as it does whenever you switch from the library to the store.
## 1.6.9 — 2026-10-18

**Library home**
- The header's numbers count games added from outside Steam too (reported on Discord): *Games*, and the hours, the hours of two weeks and the games played when a plugin such as Non-Steam Playtimes keeps their time. Without one, Steam keeps no hours for them, so such a game adds to *Games*, and once it has been run it no longer counts as unplayed.

## 1.6.8 — 2026-10-18

**Game page**
- The collections a game is in show at the top right of its art again, as Steam draws them, now as glass pills ([#16](https://github.com/Yareli0i/glass-dusk/issues/16), asked for by @YuujiNana). The theme had hidden them. A click opens the collection. New switch *Game page: collection tags*, on by default.

## 1.6.7 — 2026-10-17

**Library home**
- Games added to Steam from outside it (non-Steam games) turn up on the *Continue* card and in the recently played row like any other game (asked for on Discord). With custom art, from SteamGridDB for example, they get their hero, logo and cover; without it, the card shows the name. Steam counts no playtime for them, so the card says only when the game was last played.
- A date from an earlier year comes with its year: on the *Continue* card and under the covers of the recently played row "Oct 12" could have been any October, and with *Home games → Whole library* the home shows games last played years ago.

**Library**
- Game covers on a collection's page and on Steam's shelves are rounded like the rest of the theme, and follow the *Corners* setting (asked for on Discord).
- The action row at the top of a game's menu wears the accent whatever it says. Only *Play* did; *Install*, *Update*, *Download*, *Stop* and the rest stayed in Steam's blue, *Launch* in its green.

**Big Picture**
- The hours chip says nothing about playtime for a non-Steam game, where it said "0 h", and a game last played long ago is "3 months ago" or "2 years ago" there instead of "843 days ago".

## 1.6.6 — 2026-10-16

**Game list**
- The *Library Filters* panel, behind the button next to the list's search, could not be used ([#15](https://github.com/Yareli0i/glass-dusk/issues/15), reported by @Beastmodplayer). Steam opens it to the right of the button, which with the list on the right is past the edge of the window, and with the list on the left the list's glass cut it off. It now opens towards the middle of the window, above the game page, on a solid ground so the list doesn't read through it.

## 1.6.5 — 2026-10-15

**Game page**
- *Adjust Logo Position* (right click on the art): Steam's *Done* button sat in the bottom right corner of the art, which fades out in this theme, and with HLTB for Steam installed its box covered the button, so a click went to HLTB's *View details* instead (reported on Discord by Eng.REVY). While the logo is being placed, *Done* sits in the top right corner now, above any plugin. The same goes for the *Done* of the Custom Logo Position plugin.

## 1.6.4 — 2026-10-14

**Library home**
- Hidden games no longer turn up on the *Continue* card or in the recently played row ([#13](https://github.com/Yareli0i/glass-dusk/pull/13), by @JankyMouse).
- The recently played row shows as many covers as fit across it, up to eleven, instead of scrolling sideways ([#13](https://github.com/Yareli0i/glass-dusk/pull/13)).
- Pointing at a cover in that row brings up a card with the game's screenshots, your own first and then the store's, with its name and hours ([#13](https://github.com/Yareli0i/glass-dusk/pull/13), an idea by @JankyMouse). New switch *Recently played: preview*, on by default. The store's screenshots are fetched only when a cover is pointed at.
- New switch *Home games* ([#14](https://github.com/Yareli0i/glass-dusk/issues/14), asked for by @Mystery14): *Continue* and the recently played row can take their games from the whole library instead of only what is installed. A game that is not installed gets *Install* instead of *Play*.
- New switch *Continue card: achievements* puts the game's achievement progress on the card ([#14](https://github.com/Yareli0i/glass-dusk/issues/14)).
- New switch *Add shelf button* hides Steam's *Add shelf* row ([#13](https://github.com/Yareli0i/glass-dusk/pull/13)).

**Game list**
- With the list on the right, where the theme puts it by default, dragging the divider snapped the list to its narrowest ([#13](https://github.com/Yareli0i/glass-dusk/pull/13), found by @JankyMouse). The list follows the pointer now, and its width is still Steam's own setting.

## 1.6.3 — 2026-10-11

**Library home**
- New switch *Recently played shelf* on the *Library* tab ([#12](https://github.com/Yareli0i/glass-dusk/issues/12)): the row of covers under the *Continue* card can be turned off. It is on by default, as before.
- When there was nothing to put in that row (one installed game played so far), its heading stood alone. It is left out now.

## 1.6.2 — 2026-10-10

**Library home**
- The *Continue* card's button said *Play* while its game was starting or already running ([#11](https://github.com/Yareli0i/glass-dusk/issues/11)). It follows the game now, like the button on the game's own page: *Cancel* while Steam is starting it, *Stop* while it runs, and it does what it says.

**Store**
- In a wide window the front page's main carousel showed a pale oval over the previous and next games at its sides ([#10](https://github.com/Yareli0i/glass-dusk/issues/10), reported with its cause by @AlExpler). The arrows there carry no backdrop now, and the neighbouring cards have rounded corners.

## 1.6.1 — 2026-10-10

**Library home**
- With *What's New shelf* switched on, the shelf was still Steam's grey-blue slab from edge to edge ([#9](https://github.com/Yareli0i/glass-dusk/issues/9)). The theme hides that shelf by default and had never styled it. It sits on the home like the theme's own shelf now: the same small heading, rounded pictures, the game's name as a chip.
- A news tile under the pointer gets dark glass and the accent colour instead of Steam's navy and blue, and its menu button is a dark dot instead of a light grey square.
- The shelf's settings window (the gear next to *What's New*) is themed: soft rounded rows, and its switch follows the accent.

## 1.6.0 — 2026-10-10

**Library home**
- You choose the numbers in the header. Each one has its own switch in the theme's settings: *Games*, *Hours played* and *On disk* as before, and three new ones, *Hours, 2 weeks*, *Unplayed* and *Perfect games* (every achievement unlocked). The first three are on by default, so the header looks the same until you touch a switch. With all six on, the row drops under the greeting in a narrow window.
- *Home numbers: second line* puts a small line under each number: games installed, games played, the share of the library never started, average completion, drives in use.
- *Perfect games* is kept right. Steam's own record of achievements goes stale: a game that got new achievements with a DLC went on counting as perfect for a month. While the number is on, the theme has Steam renew that record for a game played since it was last checked, and for every played game once a day.
- The *Continue* card shows the hours of the last two weeks next to the total, when the two differ.

## 1.5.5 — 2026-10-10

**Library**
- The filter menu above the game list (*Games*, *Software*, *Tools*, *Group by…*) had no background at all, so the list read through it. It has the same glass as the other menus now.

## 1.5.4 — 2026-10-09

**News window**
- The window that opens from *What's New* or *View Latest News* was left as Steam draws it: a grey slab with a white glow in its header and footer, and square grey buttons beside it ([#6](https://github.com/Yareli0i/glass-dusk/issues/6)). It is a dark card in the theme's colours now. The buttons beside it are round, and *Rate Up*, *Discuss* and *Share* are pills.

**Game page**
- The page's text showed through the bar that sticks to the top while scrolling ([#7](https://github.com/Yareli0i/glass-dusk/issues/7)). The bar is opaque now.
- A plugin that adds a button next to the gear got it stacked above the gear, and the sticky bar grew to two rows. The buttons sit side by side.

## 1.5.3 — 2026-10-07

**Library home**
- For newer games the *Continue* card came up blank, with the game's name as plain text instead of its logo ([#5](https://github.com/Yareli0i/glass-dusk/issues/5)). These games keep their library art in hashed folders and have nothing at the old fixed address, neither in Steam's cache nor on the CDN, and the fixed address was the only place the theme looked. It asks Steam where the game's hero and logo are now.
- The window background on the library home missed the same games, and the accent colour with it. Both come from the hero, so both are back.

## 1.5.2 — 2026-10-07

**Game page**
- The play bar's button was themed only as *Play*. *Install*, *Update*, *Stop* and *Cancel* kept Steam's blue slab with square corners ([#2](https://github.com/Yareli0i/glass-dusk/issues/2)). Every state is the same pill now, in the page's strip and in the one that sticks to the top. *Install* and *Update* take the game's colour like *Play*; *Stop* and *Cancel* are quiet, so a running game does not look like one waiting to be played.

**Friends list**
- In a narrow window the search looked like a wide empty field that ran into the requests button ([#3](https://github.com/Yareli0i/glass-dusk/issues/3)). The theme was painting the whole strip the search slides into. The search is a magnifier until it is opened, as in Steam, and the opened field is themed.
- *Got it!* on the quick-access box was a pill sticking out over the dashed frame. It is a corner tab of the box now.
- In a game that reports what you are doing, the header shows three lines, and the game's name overlapped yours. Steam draws it that way without the theme too; the theme now gives the lines room.

**Chat**
- Hovering a chat tab lit up a grey box inside it, narrower than the tab. The whole tab is highlighted now.

## 1.5.1 — 2026-10-06

**Library home**
- The three numbers in the header were all counted from the installed apps, so a large library showed a fraction of itself ([#1](https://github.com/Yareli0i/glass-dusk/issues/1), reported with a fix by @eviljjonahjameson):
  - *Games* is every game in the library, installed or not. Family-shared games count, hidden ones do not. It used to count installed apps, tools and videos among them.
  - *Hours played* adds up the whole library. Uninstalling a game no longer takes its hours away.
  - *On disk* is what Steam's library folders hold on every drive: games, DLC, workshop items, shader caches and staged updates. It is the total that Settings → Storage shows, in the same units. It used to miss workshop items and shaders.
- The header no longer disappears when nothing installed has been played yet. It shows the numbers without the *Continue* card.

**Store**
- A bundle's page: the right column had a square dark patch behind *Bundle details*. It is gone. SteamDB's *View on SteamDB* button there and on package pages was left in Steam's blue; it is a quiet chip now.
- A package's page: the banner's black frame gets rounded corners, and the price summary under the list of items is a card.
- A game's page: the list of DLC was grey slabs with an outlined *Browse all* box. The rows are quiet now and *Browse all* is a chip. The orange notice box, and the purple *Downloadable Content* notice on a DLC's page, have rounded corners.

## 1.5.0 — 2026-10-04

**Plugins**
- Millennium plugins that draw their own interface now wear the theme instead of Steam's stock blue and grey:
  - *HLTB for Steam* — the strip over a game's art (it also no longer fades out with the bottom of the art), in Big Picture too, and its block on store pages;
  - *Achievement Groups* — its whole page: search, filters, dropdowns, buttons, groups, rows and the preferences window. Unlocked achievements are tinted with the game's colour instead of green;
  - *Player Count* and *Size on Disk* — their tiles in the play bar now read like Steam's own: grey caption and icon, white value. Player Count no longer paints its number red, gold or blue;
  - *Extendium* — its menu on the address bar and the extensions window: extension cards, the details view, fields and links. The compatibility pill keeps its colour as a quiet tint.
- New switch: *Plugins* (Theme / Plugin's own).

**Store**
- A game's page: the right column was a stack of square near-black blocks. They are now the same soft rounded cards as the purchase boxes on the left, the achievements block included.
- Browser extensions added through Extendium get the same cards: SteamDB's and Augmented Steam's blocks, price lines and the app ID chip. Augmented Steam's column of link buttons was eight accent buttons; they are quiet chips now.
- A game's page: the "already in your library" block and the review form were left in Steam's colours. The form is now themed; Yes / No are quiet until one is picked, and *Post review* is the accent button.
- A game's page: the customer reviews section sat on dark bands that the theme itself put there. The bands are gone; review cards are rounded and their buttons match the theme. Rating colours and the thumb boxes stay Steam's.
- A game's page: the rows of *Is this game relevant to you?* sat on dark plates. A rule meant for capsule blurbs caught them.

**Settings, chat and dialogs**
- Settings → Storage → *Move Content*: the dialog had no ground of its own and its text sat on top of the game list. Any dialog opened inside a settings window now gets its own panel.
- Chat window: it kept Steam's grey ground, tab and entry row, and the emoticon, attach and voice buttons came out as filled circles like the send button. The window now matches the friends list; the four buttons share one shape, and send is filled only when there is something to send.
- Switches, sliders, segmented choices, radio buttons and checkbox ticks stayed in Steam's blue. They now take the accent colour.
- Settings: family members, the *Game update timing* note and the recording modes were grey square slabs.
- Game Properties: the beta branches and DLC tables were grey.
- Recordings & Screenshots: grey buttons, a blue title and grey recording tiles.

**Achievements page**
- The progress bar at the top was blue, Steam's slate sheet sat behind the list, and the *Scroll to top* tab was blue.

## 1.4.0 — 2026-10-01

**Community and profiles**
- Community and profile pages are no longer restyled. They were caught half-way: rules meant for the client's own windows (friends, avatars, scrollbars) also matched community markup. Profiles carry their owners' own backgrounds and themes, so these pages now stay exactly as Steam draws them.
- Store styling applies to store.steampowered.com only.

**Fixes**
- Wishlist: a huge unstyled header with a menu button sat on top of the page. It is Steam's own in-client header, shown with or without the theme, and it is now hidden.
- Library: the right-click menu on a game stayed in Steam's grey with a green Play row. It now matches the other menus.
- Library: the card that appears when hovering a game gets rounded corners and the theme's dark ground.
- Game page: the *Featured* update card kept Steam's blue frame and square corners.
- Settings → Account: the three large tiles were stretched into ovals.
- Friends list: the glow behind your name was a hard-edged ellipse. Steam's own soft glow is back.

**Other**
- Donate button for steambrew.app (Ko-fi).
- Source comments are in English throughout, and the screenshots show the English client.

## 1.3.0 — 2026-09-30

Ready for release.

**Settings**
- All settings are in English. The new *Theme language* switch keeps the theme's own text in English by default, with Ukrainian as an option.
- New: *Background art* (Normal / Subtle / Vivid), *Library home* (Theme / Steam), *Game list side* (Right / Left), *Big Picture hours chip*.
- *Accent colour → Fixed* uses the Accent from the Colors tab instead of a hard-coded blue.
- The Colors tab now has names and descriptions. Glass tint and the play bar colour work; four colours that changed nothing are gone.

**Fixes**
- *What's New shelf* and *Game list side → Left* had no effect: option files load before the main stylesheet and lost to it. They now outweigh it.
- The library home header sat 5 px from the window edge. It now lines up with Steam's shelves.
- The number font and the meadow were linked through the theme's folder name, and would have gone missing in any other folder. Both now use relative paths.
- Big Picture is matched by its window class, not its title, so it works in every Steam language.
- Removed `UseDefaultPatches`, which the Millennium docs say must not be combined with custom patches.
- Removed a development helper and an unused option file from the theme.

## 1.2.0 — 2026-09-30

**Big Picture: Cover**
- The focused game's art fills the home screen. Buttons, tabs and the focus ring take their colour from it.
- A chip at the top left shows the game's logo, hours played and when it was last played.

**In-game overlay**
- *Game Overview*, the browser and the toolbar become smoked glass, coloured by the game being played.

**Fixes**
- Big Picture was treated as the main window and cleared the colour that menus follow.
- The chip and the colour lagged one game behind: during a move Steam keeps two background images, and the old one was being read.
- Big Picture stuttered on every move: a CSS blur was redone for every frame of Steam's cross-fade. The art is now blurred once into a small canvas, and images are decoded and scaled off the main thread. Frame times now match Steam without the theme.

## 1.1.0 — 2026-09-26

- In-game overlay: a light veil replaces Steam's near-black sheet behind the Shift+Tab panels.
- New switch: *In-game overlay* (Transparent / Steam).

## 1.0.0 — 2026-09-12

- The open game's art, blurred, fills the client, and the accent colour is picked from it. The library home borrows the last game you played.
- Two panes of smoked glass with the game list on the right; its own library home header (greeting, stats, Continue, recent games).
- Game page, store and community, menus, settings, notifications, friends and chat restyled.
- Switches: Background, Accent, Glass, Corners, What's New shelf.
