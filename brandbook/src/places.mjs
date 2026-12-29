const PLACES = { logo: "../brand/logo/svg/", "patterns/png": "../brand/patterns/png/", patterns: "../brand/patterns/svg/", work: "../landing/assets/", logos: "../landing/logos/", "assets/mockups": "mockups/" };
export const place = (file) => file.replace(/^(logo|patterns\/png|patterns|work|logos|assets\/mockups)\//, (_, name) => PLACES[name]);
