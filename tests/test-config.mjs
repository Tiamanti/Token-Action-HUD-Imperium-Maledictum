import { defineWorld } from "foundryvtt-test-framework/world"
import { character, familiar, npc } from "foundryvtt-test-framework/impmal"

// The HUD should treat these alike, so they share everything the common tests need.
const same = {
    characteristics: { ws: 40, per: 35 },
    skills: { Awareness: 45, Melee: 45, "Melee (One-handed)": 50 },
    items: ["Knife", "Lasgun", "Entrenching Tool"],
}

/** The world all tests run in. Installed and built automatically; see README.md. */
export default defineWorld(import.meta.url, {
    foundry: "14.371",
    world: "tah-impmal-test",
    system: "impmal@4.1.0",
    modules: [
        "warhammer-lib@3.5.2",
        "impmal-core@3.3.1",
        "socketlib@v1.1.4",
        "token-action-hud-core@2.1.2",
        { id: "token-action-hud-imperium-maledictum", path: "..", build: "npm run release" },
    ],
    users: ["Player"],
    actors: [
        character("Character", { owner: "Player", ...same }),
        npc("NPC", same),
        familiar("Familiar", same),
        character("Psyker", { characteristics: { wil: 40 }, skills: { "Psychic Mastery": 50 }, items: ["Psyker", "Sear"] }),
    ],
})
