// The sample apps' pictures, 640 by 400, drawn at 2.5 times by render.mjs. The first is the app at work in a demo store
// that reviewed it: a photo of the store fills the frame, and over it stands one piece of the app's own screen, close up.
// The second ('<id>-2') is what the merchant sees: the app's own window, on a pale shade of its colour.

const star = (size, fill = '#e9a100') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}"><path d="M12 1.8l3.1 6.5 7 .9-5.1 4.9 1.3 7L12 17.7l-6.3 3.4 1.3-7L1.9 9.2l7-.9z"/></svg>`
const stars = (size, filled = 5) => `<span class="row" style="gap:2px">${star(size).repeat(filled)}${star(size, '#d6dbe1').repeat(5 - filled)}</span>`
const tick = (colour) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5.2 5.2L20 7"/></svg>`
const photo = (path, place = '50% 50%', size = 'cover') => `<div class="photo" style="background-image:url('/storefront/${path}.jpg');background-position:${place};background-size:${size}"></div>`
const thumb = (path, size, place = '50% 50%', radius = 10, zoom = 100) => `<span class="thumb" style="width:${size}px;height:${size}px;border-radius:${radius}px;background-image:url('/storefront/${path}.jpg');background-position:${place};background-size:${zoom}%"></span>`

/** The app's own window: a title, and lines of a thumbnail, words and something at the end. */
const win = (tint, title, end, body) => `<div style="position:absolute;inset:0;background:${tint}"></div><div class="win"><div class="row win__head"><b class="title">${title}</b><span class="win__end">${end}</span></div>${body}</div>`
const line = (lead, title, sub, end = '') => `<div class="row item">${lead}<div style="flex:1;min-width:0"><b class="item__name">${title}</b><small style="margin:0">${sub}</small></div>${end}</div>`
const pill = (text, back, ink) => `<span class="pill" style="background:${back};color:${ink}">${text}</span>`
const on = (colour) => `<span class="switch" style="background:${colour}"></span>`
const meter = (name, part, says, colour) => `<div class="meter"><div class="row" style="justify-content:space-between"><b class="item__name">${name}</b><span>${says}</span></div><div class="bar" style="margin-top:9px"><i style="width:${part}%;background:${colour}"></i></div></div>`

export const SCENES = {
  // Starling Reviews at Lumos Home: shoppers' own photos under a lamp.
  1012: photo('lumos/orbit-lamp-1', '100% 26%', '128%') + `
    <div class="card" style="left:262px;top:44px;width:352px;padding:22px">
      <div class="row" style="gap:10px"><b class="big">4.8</b><div>${stars(18)}<small>64 reviews of this lamp</small></div></div>
      <div class="row" style="gap:8px;margin:16px 0 18px">${thumb('lumos/orbit-lamp-2', 71)}${thumb('lumos/orbit-lamp-2', 71, '52% 22%', 10, 230)}${thumb('lumos/orbit-lamp-1', 71, '50% 40%')}<span class="more">+9</span></div>
      <div class="rule"></div>
      <div class="row" style="gap:8px;margin-top:16px">${stars(15)}<small style="margin:0">Hanna, two weeks ago</small></div>
      <p>It fills the dark corner by the sofa. Everyone asks where we found it.</p>
    </div>`,
  // Punchcard Club at Northfold: points on the way to money off.
  1011: photo('northfold/tile-knitwear', '50% 40%') + `
    <div class="card" style="left:36px;bottom:34px;width:340px;padding:24px">
      <small style="margin:0">Your Northfold points</small>
      <b class="huge">420</b>
      <div class="bar" style="margin:14px 0 10px"><i style="width:84%;background:#c93a2b"></i></div>
      <p style="margin:0">80 more and you get <b>$20 off</b></p>
    </div>`,
  // Winback Letters at Daybloom: a letter that reads as if someone wrote it.
  1037: photo('daybloom/daily-greens-2', '50% 42%') + `
    <div class="card" style="right:34px;bottom:32px;width:334px;padding:24px 26px 26px">
      <small style="margin:0">From Daybloom</small>
      <b class="title" style="margin:6px 0 10px">We kept your usual, Maya</b>
      <p style="margin:0 0 18px">It has been ten weeks since your last Daily Greens. Here is $5 off the next one. No hurry.</p>
      <span class="button" style="background:#27408b">Order it again</span>
    </div>`,
  // Bundlewright at Vitaheal: three products, one price.
  1035: photo('vitaheal/tile-sleep', '50% 50%') + `
    <div class="card" style="left:96px;top:50px;width:448px;padding:26px">
      <b class="title">Build your starter kit</b>
      <div class="row" style="gap:12px;margin:18px 0;justify-content:space-between">${thumb('vitaheal/clear-focus-1', 104, '50% 50%', 12)}<span class="plus">+</span>${thumb('vitaheal/magnesium-1', 104, '50% 50%', 12)}<span class="plus">+</span>${thumb('vitaheal/balance-1', 104, '50% 50%', 12)}</div>
      <div class="row" style="justify-content:space-between"><div><b class="title">$89.99</b> <s>$105.97</s></div><span class="button" style="background:#0f7c7c">Add all three</span></div>
    </div>`,
  // Giftwell Notes at Daybloom: wrapping and a few words.
  1043: photo('daybloom/story-subscribe', '50% 60%') + `
    <div class="card" style="right:30px;bottom:34px;width:330px;padding:24px">
      <div class="row" style="justify-content:space-between"><b class="title">Make it a gift</b><span class="switch" style="background:#7146cf"></span></div>
      <div class="field" style="margin:16px 0">Feel better soon.<br>Love, Mom</div>
      <div class="row" style="gap:10px">${tick('#7146cf')}<p style="margin:0;flex:1">Brown paper, string</p><b>$4.00</b></div>
    </div>`,
  // Askwell Chat at Aurora Outdoor: it knows the order.
  1030: photo('aurora/tile-jackets', '30% 40%') + `
    <div style="position:absolute;right:30px;bottom:30px;width:356px;display:grid;gap:10px">
      <div class="bubble" style="justify-self:end;background:#1d2030;color:#fff">Has my jacket shipped yet?</div>
      <div class="bubble" style="display:grid;grid-template-columns:62px 1fr;gap:14px;align-items:center">${thumb('aurora/summit-down-w-1', 62)}<span>Yes, your Summit Down left on Tuesday. Expect it on <b>Friday</b>.</span></div>
    </div>`,
  // Parcelwatch Tracking at Torqline: where the parcel is.
  1018: photo('torqline/hero', '50% 88%') + `
    <div class="card near" style="right:22px;top:22px;width:372px;padding:22px">
      <div class="row" style="gap:14px">${thumb('torqline/brake-rotor-truck-2', 58)}<div><b class="title">Arriving today by 6 pm</b><small>Brake rotors, 2 boxes</small></div></div>
      <div class="steps" style="margin-top:20px">${['Packed', 'Sent', 'In your city', 'Delivered'].map((name, i) => `<span class="${i < 3 ? 'on' : ''}"><i></i>${name}</span>`).join('')}</div>
    </div>`,
  // Slotwise Delivery at Lumos Home: a day someone is home.
  1042: photo('lumos/arlo-sofa-1', '50% 62%') + `
    <div class="card near" style="right:22px;top:22px;width:330px;padding:22px">
      <b class="title">When are you home?</b>
      <div class="row" style="gap:8px;margin:16px 0 8px">${[['Thu', 7], ['Fri', 8], ['Sat', 9], ['Mon', 11]].map(([day, date], i) => `<span class="day ${i === 2 ? 'on' : ''}">${day}<b>${date}</b></span>`).join('')}</div>
      <div class="row" style="gap:8px"><span class="slot">8 to 12</span><span class="slot on">12 to 4</span><span class="slot">4 to 8</span></div>
    </div>`,
  // Stocktide Forecast at Northfold: when the coats run out.
  1026: photo('northfold/wool-blend-car-coat-camel', '0% 68%', '134%') + `
    <div class="card near" style="left:22px;bottom:22px;width:282px;padding:20px 22px">
      <small style="margin:0">Car coat, camel</small>
      <b class="title" style="margin-top:4px">Sold out in five weeks</b>
      <div class="bars" style="margin:16px 0">${[92, 84, 76, 64, 54, 40, 27, 14, 5].map((height, i) => `<i style="height:${height}%;background:${i < 4 ? '#17385c' : '#a9cfe6'}"></i>`).join('')}</div>
      <p style="margin:0">Order <b>60</b> this week</p>
    </div>`,
  // Ledgerline Sync at Vitaheal: last night's sales, in the books.
  1021: photo('vitaheal/clear-focus-2', '100% 34%', '128%') + `
    <div class="card near" style="right:22px;top:22px;width:332px;padding:20px 22px">
      <div class="row" style="gap:10px;margin-bottom:12px"><span class="round" style="background:#dff0e5">${tick('#1f6b45')}</span><b class="title">Monday is in your books</b></div>
      ${[['Sales', '$3,182.40'], ['Refunds', '&minus;$64.00'], ['Card fees', '&minus;$95.47']].map(([what, sum]) => `<div class="line"><span>${what}</span><span>${sum}</span></div>`).join('')}
      <div class="line line--sum"><b>To your bank</b><b>$3,022.93</b></div>
    </div>`,

  // What the merchant sees.
  '1012-2': win('#fdf3d3', 'New reviews', 'This week', line(thumb('lumos/orbit-lamp-2', 62), stars(16), '“It fills the dark corner.”', 'Orbit lamp') + line(thumb('lumos/arlo-sofa-1', 62), stars(16), '“The cat agrees.”', 'Arlo sofa') + line(thumb('lumos/weave-rug-1', 62), stars(16, 4), '“Softer than it looks.”', 'Weave rug')),
  '1011-2': win('#fbe7e3', 'What earns points', 'Northfold', line('', 'Every dollar spent', '1 point', on('#c93a2b')) + line('', 'A birthday', '50 points', on('#c93a2b')) + line('', 'A review with a photo', '20 points', on('#c93a2b'))),
  '1037-2': win('#e4e9f7', 'Who came back', '11 of 83 letters', line(thumb('daybloom/daily-greens-1', 62), 'Maya', 'Daily Greens, again', '<b>$34.00</b>') + line(thumb('daybloom/collagen-1', 62), 'Tobias', 'Collagen, and a first Omega-3', '<b>$58.00</b>') + line(thumb('daybloom/magnesium-1', 62), 'Ines', 'Magnesium', '<b>$24.00</b>')),
  '1035-2': win('#dcefec', 'Starter kit', 'You can sell 64 more', line(thumb('vitaheal/clear-focus-1', 62), 'Clear Focus', 'One in each kit', '<span>212 left</span>') + line(thumb('vitaheal/magnesium-1', 62), 'Magnesium', 'One in each kit', pill('64 left', '#fdeccb', '#6b4200')) + line(thumb('vitaheal/balance-1', 62), 'Balance', 'One in each kit', '<span>158 left</span>')),
  '1043-2': win('#ece5fa', 'Notes to print today', '3 orders', line(thumb('daybloom/daily-greens-1', 62), 'Feel better soon. Love, Mom', 'Daily Greens, in brown paper', pill('Print', '#7146cf', '#fff')) + line(thumb('daybloom/collagen-1', 62), 'Happy birthday, Jo!', 'Collagen', pill('Next', '#eef0f3', '#3d4856')) + line(thumb('daybloom/sleep-gummies-1', 62), 'Sleep well in the new house', 'Sleep gummies, in brown paper', pill('Next', '#eef0f3', '#3d4856'))),
  '1030-2': win('#e3e5ee', 'Priya asks about her jacket', 'Just now', `<div class="row" style="gap:18px;align-items:start;padding:20px 24px"><div style="flex:1;display:grid;gap:10px"><div class="said">Has my jacket shipped yet?</div><div class="said" style="background:#1d2030;color:#fff;justify-self:end">Yes, it left on Tuesday. Expect it on Friday.</div><div class="said">Perfect, thank you!</div></div><div class="aside"><small style="margin:0 0 8px">Her last order</small>${thumb('aurora/summit-down-w-1', 84)}<b class="item__name" style="margin-top:10px">Summit Down, M</b><small style="margin:0">Paid. Sent Tuesday</small></div></div>`),
  '1018-2': win('#dcf0e6', 'Parcels that need attention', '3 of 212', line('<span class="dot" style="background:#d2402f"></span>', 'Brake rotors, Ohio', 'Two days late. The shopper knows', pill('Late', '#fbe0dc', '#8d1f14')) + line('<span class="dot" style="background:#e9a100"></span>', 'Floor mats, Texas', 'Nobody was home', pill('Tries again', '#fdeccb', '#6b4200')) + line('<span class="dot" style="background:#e9a100"></span>', 'Spark plugs, Maine', 'The street number is missing', pill('Write', '#17202b', '#fff'))),
  '1042-2': win('#e1eafd', 'Saturday the 9th', '23 of 36 booked', `<div style="padding:8px 24px">${meter('8 to 12', 92, '11 of 12', '#2563eb')}${meter('12 to 4', 75, '9 of 12', '#2563eb')}${meter('4 to 8', 25, '3 of 12', '#2563eb')}</div>`),
  '1026-2': win('#e2f0f8', 'Order this week', 'Monday', line(thumb('northfold/wool-blend-car-coat-camel', 62, '50% 30%'), 'Car coat, camel', 'Sold out in five weeks', '<b class="title">60</b>') + line(thumb('northfold/merino-crewneck-sweater-rust', 62, '50% 30%'), 'Merino crewneck, rust', 'Sold out in six weeks', '<b class="title">40</b>') + line(thumb('northfold/lambswool-scarf-1', 62), 'Lambswool scarf', 'The supplier needs three weeks', '<b class="title">85</b>')),
  '1021-2': win('#f3eddf', 'One order does not match', 'Monday', line(`<span class="round" style="background:#fdeccb;color:#6b4200;font-weight:700">!</span>`, 'Order 2291', 'Refunded twice, $64.00 each time', pill('Open it', '#1f6b45', '#fff')) + line(`<span class="round" style="background:#dff0e5">${tick('#1f6b45')}</span>`, '47 other orders', 'In your books') + line(`<span class="round" style="background:#dff0e5">${tick('#1f6b45')}</span>`, 'Tax and card fees', 'Kept apart')),

  // Apps that are not in the store yet, and come into it when Maropost approves them.
  1044: photo('northfold/tile-new-in', '50% 34%') + `
    <div class="card" style="left:36px;bottom:34px;width:346px;padding:24px"><small style="margin:0">Ready to send today</small><b class="huge">38</b><p style="margin:2px 0 18px">In the order you pack them</p><span class="button" style="background:#b4500f">Print 38 labels</span></div>`,
  '1044-2': win('#fbe9dc', 'Sorted by shelf', '38 labels', line('<span class="shelf">A</span>', 'Knitwear', '16 orders', pill('Printed', '#dff0e5', '#17533a')) + line('<span class="shelf">B</span>', 'Shirts and tees', '13 orders', pill('Printing', '#fdeccb', '#6b4200')) + line('<span class="shelf">C</span>', 'Trousers', '9 orders', pill('Next', '#eef0f3', '#3d4856'))),
  1045: photo('northfold/tile-sale', '50% 30%') + `
    <div class="card" style="right:34px;top:40px;width:340px;padding:24px"><b class="title">Why is it coming back?</b><div style="display:grid;gap:9px;margin:16px 0 18px"><span class="slot" style="text-align:left;padding:10px 14px">It is too big</span><span class="slot on" style="text-align:left;padding:10px 14px;background:#1f6b45;border-color:#1f6b45">It is too small</span><span class="slot" style="text-align:left;padding:10px 14px">I changed my mind</span></div><span class="button" style="background:#17202b">Get my label</span></div>`,
  '1045-2': win('#e0efe6', 'Why things come back', 'This month', `<div style="padding:8px 24px">${meter('Too small', 62, '18', '#1f6b45')}${meter('Changed my mind', 34, '10', '#1f6b45')}${meter('Arrived damaged', 11, '3', '#1f6b45')}</div>`),
  1046: photo('northfold/linen-overshirt-sand', '100% 46%', '100%') + `
    <div class="card" style="left:30px;bottom:30px;width:326px;padding:22px"><b class="title">How should it fit?</b><div class="row" style="gap:8px;margin:16px 0 20px"><span class="slot">Close</span><span class="slot on" style="background:#8a5a00;border-color:#8a5a00">Relaxed</span><span class="slot">Loose</span></div><div class="rule"></div><div class="row" style="gap:14px;margin-top:18px"><b class="huge" style="font-size:48px">L</b><p style="margin:0">Your size in this one. It runs a little small.</p></div></div>`,
  '1046-2': win('#fbf0d9', 'What runs small', 'From your returns', line(thumb('northfold/linen-overshirt-sand', 62, '50% 50%'), 'Linen overshirt, sand', 'One in five came back as too small', pill('Says so', '#fdeccb', '#6b4200')) + line(thumb('northfold/slim-chino-1', 62, '50% 20%'), 'Slim chino', 'One in nine', pill('Watching', '#eef0f3', '#3d4856')) + line(thumb('northfold/lambswool-cardigan-1', 62, '50% 20%'), 'Lambswool cardigan', 'Fits as the chart says', pill('Right', '#dff0e5', '#17533a'))),
  1040: photo('lumos/halden-console-1', '50% 50%') + `
    <div class="card" style="right:34px;bottom:34px;width:356px;padding:22px"><small style="margin:0 0 14px">Goes with your console</small><div class="row" style="gap:16px">${thumb('lumos/vase-trio-1', 92, '50% 50%', 12)}<div><b class="title">Vase trio</b><p style="margin:2px 0 0"><b>$89</b> <s>$109</s></p></div></div><span class="button" style="background:#b4500f;margin-top:18px">Add to cart</span></div>`,
  '1040-2': win('#fbe9dc', 'Offers this week', '', line(thumb('lumos/vase-trio-1', 62), 'Vase trio, with a console', 'Taken by one in six', on('#b4500f')) + line(thumb('lumos/cloud-bedding-1', 62), 'Bedding, with a bed', 'Taken by one in four', on('#b4500f')) + line(thumb('lumos/lantern-set-1', 62), 'Lanterns, with a desk', 'Nobody wants it. Stopped', pill('Stopped', '#eef0f3', '#3d4856'))),
  1041: photo('northfold/merino-crewneck-sweater-rust', '0% 32%', '126%') + `
    <div class="card" style="right:34px;bottom:40px;width:300px;padding:24px"><small style="margin:0">Merino crewneck</small><b class="title" style="margin:4px 0 16px">Rust</b><div class="row" style="gap:14px">${['#a4492c', '#d9cbb2', '#26324a'].map((colour, i) => `<span style="width:50px;height:50px;border-radius:50%;background:${colour};box-shadow:0 0 0 3px #fff,0 0 0 ${i ? 4 : 6}px ${i ? '#d5dae0' : '#17202b'}"></span>`).join('')}</div></div>`,
  '1041-2': win('#fbe7e3', 'Colours from your photos', '3 found', line(thumb('northfold/merino-crewneck-sweater-rust', 62, '50% 34%'), 'Rust', 'One photo', '<span class="chipcolour" style="background:#a4492c"></span>') + line(thumb('northfold/merino-crewneck-sweater-oat', 62, '50% 34%'), 'Oat', 'One photo', '<span class="chipcolour" style="background:#d9cbb2"></span>') + line(thumb('northfold/merino-crewneck-sweater-navy', 62, '50% 34%'), 'Navy', 'Was “Dark blue 2”', '<span class="chipcolour" style="background:#26324a"></span>')),
  1048: photo('aurora/story-trail', '50% 40%') + `
    <div class="card" style="left:36px;bottom:34px;width:356px;padding:24px"><small style="margin:0">Thank you, your order is in</small><b class="title" style="margin:4px 0 16px">Where did you hear of us?</b><div class="row" style="gap:8px;flex-wrap:wrap">${['A friend', 'A search', 'Instagram', 'On the trail'].map((way, i) => `<span class="pill" style="font-size:16px;padding:9px 16px;${i ? 'box-shadow:inset 0 0 0 1.500px #cfd5dc' : 'background:#1f6b45;color:#fff'}">${way}</span>`).join('')}</div></div>`,
  '1048-2': win('#e0efe6', 'Where did you hear of us?', '214 answers', `<div style="padding:8px 24px">${meter('A friend', 48, '103', '#1f6b45')}${meter('A search', 29, '62', '#1f6b45')}${meter('Instagram', 23, '49', '#1f6b45')}</div>`),
}

export const CSS = `*{box-sizing:border-box;margin:0}body{width:640px;height:400px;overflow:hidden;position:relative;font:500 17px/1.42 Inter,sans-serif;color:#17202b;font-feature-settings:'ss01','cv11';-webkit-font-smoothing:antialiased}
.photo{position:absolute;inset:0;background-repeat:no-repeat}.card{position:absolute;border-radius:18px;background:#fff;box-shadow:0 1px 2px rgba(15,23,35,.12),0 18px 44px -8px rgba(15,23,35,.34)}
.row{display:flex;align-items:center}b{font-weight:650}.big{font-size:38px;line-height:1;letter-spacing:-.03em}.huge{display:block;font-size:60px;line-height:1.08;letter-spacing:-.04em}.title{display:inline-block;font-size:21px;line-height:1.25;letter-spacing:-.015em}
small{display:block;margin-top:3px;font-size:15px;color:#5a6675}p{margin-top:8px}s{color:#5a6675;margin-left:6px}.rule{height:1px;background:#e6e9ed}.thumb{display:block;flex:none}.more{display:grid;place-items:center;width:71px;height:71px;border-radius:10px;background:#eef0f3;color:#3d4856;font-weight:600}.near{zoom:1.26}
.bar{height:10px;border-radius:5px;background:#eceef1;overflow:hidden}.bar i{display:block;height:100%;border-radius:5px}.button{display:inline-block;border-radius:22px;padding:10px 20px;color:#fff;font-weight:600}.plus{color:#7b8694;font-size:24px}
.switch{width:46px;height:28px;border-radius:14px;position:relative}.switch:after{content:'';position:absolute;right:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff}.field{border:1.5px solid #cfd5dc;border-radius:12px;padding:12px 14px;min-height:76px}
.bubble{background:#fff;border-radius:18px;padding:13px 17px;box-shadow:0 10px 26px -8px rgba(15,23,35,.4)}.round{display:grid;place-items:center;width:32px;height:32px;border-radius:50%}
.steps{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;font-size:14.5px;color:#5a6675}.steps span{display:grid;gap:8px}.steps i{width:14px;height:14px;border-radius:50%;background:#d6dbe1}.steps .on{color:#17202b}.steps .on i{background:#0e8f5b}
.day,.slot{flex:1;border:1.5px solid #d5dae0;border-radius:12px;text-align:center;font-size:15px;padding:8px 0}.day b{display:block;font-size:22px;line-height:1.2}.slot{padding:10px 0}.day.on,.slot.on{border-color:#2563eb;background:#2563eb;color:#fff}
.bars{display:flex;align-items:end;gap:7px;height:86px}.bars i{flex:1;border-radius:4px 4px 0 0}.line{display:flex;justify-content:space-between;padding:7px 0;font-variant-numeric:tabular-nums}.line--sum{border-top:1px solid #dfe3e8;margin-top:5px;padding-top:12px}
.win{position:absolute;left:44px;right:44px;top:44px;bottom:-30px;border-radius:18px;background:#fff;box-shadow:0 1px 2px rgba(15,23,35,.1),0 18px 44px -12px rgba(15,23,35,.28)}.win__head{justify-content:space-between;padding:20px 24px 16px;border-bottom:1px solid #e6e9ed}.win__end{color:#5a6675}.win small{font-size:17px}
.item{gap:16px;padding:13px 24px;min-height:88px}.item+.item{border-top:1px solid #eef0f3}.item__name{display:block;font-size:18px}.switch{flex:none}.pill{flex:none;border-radius:20px;padding:6px 14px;font-size:15.500px;font-weight:600}.dot{width:14px;height:14px;border-radius:50%}.round{font-size:20px;flex:none}
.meter{padding:16px 0}.shelf{display:grid;place-items:center;width:52px;height:52px;border-radius:12px;background:#b4500f;color:#fff;font-size:24px;font-weight:700}.chipcolour{width:44px;height:44px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(15,23,35,.12)}.said{justify-self:start;max-width:280px;border-radius:16px;padding:12px 16px;background:#eef0f3}.aside{width:190px;padding-left:20px;border-left:1px solid #e6e9ed}`

// Each app's logo: one plain shape on its own colour.
export const LOGOS = {
  1012: ['#f6b91a', '<path fill="#3a2600" d="M26 22h44a10 10 0 0 1 10 10v28a10 10 0 0 1-10 10H48L32 82V70h-6a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10z"/><path fill="#f6b91a" d="M48 30l4.9 10 11 1.6-8 7.7 1.9 11L48 55.100l-9.800 5.200 1.900-11-8-7.700 11-1.600z"/>'],
  1011: ['#d2402f', `<g fill="#fff">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${27 + (i % 3) * 21}" cy="${37 + Math.floor(i / 3) * 22}" r="7.500"/>`).join('')}</g><circle cx="69" cy="59" r="6" fill="none" stroke="#fff" stroke-width="3.500" opacity=".75"/>`],
  1037: ['#27408b', '<path fill="#fff" d="M18 42l30-20 30 20v30a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5z"/><path fill="none" stroke="#27408b" stroke-width="5" stroke-linejoin="round" d="M20 45l28 18 28-18"/>'],
  1035: ['#0f7c7c', '<rect x="20" y="50" width="26" height="26" rx="5" fill="#fff"/><rect x="50" y="50" width="26" height="26" rx="5" fill="#9fdcd2"/><rect x="35" y="20" width="26" height="26" rx="5" fill="#ffd166"/>'],
  1043: ['#7146cf', '<g fill="#fff"><path d="M46 46C34 26 18 24 18 36s14 16 28 12zM50 46c12-20 28-22 28-10s-14 16-28 12z"/><path d="M44 52l-14 24 12-3 6-18zM52 52l14 24-12-3-6-18z"/><circle cx="48" cy="48" r="7.500"/></g>'],
  1030: ['#1d2030', '<path fill="#fff" d="M48 20c17 0 30 11 30 26S65 72 48 72c-4 0-8-.6-11-1.800L21 76l5-13c-5-4.500-8-10.500-8-17 0-15 13-26 30-26z"/><circle cx="48" cy="46" r="8.500" fill="#3ccf91"/>'],
  1018: ['#0e8f5b', '<path fill="#fff" d="M48 16c16 0 28 12 28 27 0 19-20 32-28 38-8-6-28-19-28-38 0-15 12-27 28-27z"/><rect x="36" y="32" width="24" height="22" rx="3" fill="#0e8f5b"/><path d="M36 40h24M48 32v8" stroke="#fff" stroke-width="3.500"/>'],
  1042: ['#2563eb', `<g fill="#fff">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${20 + (i % 3) * 20}" y="${20 + Math.floor(i / 3) * 20}" width="16" height="16" rx="4" ${i === 4 ? 'fill="#ffd166"' : 'opacity=".92"'}/>`).join('')}</g>`],
  1026: ['#cfe8f6', '<g fill="none" stroke="#17385c" stroke-width="8" stroke-linecap="round"><path d="M18 36c10-10 20-10 30 0s20 10 30 0"/><path d="M18 54c10-10 20-10 30 0s20 10 30 0" opacity=".65"/><path d="M18 72c10-10 20-10 30 0s20 10 30 0" opacity=".35"/></g>'],
  1044: ['#b4500f', '<path fill="#fff" d="M30 20h36v20H30z"/><path fill="#ffd7b8" d="M20 40h56a6 6 0 0 1 6 6v20H14V46a6 6 0 0 1 6-6z"/><path fill="#fff" d="M30 56h36v24H30z"/><path stroke="#b4500f" stroke-width="4" d="M37 64h22M37 71h14"/>'],
  1045: ['#1f6b45', '<path fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="M30 26L18 38l12 12M20 38h36a17 17 0 0 1 0 34H34"/>'],
  1046: ['#f1c75b', '<path fill="#4a2f00" d="M16 36h64v24H16z"/><path stroke="#f1c75b" stroke-width="4" d="M26 36v12M36 36v8M46 36v12M56 36v8M66 36v12"/>'],
  1040: ['#ff8a4c', '<g fill="none" stroke="#3d1700" stroke-width="7"><circle cx="48" cy="48" r="28"/><path d="M48 20v56M20 48h56M28 28l40 40M68 28L28 68" stroke-width="4"/></g><circle cx="48" cy="48" r="7" fill="#3d1700"/>'],
  1041: ['#f4f1ea', '<circle cx="38" cy="40" r="20" fill="#a4492c"/><circle cx="60" cy="44" r="18" fill="#e0a526" opacity=".92"/><circle cx="46" cy="62" r="18" fill="#26324a" opacity=".92"/>'],
  1048: ['#14532d', '<path fill="#fff" d="M20 22h56a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H46L32 78V64H20a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z"/><path fill="none" stroke="#14532d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M36 43l8 8 16-16"/>'],
  1021: ['#efe8d8', '<g fill="none" stroke="#1f6b45" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 30h48M24 48h26M24 66h16"/><path d="M50 64l9 9 17-20"/></g>'],
}
