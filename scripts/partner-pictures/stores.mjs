// The stores the sample agencies built, as their shoppers find them: the store's own page in its own type, with the part
// the agency made in view. 640 by 400, drawn by render.mjs. Lumos Home, Northfold and Vitaheal are demo stores one can
// visit: their pictures stand on their own photos (public/storefront/). The other photos are made with Gemini.

const made = (name) => `url('${name.startsWith('/') ? '' : 'photos/'}${name}.jpg')`

/** A store's page: its name and menu over what it shows. */
const site = ({ font, name, menu, back = '#fff', ink = '#1b1b1b', size = 24, spacing = '0', weight = 600 }, body) => `
  <div class="site" style="background:${back};color:${ink};--type:'${font}'">
    <header><b class="type" style="font-size:${size}px;letter-spacing:${spacing};font-weight:${weight}">${name}</b><span>${menu.join('</span><span>')}</span></header>
    <main>${body}</main>
  </div>`
const photo = (name, place = '50% 50%', size = 'cover') => `<div class="photo" style="background-image:${made(name)};background-position:${place};background-size:${size}"></div>`
const title = (text, style) => `<b class="type headline" style="${style}">${text}</b>`
const button = (text, back, ink = '#fff', radius = 4) => `<span class="press" style="background:${back};color:${ink};border-radius:${radius}px">${text}</span>`

export const STORES = {
  'ashgrove-interiors': site({ font: 'Newsreader', name: 'Ashgrove', menu: ['Living', 'Sleeping', 'Lighting', 'Journal'], back: '#f6f2ec', ink: '#2c2420', size: 27, weight: 500 }, photo('ashgrove', '0% 82%', '118%')
    + title('Rooms you<br>come home to', 'left:52px;top:26px;font-size:38px;font-weight:400') + `<div class="abs" style="left:52px;top:122px">38,214 pieces</div>`),
  'bristlecone-bikes': site({ font: 'Archivo Black', name: 'BRISTLECONE', menu: ['Bikes', 'Parts', 'Workshop'], back: '#16181a', ink: '#fff', size: 21, weight: 400 }, photo('bristlecone', '50% 70%')
    + `<div class="panel" style="left:26px;top:26px;width:272px;color:#16181a">${title('Book the workshop', 'position:static;display:block;font-size:24px;line-height:1.1;font-weight:400')}
      <div class="pick on" style="border-color:#a3202a">Full service <b>$120</b></div><div class="pick">Brakes and gears <b>$45</b></div>${button('Friday at 9:30', '#a3202a')}</div>`),
  'birkdal-ceramics': site({ font: 'Jost', name: 'Birkdal', menu: ['Bowls', 'Cups', 'Plates', 'Studio'], back: '#f3f5f5', ink: '#22343d', size: 26, weight: 500 }, photo('birkdal', '60% 60%')
    + `<div class="toggle" style="left:28px;top:28px"><span>For home</span><span class="on">For shops</span></div>` + title('By the case,<br>at shop prices', 'left:28px;top:100px;font-size:34px;font-weight:500') + `<div class="abs" style="left:28px;top:190px">Six bowls, 1 140 kr</div><div class="abs" style="left:28px;top:232px">${button('Order again', '#22343d', '#fff', 24)}</div>`),
  'savons-mirevoix': site({ font: 'Bodoni Moda', name: 'Savons Mirevoix', menu: ['Savons', 'Recharges', 'Atelier'], back: '#f4f1e8', ink: '#2f3a24', size: 24 }, photo('savons', '62% 62%', '112%')
    + title('Jamais<br>à court', 'left:96px;top:28px;font-size:42px;font-weight:500') + `<div class="panel" style="left:30px;bottom:28px;width:280px;color:#2f3a24"><div class="row"><span>Recharge, 500 ml</span><b>9,50 €</b></div><div class="pick on" style="border-color:#5d6b3a;margin-top:12px">Toutes les 6 semaines</div></div>`),
  'biscuits-armelou': site({ font: 'Fraunces', name: 'Armelou', menu: ['Biscuits', 'Coffrets', 'La maison'], back: '#fff8ea', ink: '#4a2c12', size: 28 }, photo('armelou', '70% 40%')
    + `<div class="panel" style="left:28px;top:34px;width:268px;color:#4a2c12"><b class="type" style="font-size:23px">Ajouter un mot</b><div class="note">Bon anniversaire,<br>Mamie !</div>${button('Coffret, 24 €', '#4a2c12', '#fff', 24)}</div>`),
  'fenwick-moor': site({ font: 'Libre Caslon Display', name: 'Fenwick &amp; Moor', menu: ['Jackets', 'Coats', 'The shop'], back: '#1f201e', ink: '#f2ede2', size: 26, weight: 400 }, photo('fenwick', '50% 8%', '112%')
    + `<div class="shade"></div>` + title('Come in. Try the tweed.', 'left:30px;bottom:30px;font-size:42px;font-weight:400;color:#fff')),
  'kiln-lane-pottery': site({ font: 'Work Sans', name: 'Kiln Lane', menu: ['Small', 'Smaller', 'Visit'], back: '#fff', ink: '#33261f', size: 21, weight: 500 }, photo('kiln', '64% 88%', '178%')
    + `<div class="abs" style="left:96px;bottom:26px;color:#33261f"><b style="display:block;font-size:22px;font-weight:600">Seed pot</b>7 cm tall, £18</div>`),
  'wattle-wren': site({ font: 'DM Serif Display', name: 'Wattle &amp; Wren', menu: ['Balms', 'Oils', 'Letters'], back: '#fffdf6', ink: '#3a3416', size: 26, weight: 400 }, photo('wattle', '60% 64%')
    + `<div class="panel" style="left:28px;top:30px;width:280px;color:#3a3416"><b class="type" style="font-size:25px;font-weight:400;line-height:1.15;display:block">A letter every Monday</b><div class="pick" style="color:#6d6746">Your email</div>${button('Write to me', '#e7b91c', '#2c2600', 24)}</div>`),
  'marigold-lane-sarees': site({ font: 'Marcellus', name: 'Marigold Lane', menu: ['Silk', 'Cotton', 'Weddings'], back: '#fff6e6', ink: '#5a1236', size: 26, weight: 400 }, photo('marigold', '72% 62%')
    + `<div class="shade shade--left"></div>` + title('Silk for the big day', 'left:28px;top:22px;font-size:38px;font-weight:400;color:#fff') + `<div class="abs" style="left:28px;bottom:24px;color:#fff">From ₹4,200</div>`),
  'beacon-hill-stationers': site({ font: 'Libre Baskerville', name: 'Beacon Hill', menu: ['Paper', 'Pens', 'Ink'], back: '#f7f5f0', ink: '#1f2d3d', size: 22, weight: 700 }, photo('beacon', '40% 66%')
    + `<div class="panel" style="right:26px;top:26px;width:290px;color:#1f2d3d"><small>At the till in the shop</small><div class="row" style="margin-top:10px"><span>Notebook, blue</span><b>£12.00</b></div><div class="row" style="margin:6px 0 12px"><span>Brass bell</span><b>£28.00</b></div><div class="pick on" style="border-color:#1f6b45;color:#17533a">Two left, here and online</div></div>`),
  'harbour-lane-books': site({ font: 'Lora', name: 'Harbour Lane Books', menu: ['New', 'Second-hand', 'Events'], back: '#faf6ee', ink: '#22303c', size: 23 }, photo('harbour', '50% 44%')
    + `<div class="shade"></div>` + title('Sit down. Read a page.', 'left:30px;bottom:96px;font-size:37px;font-weight:500;color:#fff') + `<div class="seek" style="left:30px;bottom:26px;width:420px">Search 14,000 titles</div>`),
  'pine-paddle-outfitters': site({ font: 'Barlow Condensed', name: 'PINE &amp; PADDLE', menu: ['Rent', 'Shop', 'Trips'], back: '#f5f4ee', ink: '#1d3a2c', size: 27, weight: 700, spacing: '.02em' }, photo('pine', '60% 70%')
    + `<div class="panel" style="left:26px;top:26px;width:312px;color:#1d3a2c"><b class="type" style="font-size:28px;font-weight:600">Rent a red canoe</b><div class="days">${['12', '13', '14', '15', '16', '17'].map((day, i) => `<span class="${i > 1 && i < 5 ? 'on' : ''}">${day}</span>`).join('')}</div><div class="row"><span>Three days, two paddles</span><b>$96</b></div></div>`),
  'copper-kettle-kitchen': site({ font: 'Bitter', name: 'Copper Kettle', menu: ['Pans', 'Baking', 'Tools'], back: '#fbf7f0', ink: '#3b2115', size: 24 }, photo('copper', '64% 50%')
    + `<div class="seek" style="left:26px;top:26px;width:318px;padding-right:0">for eggs that won’t stick</div><div class="panel" style="left:26px;top:86px;width:318px;color:#3b2115;padding:8px 20px">${[['Carbon steel pan', '$64'], ['Ceramic frying pan', '$58']].map(([what, price]) => `<div class="row" style="padding:11px 0"><span>${what}</span><b>${price}</b></div>`).join('')}</div>`),
  'hallonvik-candy': site({ font: 'Space Grotesk', name: 'Hallonvik', menu: ['Pick and mix', 'Bags', 'Vegan'], back: '#fff6f6', ink: '#3d0a22', size: 25, weight: 700 }, photo('hallonvik', '50% 62%')
    + title('Swedish candy<br>for your shelves', 'left:28px;top:24px;font-size:36px;font-weight:600') + `<div class="panel" style="left:28px;top:122px;width:262px;padding:16px 20px;color:#3d0a22"><div class="row"><span>Case of 12</span><b>For shops</b></div><div style="margin-top:12px">${button('Sign in to see prices', '#7a1540', '#fff', 24)}</div></div>`),
  'lumos-home': site({ font: 'Inter', name: 'LUMOS', menu: ['Living room', 'Dining', 'Office'], back: '#fff', ink: '#1d2330', size: 25, weight: 500 }, photo('/storefront/lumos/room-living', '50% 60%')
    + `<div class="panel" style="left:28px;bottom:26px;width:282px;color:#1d2330"><span>Winter home event</span><b style="display:block;margin:4px 0 16px;font-size:26px;line-height:1.15;letter-spacing:-.02em">20% off the living room</b>${button('See the rooms', '#4a5ba8', '#fff', 3)}</div>`),
  northfold: site({ font: 'Instrument Serif', name: 'Northfold', menu: ['Women', 'Men', 'Lookbook'], back: '#faf9f6', ink: '#161616', size: 29, weight: 400 }, photo('/storefront/northfold/hero', '60% 34%')
    + `<div class="shade"></div>` + title('Layers for the<br>cold months', 'left:28px;bottom:28px;font-size:48px;font-weight:400;color:#fff')),
  // The agency writes its emails: this is one of them.
  vitaheal: `<div class="photo" style="background-image:url('/storefront/vitaheal/unwind-2.jpg');background-position:0% 50%;background-size:150%"></div>
    <div class="card" style="left:34px;top:44px;width:356px;overflow:hidden;color:#0c2440"><div style="padding:18px 24px;border-bottom:1px solid #e6e9ed"><b style="font-size:20px">VITAHEAL</b></div><div style="padding:22px 24px 26px"><b class="title" style="font-size:24px">Your Unwind runs out on Friday</b><p style="margin:10px 0 20px">Shall we send the next one? It would be with you on Thursday.</p><span class="button" style="background:#0c2440;border-radius:4px">Yes, send it</span></div></div>`,
}

// The sample themes, each as the home page of a made-up store in that theme, with what the theme is good at in view. Fernbank has what
// Maropost asked to change: only a light shade under its words, and a slider with no pause button.
export const THEMES = {
  quayside: site({ font: 'Alfa Slab One', name: 'Quayside', menu: ['Fish', 'Bread', 'Cheese'], back: '#f4efe4', ink: '#14202b', size: 23, weight: 400 }, photo('quayside', '60% 52%')
    + title('Smoked<br>this morning', 'left:28px;top:34px;font-size:36px;font-weight:400;color:#fff') + `<div class="buy" style="left:28px;bottom:44px;flex-direction:column;align-items:flex-start;gap:12px"><span>Trout, 300 g <b>$14</b></span>${button('Add to cart', '#e5a21a', '#14202b', 24)}</div>`),
  fernbank: site({ font: 'Cormorant Garamond', name: 'Fernbank', menu: ['Plants', 'Chairs', 'Pots'], back: '#f7f6f0', ink: '#24351f', size: 30, weight: 600 }, photo('fernbank', '30% 40%')
    + `<div class="shade shade--leaves"></div>` + title('Bring the<br>garden in', 'left:36px;top:84px;font-size:58px;font-weight:600;color:#fff') + `<div class="abs" style="left:38px;top:226px;color:#fff">Ferns, pots and somewhere to sit</div><div class="dots"><i class="on"></i><i></i><i></i></div>`),
  harrow: site({ font: 'Tenor Sans', name: 'HARROW', menu: ['Lookbook', 'Coats', 'Boots'], back: '#fff', ink: '#16203a', size: 24, weight: 400, spacing: '.16em' }, photo('harrow', '100% 50%', '104%')
    + title('The winter list', 'right:32px;top:34px;width:278px;font-size:33px;font-weight:400') + `<div class="picks" style="right:32px;top:88px;width:278px"><span>Wool</span><span class="on">Navy</span><span>Under $300</span></div><div class="panel" style="right:32px;bottom:76px;width:278px;padding:18px 20px;color:#16203a"><div class="row"><span>Your size</span><b>M, as usual</b></div><div style="margin-top:12px">${button('Show 12 coats', '#16203a')}</div></div>`),
  lanternlight: site({ font: 'Gilda Display', name: 'Lanternlight', menu: ['Oils', 'Balms', 'Journal'], back: '#fff3ec', ink: '#5b2f22', size: 26, weight: 400 }, photo('lanternlight', '60% 66%')
    + `<div class="panel" style="left:28px;top:34px;width:276px;color:#5b2f22"><b class="type" style="font-size:25px;font-weight:400">What is inside</b>${[['Calendula', 'calms'], ['Sweet almond', 'softens'], ['Vitamin E', 'protects']].map(([what, does]) => `<div class="row" style="padding-top:14px"><span>${what}</span><span style="opacity:.75">${does}</span></div>`).join('')}<div style="margin-top:20px">${button('Evening oil, $28', '#b4552f', '#fff', 24)}</div></div>`),
}

export const STORES_CSS = `.site{position:absolute;inset:0;display:flex;flex-direction:column;font-size:17px}.site header{display:flex;flex:none;align-items:center;gap:24px;height:56px;padding:0 28px;font-size:17px}.site header b{flex:1;white-space:nowrap}.site main{position:relative;flex:1;overflow:hidden}
.type{font-family:var(--type),serif}.headline{position:absolute;line-height:1.08}.abs{position:absolute}.press{display:inline-block;padding:11px 20px;font-weight:600}.panel{position:absolute;border-radius:12px;padding:22px;background:#fff;box-shadow:0 14px 36px -10px rgba(20,16,10,.4)}.panel .row{justify-content:space-between}.panel small{margin:0;font-size:17px}
.pick{display:flex;justify-content:space-between;margin:12px 0;border:1.500px solid #d9d9d6;border-radius:8px;padding:10px 14px}.pick.on{border-width:2px}.pick+.pick{margin-top:-2px}.panel .pick:last-child{margin-bottom:0}.toggle{position:absolute;display:flex;border-radius:24px;padding:4px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.16)}.toggle span{border-radius:20px;padding:8px 18px}.toggle .on{background:#22343d;color:#fff}
.note{margin:12px 0 18px;border-radius:8px;padding:14px 16px;background:#fff3d6;font:600 27px/1.15 'Caveat',cursive}.seek{position:absolute;border-radius:26px;padding:13px 22px;background:#fff;color:#3c3c3c;box-shadow:0 8px 24px -8px rgba(20,16,10,.45)}.days{display:flex;gap:4px;margin:14px 0}.days span{flex:1;border-radius:8px;padding:10px 0;text-align:center}.days .on{background:#b3261e;color:#fff;font-weight:600}
.buy{position:absolute;display:flex;align-items:center;gap:18px;color:#fff}.buy b{margin-left:8px}.picks{position:absolute;display:flex;gap:8px}.picks span{border:1.500px solid #c9cedb;border-radius:20px;padding:7px 14px;background:#fff;font-size:16px;white-space:nowrap}.picks .on{border-color:#16203a;background:#16203a;color:#fff}
.dots{position:absolute;left:0;right:0;bottom:20px;display:flex;justify-content:center;gap:10px}.dots i{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.55)}.dots .on{background:#fff}.shade{position:absolute;inset:0;background:linear-gradient(0deg,rgba(15,13,10,.78),rgba(15,13,10,.1) 62%,transparent)}.shade--leaves{background:linear-gradient(90deg,rgba(18,28,14,.5),rgba(18,28,14,.22) 52%,transparent 74%)}.shade--left{background:linear-gradient(90deg,rgba(40,10,24,.82),rgba(40,10,24,.3) 46%,transparent 70%)}`

export const FONTS = 'Alfa+Slab+One|Cormorant+Garamond:wght@400..700|Tenor+Sans|Gilda+Display|Archivo+Black|Instrument+Serif|Space+Grotesk:wght@400..700|Barlow+Condensed:wght@600;700|Bitter:wght@400..700|Bodoni+Moda:wght@400..700|Caveat:wght@600|DM+Serif+Display|Fraunces:wght@400..700|Jost:wght@400..700|Libre+Baskerville:wght@400;700|Libre+Caslon+Display|Lora:wght@400..700|Marcellus|Newsreader:wght@400..700|Work+Sans:wght@400..700'

// A shop as a small square beside what it says, and a theme beside its name: a close-up of what it sells. [photo, the point in its middle in %, zoom in %]
export const FACES = {
  'lumos-home': ['/storefront/lumos/orbit-lamp-1', 41, 29, 170], northfold: ['/storefront/northfold/tile-knitwear', 50, 50, 150], vitaheal: ['/storefront/vitaheal/unwind-2', 48, 53, 150],
  'hallonvik-candy': ['hallonvik', 48, 65, 330], daybloom: ['/storefront/daybloom/tile-immunity', 70, 62, 260], 'aurora-outdoor': ['/storefront/aurora/basecamp-pack-1', 52, 45, 140], 'torqline-auto-parts': ['/storefront/torqline/brake-rotor-truck-2', 50, 50, 130],
  quayside: ['quayside', 58, 50, 200], fernbank: ['fernbank', 32, 42, 200], harrow: ['harrow', 28, 48, 230], lanternlight: ['lanternlight', 66, 62, 270],
  'ashgrove-interiors': ['ashgrove', 74, 68, 250], 'bristlecone-bikes': ['bristlecone', 68, 62, 210], 'birkdal-ceramics': ['birkdal', 66, 62, 260], 'savons-mirevoix': ['savons', 58, 66, 330],
  'biscuits-armelou': ['armelou', 68, 46, 290], 'fenwick-moor': ['fenwick', 34, 60, 260], 'kiln-lane-pottery': ['kiln', 66, 71, 330], 'wattle-wren': ['wattle', 50, 44, 280],
  'marigold-lane-sarees': ['marigold', 38, 56, 290], 'beacon-hill-stationers': ['beacon', 52, 60, 270], 'harbour-lane-books': ['harbour', 22, 64, 290], 'pine-paddle-outfitters': ['pine', 68, 68, 230], 'copper-kettle-kitchen': ['copper', 50, 69, 340],
  'juniper-row-florist': ['juniper', 50, 56, 230], 'old-mill-hardware': ['oldmill', 68, 66, 300], 'marrow-thyme-deli': ['marrow', 42, 56, 270], 'little-orchard-cider': ['orchard', 62, 62, 260], 'granite-peak-supply': ['granite', 46, 62, 230],
}

// Each partner's logo: one plain shape on its own colour.
export const COMPANY_LOGOS = {
  brindle: ['#8c2f1b', '<g fill="#f6d9b8"><path d="M30 20h20c14 0 22 6 22 16 0 6-3 10-8 12 7 2 11 7 11 14 0 11-9 16-23 16H30z"/></g><g fill="#8c2f1b"><path d="M42 31h8c5 0 8 2 8 6s-3 6-8 6h-8zM42 53h10c6 0 9 2 9 7s-3 7-9 7H42z"/></g>'],
  hollowmere: ['#12313f', '<path fill="#bfe3ea" d="M14 58c8-7 15-7 23 0s15 7 23 0 15-7 22 0v22H14z"/><circle cx="60" cy="32" r="13" fill="#ffd166"/>'],
  mosswork: ['#dfe8cf', '<g fill="#3f5b22"><circle cx="32" cy="58" r="17"/><circle cx="62" cy="60" r="15"/><circle cx="47" cy="42" r="18"/></g>'],
  merrowfield: ['#33475b', '<g fill="#e8dcc0"><rect x="22" y="52" width="12" height="24" rx="3"/><rect x="42" y="38" width="12" height="38" rx="3"/><rect x="62" y="22" width="12" height="54" rx="3"/></g>'],
  'tansy-hart': ['#f7e3a1', '<g fill="#c98a00"><circle cx="48" cy="26" r="10"/><circle cx="67" cy="40" r="10"/><circle cx="60" cy="63" r="10"/><circle cx="36" cy="63" r="10"/><circle cx="29" cy="40" r="10"/></g><circle cx="48" cy="47" r="11" fill="#5c3d00"/>'],
  oxbow: ['#1f5f8b', '<path fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" d="M26 22v24a22 22 0 0 0 44 0V22"/>'],
  fennimoor: ['#ef7d3b', '<path fill="#3a1600" d="M48 18c4 14 24 22 24 42a24 24 0 0 1-48 0c0-20 20-28 24-42z"/><path fill="#ef7d3b" d="M48 46c3 7 11 11 11 20a11 11 0 0 1-22 0c0-9 8-13 11-20z"/>'],
  'pennant-rye': ['#244c3a', '<path stroke="#f1e6c8" stroke-width="6" stroke-linecap="round" d="M28 18v62"/><path fill="#f1e6c8" d="M31 22l46 14-46 16z"/>'],
  dovetide: ['#cfe3f7', '<path fill="#1e4e86" d="M18 46c12 0 18-6 24-16 5-9 16-11 24-6l12 4-10 6c0 20-14 32-32 32-7 0-13-2-18-6 7 0 12-2 16-5-8 0-13-4-16-9z"/><path fill="none" stroke="#1e4e86" stroke-width="5" stroke-linecap="round" d="M20 80c6-5 12-5 18 0s12 5 18 0 12-5 18 0"/>'],
  larkfield: ['#1d3f8f', '<path fill="#fff" d="M16 54c14 2 24-4 32-16 4-7 11-11 20-9l10 6-9 3c0 22-15 36-34 36-8 0-15-3-20-8 9 1 16-1 21-5-9 0-16-2-20-7z"/><circle cx="67" cy="35" r="2.500" fill="#1d3f8f"/>'],
  wrenhollow: ['#f2b705', '<g fill="#2b2100"><circle cx="34" cy="36" r="17"/><circle cx="62" cy="36" r="17"/><circle cx="48" cy="26" r="16"/><path d="M36 44h24l4 38H32z"/></g><circle cx="48" cy="58" r="7.500" fill="#f2b705"/>'],
  saltbriar: ['#dfeee9', '<g fill="none" stroke="#0f5e5a" stroke-width="7" stroke-linecap="round"><path d="M48 80V22"/><path d="M48 62c-14 0-20-7-20-18 14 0 20 7 20 18zM48 46c14 0 20-7 20-18-14 0-20 7-20 18z" stroke-linejoin="round"/></g>'],
  stonecrop: ['#3b4a3f', '<g fill="#e9e2d2"><ellipse cx="48" cy="70" rx="28" ry="10"/><ellipse cx="50" cy="50" rx="21" ry="9"/><ellipse cx="46" cy="32" rx="14" ry="8"/></g>'],
  hearthside: ['#c8451b', '<path fill="#fff" d="M18 78V46a30 30 0 0 1 60 0v32H62V48a14 14 0 0 0-28 0v30z"/><path fill="#ffd166" d="M48 52c6 8 9 12 9 18a9 9 0 0 1-18 0c0-6 4-9 9-18z"/>'],
  ternbridge: ['#0b7fab', '<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M14 62h68"/><path d="M18 62c6-26 18-34 30-34s24 8 30 34"/><path d="M34 62V38M48 62V28M62 62V38" stroke-width="5"/></g>'],
  'paper-lantern': ['#7a1f3d', '<path fill="#ffb14e" d="M48 20c18 0 27 12 27 26S66 72 48 72 21 60 21 46s9-26 27-26z"/><g fill="none" stroke="#7a1f3d" stroke-width="4"><path d="M36 22c-6 14-6 34 0 48M60 22c6 14 6 34 0 48M48 20v52"/></g><path stroke="#ffb14e" stroke-width="5" stroke-linecap="round" d="M40 14h16M48 76v9"/>'],
  'cobble-quay': ['#5b4ab0', '<g fill="#fff"><rect x="16" y="26" width="26" height="18" rx="6"/><rect x="48" y="26" width="32" height="18" rx="6"/><rect x="16" y="50" width="36" height="18" rx="6"/><rect x="58" y="50" width="22" height="18" rx="6" fill="#ffd166"/></g>'],
  quillmark: ['#4b2fa3', '<path fill="#fff" d="M76 18C48 20 28 36 24 64l-4 14 6-2c2-6 5-10 9-13 22 2 38-16 41-45z"/><path fill="none" stroke="#4b2fa3" stroke-width="4" stroke-linecap="round" d="M62 32C48 42 38 52 31 66"/>'],
}
