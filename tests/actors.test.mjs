import { afterEach, beforeEach, describe, expect, vi } from "vitest"
import { test } from "./fw.mjs"
import { action, actionNames, menuLabels, openMenu, renderedHud, resetMenu, selectTokens } from "./hud.mjs"

// Everything the HUD offers for characters, NPCs and familiars alike.
for (const name of ["Character", "NPC", "Familiar"]) {
    describe(name, () => {
        const actor = () => game.actors.getName(name)
        const weapon = () => actor().items.getName("Knife")
        const info = (button, n) => button.querySelector(`.tah-info${n}`)?.textContent.trim()

        const roll = async (fw, value) => {
            await fw.queueDiceOverride(100, 1, value)
            await fw.submitDialog()
            await vi.waitUntil(() => game.messages.size > 0)
            const { test } = game.messages.contents[0].system
            expect(test.actor.name).toBe(name)
            return test
        }

        beforeEach(() => selectTokens(name))

        test("shows characteristics, skills and specialisations with their totals", async () => {
            expect(actionNames("characteristic")).toHaveLength(9)
            expect(info(action("characteristic", "Weapon Skill"), 1)).toBe("40")
            expect(info(action("specialisation", "Awareness"), 1)).toBe("45")
            expect(info(action("specialisation", "Melee – One-handed"), 1)).toBe("50")
        })

        test("shows weapons, equipment, actions, conditions and rest", async () => {
            expect(actionNames("weapon")).toEqual(["Knife", "Lasgun"])
            expect(actionNames("equipment")).toEqual(["Entrenching Tool"])
            expect(actionNames("combatAction")).toContain("Aim")
            expect(actionNames("condition")).toContain("Prone")
            expect(actionNames("restRecover")).toHaveLength(2)
            expect(actionNames("power")).toEqual([])
        })

        for (const [type, groupId, label, target] of [
            ["characteristic", "characteristic", "Weapon Skill", 40],
            ["skill", "specialisation", "Awareness", 45],
            ["specialisation", "specialisation", "Melee – One-handed", 50],
        ]) {
            test(`clicking a ${type} rolls it`, async ({ fw }) => {
                await fw.user.click(action(groupId, label))
                expect((await roll(fw, 25)).result).toMatchObject({ roll: 25, target, outcome: "success" })
            })
        }

        test("clicking a weapon attacks with it", async ({ fw }) => {
            await fw.user.click(action("weapon", "Knife"))
            const attack = await roll(fw, 25)
            expect(attack.item.name).toBe("Knife")
            expect(attack.result).toMatchObject({ roll: 25, outcome: "success" })
        })

        test("clicking a condition goes through minor, major and off", async ({ fw }) => {
            const condition = () => action("condition", "Stunned")
            const click = () => renderedHud(() => fw.user.click(condition()))

            await click()
            await vi.waitUntil(() => actor().hasCondition("stunned")?.isMinor)
            await vi.waitUntil(() => info(condition(), 1) === "Min")
            await click()
            await vi.waitUntil(() => actor().hasCondition("stunned")?.isMajor)
            await vi.waitUntil(() => info(condition(), 1) === "Maj")
            await click()
            await vi.waitUntil(() => !actor().hasCondition("stunned"))
        })

        test("resting heals the toughness bonus, or twice that for a day", async ({ fw }) => {
            const wounds = () => actor().system.combat.wounds.value
            await renderedHud(() => actor().update({ "system.combat.wounds.value": 7 }))

            await renderedHud(() => fw.user.click(action("restRecover", "6 Hour Rest")), () => wounds() === 5)
            await renderedHud(() => fw.user.click(action("restRecover", "Entire Day Rest")), () => wounds() === 1)
            await vi.waitUntil(() => game.messages.size === 2)
        })

        test("a combat action can be chosen and cleared", async ({ fw }) => {
            const chosen = () => actor().system.combat.action
            await fw.user.click(action("combatAction", "Dodge"))
            await vi.waitUntil(() => chosen() === "dodge")
            await selectTokens(name)
            await fw.user.click(action("combatAction", "Dodge"))
            await vi.waitUntil(() => !chosen())
        })

        describe("right-click menu", () => {
            beforeEach(async () => {
                await resetMenu()
                await selectTokens(name)
            })
            afterEach(() => ui.context?.close({ animate: false }))

            const choose = async (fw, label) => {
                await openMenu(fw, action("weapon", "Knife"))
                await fw.user.click([...document.querySelectorAll("#context-menu li")].find(li => li.textContent.trim() === label))
                await fw.settle()
                await selectTokens(name)
            }

            if (name === "Character") {
                test("moves a weapon between the hands", async ({ fw }) => {
                    const hands = () => [actor().system.hands.left.id, actor().system.hands.right.id].map(id => id === weapon().id)

                    await choose(fw, "Equip (Right Hand)")
                    expect(hands()).toEqual([false, true])
                    await choose(fw, "Equip (Left Hand)")
                    expect(hands()).toEqual([true, false])
                    await choose(fw, "Unequip")
                    expect(hands()).toEqual([false, false])
                })
            } else {
                test("equips and unequips a weapon, without choosing a hand", async ({ fw }) => {
                    await openMenu(fw, action("weapon", "Knife"))
                    expect(menuLabels()).toEqual(expect.arrayContaining(["Equip", "Open Sheet"]))
                    expect(menuLabels()).not.toContain("Equip (Right Hand)")
                    ui.context?.close({ animate: false })

                    await choose(fw, "Equip")
                    expect(weapon().system.isEquipped).toBe(true)
                    await choose(fw, "Unequip")
                    expect(weapon().system.isEquipped).toBe(false)
                })
            }

            test("opens the sheet of an item", async ({ fw }) => {
                await choose(fw, "Open Sheet")
                await vi.waitUntil(() => weapon().sheet.rendered)
                await weapon().sheet.close()
            })
        })
    })
}

describe("Psyker", () => {
    beforeEach(() => selectTokens("Psyker"))

    test("shows powers and the warp charge", async () => {
        expect(actionNames("power")).toEqual(["Sear"])
        // Willpower bonus 4, nothing charged
        expect(actionNames("warpCharge")).toEqual(["○○○○"])
    })

    test("clicking a power tests it", async ({ fw }) => {
        await fw.user.click(action("power", "Sear"))
        await fw.queueDiceOverride(100, 1, 25)
        await fw.submitDialog()
        await vi.waitUntil(() => game.messages.size > 0)
        expect(game.messages.contents[0].system.test.item.name).toBe("Sear")
    })
})

describe("several tokens", () => {
    test("a skill is rolled for a character, an NPC and a familiar together", async ({ fw }) => {
        const names = ["Character", "NPC", "Familiar"]
        const setups = names.map(name => vi.spyOn(game.actors.getName(name), "setupSkillTest").mockResolvedValue())
        try {
            await selectTokens(...names)
            await fw.user.click(action("specialisation", "Awareness"))
            for (const setup of setups) expect(setup).toHaveBeenCalledExactlyOnceWith({ key: "awareness" })
        } finally {
            vi.restoreAllMocks()
        }
    })
})
