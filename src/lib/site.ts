export const site = {
  name: "anomalee",
  displayName: "ANOMALEE",
  tagline: "Tea of Heaven",
  description: "Matcha stone-ground dan kopi pilihan untuk jeda yang lebih panjang. Seduhan kecil, rasa yang tinggal.",
  location: {
    label: "Rajagaluh Lor",
    lat: -6.784795882115596,
    lng: 108.34182735529839,
    address: "Jl. Pangeran Muhamad, Rajagaluh Lor, Kec. Rajagaluh, Kabupaten Majalengka, Jawa Barat 45472",
    hours: "Senin - Minggu, 12.00 - 21.00",
    instagram: "@Anomaleestation",
    instagramUrl: "https://instagram.com/anomaleestation",
  },
  nav: [
    { label: "Ritual", href: "#ritual" },
    { label: "Menu", href: "#menu" },
    { label: "Kunjungi", href: "#kunjungi" },
  ],
  sections: [
    { id: "hero", label: "Intro", index: "00" },
    { id: "ritual", label: "Ritual", index: "01" },
    { id: "menu", label: "Menu", index: "02" },
    { id: "kunjungi", label: "Kunjungi", index: "03" },
  ],
} as const;

export const mapEmbedUrl = `https://www.google.com/maps?q=${site.location.lat},${site.location.lng}&z=16&output=embed`;

export const mapDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${site.location.lat},${site.location.lng}`;
