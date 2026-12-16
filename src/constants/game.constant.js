import Phaser from "phaser";
import { SCREEN_SIZES } from "./sizes.constant";

export const PLAYER_SPEED = {
    WALK: 120,
    RUN: 200,
};

export const INVESTIGATE_TEXTURE_KEY = "investigate_icon";

export const DEFAULT_PHASER_CONFIG = {
    type: Phaser.AUTO,
    width: SCREEN_SIZES.WIDTH,
    height: SCREEN_SIZES.HEIGHT,
    parent: null,
    backgroundColor: "#070707",
    pixelArt: true,
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 0 },
            debug: false,
        },
    },
    scale: {
        mode: Phaser.Scale.NONE,
    },
};