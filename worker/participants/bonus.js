// Bonus launches (26 Dec 2026): an extra launch on a day where the member already has one.
// The entries table holds one launch per member per day, so bonus launches live here and are added to the public API and pages
// from `opens` onwards. They never count towards "N of 30 shipped" or the badges.
// key: used in place of the day number for the post URL (/u/<username>/day-<key>/) and in data/launch-icons.json,
// data/launch-tags.json and data/launch-clips.json ("username/<key>"). After editing this file, redeploy the participants Worker.
const BONUS = [
  {
    username: "malgordon", day: 30, key: "30-bonus", opens: "2026-12-27T10:00:00+08:00", type: "Digital",
    product_name: "Tiny Car Collection",
    pitch: "Photograph a Hot Wheels car in the shop and see if the collector you're buying for already has it.",
    product_url: "https://tinycarcollection.malgordon.com/",
    image: "https://30products30days.com/blog/img/day-30-bonus-tiny-car-collection.jpg",
    body: `Tiny Car Collection is for Hot Wheels collectors, and for the family and friends who buy them cars.

I have more than 220 of them, which makes me hard to shop for. Now anyone can photograph a car in the shop and find out if I already have it, before they get to the till.

- **Buying a gift?** Open the collector's link and photograph the front of the card. The answer comes back as Yes, Wanted, No or Not sure, and you don't need an account
- **Collecting?** Photograph your cars and each card is read and matched to its exact release, then added to your collection
- Keep a want list, so people know what to look for
- Browse by make, model and year, and turn some of the cars around in 3D

You choose who sees your collection: everyone, only people with the link, or just you.

This is a bonus launch for Day 30, alongside Rave Sim. Have a look through my cars, or start your own collection, at [tinycarcollection.malgordon.com](https://tinycarcollection.malgordon.com/).

A personal project, not connected with Mattel.`,
  },
];

export function bonusFor(username, now = Date.now()) {
  return BONUS.filter((b) => b.username === username && Date.parse(b.opens) <= now)
    .map((b) => ({ ...b, bonus: true, updated_at: Math.floor(Date.parse(b.opens) / 1000) }));
}
export const bonusUsers = (now = Date.now()) => [...new Set(BONUS.filter((b) => Date.parse(b.opens) <= now).map((b) => b.username))];
