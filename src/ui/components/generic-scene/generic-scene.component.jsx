import Phaser from "phaser";
import { SPRITE_SIZES } from "../../../constants/sizes.constant";
import { TILES, TILESETS } from "../../../constants";
import { useCamera, useCreatePlayer, useInteractables } from "../../../hook/phaser";
import { INVESTIGATE_TEXTURE_KEY } from "../../../constants/game.constant";

function _setCursors(obj) {
    obj.cursors = obj.input.keyboard.createCursorKeys();
    obj.wasd = obj.input.keyboard.addKeys({
        up: Phaser.Input.Keyboard.KeyCodes.W,
        down: Phaser.Input.Keyboard.KeyCodes.S,
        left: Phaser.Input.Keyboard.KeyCodes.A,
        right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    obj.actionKeys = obj.input.keyboard.addKeys({
        action: Phaser.Input.Keyboard.KeyCodes.Z,
        back: Phaser.Input.Keyboard.KeyCodes.X,
        menu: Phaser.Input.Keyboard.KeyCodes.ENTER,
    });
}

export class GenericScene extends Phaser.Scene {
    
    constructor({
        key = "GenericScene",
        inputState,
        character,
        onPreLoad = () => { },
        onCreate = () => { },
        onUpdate = () => { },
        onActiveInteractableChange = () => { },
        onInspectInteractable = () => { },
        onBackPressed = () => { },
    }) {
        super(key);
        this.inputState = inputState ?? {
            up: false,
            down: false,
            left: false,
            right: false,
            action: false,
            back: false,
            menu: false,
        };
        this.moveVec = new Phaser.Math.Vector2();
        this.isRunning = false;
        this.isMovementLocked = false;
        this.lupaOffset = character.sprite.lupaOffSet;
        this.character = character;
        this.onPreLoad = onPreLoad;
        this.onCreate = onCreate;
        this.onUpdate = onUpdate;
        this.onActiveInteractableChange = onActiveInteractableChange;
        this.onInspectInteractable = onInspectInteractable;
        this.onBackPressed = onBackPressed;
    }

    preload() {
        const playerSprite = this.character?.sprite;
        if (playerSprite) {
            this.load.spritesheet("player_idle", playerSprite.idleSpritesheet, {
                frameWidth: SPRITE_SIZES.CHARACTER.width,
                frameHeight: SPRITE_SIZES.CHARACTER.height,
            });
            this.load.spritesheet("player_walk", playerSprite.walkSpritesheet, {
                frameWidth: SPRITE_SIZES.CHARACTER.width,
                frameHeight: SPRITE_SIZES.CHARACTER.height,
            });
        }
        this.load.image(INVESTIGATE_TEXTURE_KEY, TILES.INVESTIGATE_ICON);
        
        this.onPreLoad(this);
    }

    create() {
        const { setCamera } = useCamera()
        const { createPlayer } = useCreatePlayer()
        const { initInteractables } = useInteractables()

        createPlayer(this);
        _setCursors(this);
        this.onCreate(this);
        if (this.map) {
            setCamera(this);
        }
        initInteractables(this, "interactables", this.lupaOffset);
    }

    update(time, delta) {
        const { setPlayerAction, setPlayerMovement } = useCreatePlayer()
        const { updateInvestigationSystem } = useInteractables()

        if (!this.player || !this.player.body) return;
        setPlayerMovement(this);
        setPlayerAction(this);
        updateInvestigationSystem(this, delta);

        this.onUpdate(this, time, delta);
    }
}