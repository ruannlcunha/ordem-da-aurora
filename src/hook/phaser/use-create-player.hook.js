import Phaser from "phaser";
import { PLAYER_SPEED } from "../../constants/game.constant";
import { SPRITE_SIZES } from "../../constants/sizes.constant";

export function useCreatePlayer() {

    function _createPlayerAnimation(obj) {
        const spriteCfg = obj.character?.sprite ?? {};
        const idleEnd = (spriteCfg.idleFrameCount ?? 6) - 1;
        const walkEnd = (spriteCfg.walkFrameCount ?? 6) - 1;
        const FRAME_RATE = 3;

        if (!obj.anims.exists("player_idle")) {
            obj.anims.create({
                key: "player_idle",
                frames: obj.anims.generateFrameNumbers("player_idle", { start: 0, end: idleEnd }),
                frameRate: FRAME_RATE,
                repeat: -1,
            });
        }

        if (!obj.anims.exists("player_walk")) {
            obj.anims.create({
                key: "player_walk",
                frames: obj.anims.generateFrameNumbers("player_walk", { start: 0, end: walkEnd }),
                frameRate: FRAME_RATE,
                repeat: -1,
            });
        }
    }

    function setPlayerMovement(obj) {
        if (obj.isMovementLocked) {
            obj.moveVec.set(0, 0);
            obj.player.body.setVelocity(0, 0);
            obj.player.anims.timeScale = 1;
            obj.player.anims.play("player_idle", true);
            return;
        }
        const moveLeft = obj.inputState.left || obj.cursors?.left.isDown || obj.wasd?.left.isDown;
        const moveRight = obj.inputState.right || obj.cursors?.right.isDown || obj.wasd?.right.isDown;
        const moveUp = obj.inputState.up || obj.cursors?.up.isDown || obj.wasd?.up.isDown;
        const moveDown = obj.inputState.down || obj.cursors?.down.isDown || obj.wasd?.down.isDown;

        let vx = 0;
        let vy = 0;

        if (moveLeft) vx -= 1;
        if (moveRight) vx += 1;
        if (moveUp) vy -= 1;
        if (moveDown) vy += 1;

        obj.moveVec.set(vx, vy);
        if (obj.moveVec.lengthSq() > 0) {
            obj.moveVec.normalize().scale(obj.isRunning ? PLAYER_SPEED.RUN : PLAYER_SPEED.WALK);
        }

        obj.player.body.setVelocity(obj.moveVec.x, obj.moveVec.y);

        if (vx < 0) {
            obj.lastFlipX = true;
        } else if (vx > 0) {
            obj.lastFlipX = false;
        }

        obj.player.setFlipX(Boolean(obj.lastFlipX));

        if (obj.moveVec.lengthSq() > 0) {
            obj.player.anims.timeScale = obj.isRunning ? 1.5 : 1;
            obj.player.anims.play("player_walk", true);
        } else {
            obj.player.anims.timeScale = 1;
            obj.player.anims.play("player_idle", true);
        }
    }

    function setPlayerAction(obj) {
        const actionDown = Boolean(obj.inputState?.action || obj.actionKeys?.action.isDown);
        const backDown = Boolean(obj.inputState?.back || obj.actionKeys?.back.isDown);
        const menuDown = Boolean(obj.inputState?.menu || obj.actionKeys?.menu.isDown);

        obj.isRunning = backDown;

        const actionJustPressed =
            Phaser.Input.Keyboard.JustDown(obj.actionKeys.action) ||
            (actionDown && !obj._prevActionDown);

        const backJustPressed =
            Phaser.Input.Keyboard.JustDown(obj.actionKeys.back) ||
            (backDown && !obj._prevBackDown);

        const menuJustPressed =
            Phaser.Input.Keyboard.JustDown(obj.actionKeys.menu) ||
            (menuDown && !obj._prevMenuDown);

        obj._prevActionDown = actionDown;
        obj._prevBackDown = backDown;
        obj._prevMenuDown = menuDown;

        if (actionJustPressed) {
            if (obj.activeInteractable && !obj.isMovementLocked) {
                obj.onInspectInteractable?.(obj.activeInteractable);
            }
        }
        if (backJustPressed) {
            obj.onBackPressed?.();
        }
        if (menuJustPressed) {
            // abrir ou fechar menu
        }
    }

    function createPlayer(obj) {
        const spriteW = SPRITE_SIZES.CHARACTER.width;
        const spriteH = SPRITE_SIZES.CHARACTER.height;

        const marginW = 40;
        const marginH = 80;
        const hitW = Math.max(1, spriteW - marginW * 2);
        const hitH = Math.max(1, spriteH - marginH);

        obj.player = obj.physics.add.sprite(
            spriteW,
            spriteH,
            "player_idle",
            0
        );

        obj.player.setCollideWorldBounds(true);
        obj.player.body.setSize(hitW, hitH);
        obj.player.body.setOffset(marginW, marginH);

        obj.lastFlipX = false;
        obj.player.setFlipX(false);

        _createPlayerAnimation(obj);
        obj.player.anims.play("player_idle", true);
        obj.player.setDepth(10);
    }

    return { setPlayerMovement, setPlayerAction, createPlayer }
}