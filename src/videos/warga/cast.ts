// "Warga Bantal" cast: five recurring neighbours of one kos-kosan + gang.
import { Spec, flowers, stripes, tartan } from "./rig";

export const APRI: Spec = {
  name: "Apri",
  skin: "#d9a273",
  hair: "jambul",
  hairColor: "#2a211f",
  top: { color: "#f08a3c", sleeve: "long", front: "hoodie", accent: "#fbe3c8" },
  bottom: { kind: "pants", color: "#3d4f7a" },
  sandal: "#2f9bd6",
  prop: "esteh",
  face: { skin: "#d9a273", brow: "#2a211f", extras: { bags: true } },
};

export const BU_ENDANG: Spec = {
  name: "Bu Endang",
  skin: "#c98f63",
  hair: "rol",
  hairColor: "#4a3a36",
  top: { color: "#7a4fa3", tex: flowers("#7a4fa3", "#f5c2da", "#ffd85c"), sleeve: "short" },
  bottom: { kind: "daster", color: "#ffffff", tex: flowers("#7a4fa3", "#f5c2da", "#ffd85c") },
  sandal: "#e5487a",
  prop: "centong",
  face: { skin: "#c98f63", brow: "#3b2b26", extras: { lashes: true, lipstick: "#b8334a" } },
};

export const PAK_HENDAR: Spec = {
  name: "Pak Hendar",
  skin: "#b97f55",
  hair: "peci",
  hairColor: "#9a948f",
  top: { color: "#f3ecdc", sleeve: "long", front: "koko", accent: "#c7b89a" },
  bottom: { kind: "sarung", color: "#ffffff", tex: tartan("#2e6b55", "#173c31", "#e2c46b") },
  sandal: "#7a5230",
  prop: "kopi",
  face: { skin: "#b97f55", brow: "#3a302c", extras: { kumis: true } },
};

export const ISTI: Spec = {
  name: "Isti",
  skin: "#e2ad82",
  hair: "hijab",
  hairColor: "#2a211f",
  hijab: "#8fc4a5",
  top: { color: "#f3d36b", sleeve: "long", front: "none" },
  bottom: { kind: "pants", color: "#efe6d6" },
  sandal: "#f39a6b",
  glasses: "#3a2f3a",
  prop: "hp",
  face: { skin: "#e2ad82", brow: "#2a211f", extras: { lashes: true } },
};

export const ADIT: Spec = {
  name: "Adit",
  scale: 0.7,
  headScale: 1.08,
  skin: "#c48a5c",
  hair: "cepak",
  hairColor: "#1f1a19",
  top: { color: "#e94b4b", tex: stripes("#e94b4b", "#ffffff", 3), sleeve: "short" },
  bottom: { kind: "shorts", color: "#2f6fb3" },
  sandal: "#4cc26a",
  prop: "layangan",
  face: { skin: "#c48a5c", brow: "#1f1a19", extras: { plester: true, freckles: true } },
};

// Kos Bu Endang ep.1: the new tenant. Same pillow-head house style, a touch taller and with a slightly
// smaller head so she reads "glowing" next to round Apri.
export const DINA: Spec = {
  name: "Dina",
  scale: 1.04,
  headScale: 0.94,
  skin: "#e6b48c",
  hair: "cepol",
  hairColor: "#3b2420",
  hijab: "#f2a7b8", // scrunchie colour
  top: { color: "#fbf3e4", sleeve: "long", front: "celemek", accent: "#8a5a3c" },
  bottom: { kind: "pants", color: "#3a3f55" },
  sandal: "#f2a7b8",
  prop: null,
  face: { skin: "#e6b48c", brow: "#3b2420", extras: { lashes: true, lipstick: "#d2646e", sparkle: true } },
};

// Kos Bu Endang ep.1 cliffhanger: Apri's "rival". Tall, neat, middle-part hair, always glowing,
// carries coffee for the whole kos. Innocent and oblivious (bagian 2+).
export const REZA: Spec = {
  name: "Reza",
  scale: 1.1,
  headScale: 0.92,
  skin: "#dcaa80",
  hair: "belah",
  hairColor: "#33231d",
  top: { color: "#cfe3f5", sleeve: "long", front: "kerah", accent: "#ffffff" },
  bottom: { kind: "pants", color: "#d8c7a6" },
  sandal: "#ffffff",
  prop: "kopi4",
  face: { skin: "#dcaa80", brow: "#33231d", extras: { sparkle: true } },
};

// Kos Bu Endang Ep 9: the rival stall owner, "juara tiga tahun". One-off character: loud shirt, slick hair, moustache,
// a size bigger than everyone else, always with his phone in hand.
export const BANG_DODI: Spec = {
  name: "Bang Dodi",
  scale: 1.08,
  headScale: 0.98,
  skin: "#b9794f",
  hair: "jambul",
  hairColor: "#1d1715",
  top: { color: "#e8452e", tex: flowers("#e8452e", "#ffd85c", "#fffdf6"), sleeve: "short", front: "kerah", accent: "#ffd85c" },
  bottom: { kind: "shorts", color: "#3a3f55" },
  sandal: "#ffd85c",
  prop: "hp",
  face: { skin: "#b9794f", brow: "#1d1715", extras: { kumis: true } },
};

// Kos Bu Endang Ep 9: the neighbours who queue at the stalls. No names, no lines.
const warga = (name: string, skin: string, hair: Spec["hair"], hairColor: string, top: Spec["top"], bottom: Spec["bottom"], sandal: string, extra: Partial<Spec> = {}): Spec =>
  ({ name, skin, hair, hairColor, top, bottom, sandal, prop: null, face: { skin, brow: hairColor, extras: {} }, ...extra });
export const WARGA_GANG: Spec[] = [
  warga("Warga 1", "#e2ad82", "hijab", "#2a211f", { color: "#c7a3e0", sleeve: "long", front: "none" }, { kind: "pants", color: "#4a4660" }, "#c7a3e0", { hijab: "#f2a7b8", face: { skin: "#e2ad82", brow: "#2a211f", extras: { lashes: true } } }),
  warga("Warga 2", "#c48a5c", "cepak", "#1f1a19", { color: "#3f9750", tex: stripes("#3f9750", "#eaf6e2", 4), sleeve: "short" }, { kind: "shorts", color: "#5a4a3c" }, "#3f9750"),
  warga("Warga 3", "#dcaa80", "cepol", "#3b2420", { color: "#ff9d5c", sleeve: "short" }, { kind: "pants", color: "#efe6d6" }, "#ff9d5c", { hijab: "#5fa8e8", face: { skin: "#dcaa80", brow: "#3b2420", extras: { lashes: true } } }),
  warga("Warga 4", "#b97f55", "belah", "#2a211f", { color: "#eef1f5", sleeve: "short", front: "kerah", accent: "#9fb4c9" }, { kind: "pants", color: "#39455c" }, "#7a5230", { glasses: "#2b2b33" }),
  warga("Warga 5", "#d9a273", "jambul", "#33231d", { color: "#4fb8c9", sleeve: "long", front: "hoodie", accent: "#dff3f6" }, { kind: "shorts", color: "#2d3142" }, "#4fb8c9"),
];

// "Struk dari Besok" (tes gaya 20 Des 2026): kasir toko 24 jam. Datar, kantong mata, rompi toko merah,
// selalu memegang kerupuk. Tidak pernah kelihatan terkejut.
export const KASIR: Spec = {
  name: "Kasir",
  scale: 1.03,
  headScale: 0.96,
  skin: "#c9966a",
  hair: "cepak",
  hairColor: "#17120f",
  top: { color: "#c9302c", sleeve: "short", front: "kerah", accent: "#fff3d6" },
  bottom: { kind: "pants", color: "#2b2f3a" },
  sandal: "#2b2f3a",
  prop: "kerupuk",
  face: { skin: "#c9966a", brow: "#17120f", extras: { bags: true } },
};

export const CAST: Spec[] = [APRI, ISTI, PAK_HENDAR, BU_ENDANG, ADIT];
export const KOS_CAST: Spec[] = [...CAST, DINA, REZA];
