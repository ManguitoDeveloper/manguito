// Their logos first, then a line and ours, as brandbook slide "online-together" says: letters the same height (ours never taller), one leaf of space on each side of each line. The numbers are where the letters sit inside each file.
const WYZE = 13.3511 / 3.245, DEV = { wide: 750, tall: 440, letters: 330 }, ECOM = { wide: 374, tall: 72, left: 4, right: 332, capTop: 23, base: 52 };

export function lockup(tall) {
  const k = tall / ECOM.tall, cap = (ECOM.base - ECOM.capTop) * k, gap = cap * 0.5, rule = 2, top = ECOM.capTop * k, base = ECOM.base * k;
  const ruleTall = cap * 1.8, devTall = (cap * DEV.tall) / DEV.letters, devWide = (devTall * DEV.wide) / DEV.tall;
  const one = (ECOM.right - ECOM.left) * k + gap, wyze = one + rule + gap, two = wyze + cap * WYZE + gap, dev = two + rule + gap;
  const box = (x, y, w, h) => `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  const line = (x) => `<i style="${box(x, top + cap / 2 - ruleTall / 2, rule, ruleTall)};background:#c0caf5;opacity:.5"></i>`;
  return `<div class="lockup" style="position:absolute;width:${dev + devWide}px;height:${tall}px">
<img style="${box(-ECOM.left * k, 0, ECOM.wide * k, tall)}" src="/online/github-profile/banners/logos/ecomexperts.png" alt="EcomExperts">${line(one)}
<img style="${box(wyze, top, cap * WYZE, cap)}" src="/online/github-profile/banners/logos/wyze.svg" alt="Wyze">${line(two)}
<img style="${box(dev, base - devTall, devWide, devTall)}" src="/brand/logo/svg/dev-color-on-dark.svg" alt="Manguito Developer"></div>`;
}

// The university's shield, the school's mark and ours, on the light page. The same height for theirs; ours by its letters.
export function school(tall, size) {
  const [shield, mark] = size, gap = tall * 0.24, line = (x) => `<i style="position:absolute;left:${x}px;top:0;width:2px;height:${tall}px;background:#18181b;opacity:.22"></i>`;
  const a = tall * shield, b = tall * mark, dev = tall * 0.56, one = a + gap, two = one + 2 + gap + b + gap, end = two + 2 + gap;
  return `<div class="lockup" style="position:absolute;width:${end + (dev * DEV.wide) / DEV.tall}px;height:${tall}px">
<img style="position:absolute;left:0;top:0;height:${tall}px" src="/online/github-profile/banners/logos/ujap.png" alt="Universidad José Antonio Páez">${line(one)}
<img style="position:absolute;left:${one + 2 + gap}px;top:0;height:${tall}px" src="/online/github-profile/banners/logos/eaujap.svg" alt="Escuela de Arquitectura">${line(two)}
<img style="position:absolute;left:${end}px;top:${(tall - dev) / 2 - dev * 0.1}px;height:${dev}px" src="/brand/logo/svg/dev-color.svg" alt="Manguito Developer"></div>`;
}
