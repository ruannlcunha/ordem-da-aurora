import { OTHERS } from "./img/others.constant";



export const CHARACTER = {
    id: 1,
    name: "Jogador",
    pv: 30,
    pd: 15,
    attributes: {
        body: 1,
        mind: 3,
        emotion: 2
    },
    equipments: {
        weapon: null,
        tool: null
    },
    sprite: {
        idleSpritesheet: OTHERS.PLAYER_IDLE.src,
        walkSpritesheet: OTHERS.PLAYER_WALK.src,
        idleFrameCount: 6,
        walkFrameCount: 6,
        lupaOffSet: { x: 48, y: 28 }
    },
};

export const ALLY = {
    id: 2,
    name: "Aliado",
    pv: 30,
    pd: 15,
    attributes: {
        body: 3,
        mind: 1,
        emotion: 2
    },
    equipments: {
        weapon: null,
        tool: null
    },
    sprite: {
        idleSpritesheet: OTHERS.PLAYER_IDLE.src,
        walkSpritesheet: OTHERS.PLAYER_WALK.src,
        idleFrameCount: 6,
        walkFrameCount: 6,
        lupaOffSet: { x: 48, y: 28 }
    },
};

export const ENEMY = {
    id: 1,
    name: "Inimigo",
    pv: 40,
    attack: {
        damage: 8
    },
    sprite: {
        idleSpritesheet: OTHERS.PLAYER_IDLE.src,
        walkSpritesheet: OTHERS.PLAYER_WALK.src,
        idleFrameCount: 6,
        walkFrameCount: 6,
        lupaOffSet: { x: 48, y: 28 }
    },
};