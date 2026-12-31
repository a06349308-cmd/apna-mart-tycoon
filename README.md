# APNA MART TYCOON 🇮🇳

A browser game in HTML, CSS, JavaScript and Three.js (r128). No install, no build step, no server code.

## Run on your computer
Double-click `index.html`. An internet connection is needed because Three.js loads from cdnjs.
If your browser restricts local files, run `python -m http.server 8000` in this folder and open http://localhost:8000

## Put it on your website
Upload `index.html`, `css/` and `js/` together, keeping the folders, to any static host
(your own hosting folder such as `public_html/game/`, GitHub Pages, Netlify or Cloudflare Pages).
To embed it in an existing page:

    <iframe src="/game/index.html" style="width:100%;height:80vh;border:0" allow="pointer-lock; fullscreen"></iframe>

To avoid relying on the CDN, download `three.min.js` r128 into `js/` and change the script tag in `index.html`.

## How to play
1. Serve customers: stand behind the billing counter, look at it, press E. Scan, then take cash (count change) or UPI.
2. Order stock on the computer beside the counter (or press B). A truck unloads cartons in the yard behind the shop. Lift each with E and store it in the godown (front-left) or put it on a shelf.
3. Look at a shelf space and press E to restock. F sets the price, Q removes a product.
4. Grow (U): shelves, fridges, workers, POS, and four expansions up to Bharat Mega Mart.
5. The shop closes at 9 PM; rent and wages are paid. A day lasts about 6 minutes.

Progress is saved in the browser's localStorage (per browser and per website address).

## Files
- `js/data.js`      products, prices, shop levels, starting state (change the balance here)
- `js/world.js`     3D shop, street, shelves, products
- `js/customers.js` customer characters and path finding
- `js/city.js`      neighbour shops, traffic, people, delivery truck
- `js/decor.js`     roof, fans, shop decoration, loading yard
- `js/ui.js`        menus, billing, UPI simulation, receipts
- `js/player.js`    first-person and touch controls
- `js/game.js`      rules, upgrades, staff, day cycle, saving

## Before a public or commercial release
Product names such as Amul, Parle-G, Maggi and Coca-Cola are trademarks of their owners. The game draws its own
simple packaging, not their logos. Consider made-up names if you earn money from the game.
