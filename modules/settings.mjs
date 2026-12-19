import { constants } from './constants.mjs'

export const settings = {
    bypassDefault: 'bypassDefault',
    shiftRollMode: 'shiftRollMode'
}

export function registerSettings () {
    const text = key => `tokenActionHud.impmal.settings.${key}`

    game.settings.register(constants.moduleId, settings.bypassDefault, {
        name: text('bypassDefault.name'),
        hint: text('bypassDefault.hint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: false
    })

    game.settings.register(constants.moduleId, settings.shiftRollMode, {
        name: text('shiftRollMode.name'),
        hint: text('shiftRollMode.hint'),
        scope: 'client',
        config: true,
        type: String,
        choices: {
            publicroll: 'WH.Dialog.RollPublic',
            gmroll: 'WH.Dialog.RollPrivate',
            blindroll: 'WH.Dialog.RollBlind',
            selfroll: 'WH.Dialog.RollSelf'
        },
        default: 'blindroll'
    })
}
