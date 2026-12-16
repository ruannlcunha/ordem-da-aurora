import Phaser from "phaser";
import { INVESTIGATE_TEXTURE_KEY } from "../../constants/game.constant";
import { useTiled } from "./use-tiled.hook";

const COLOR_IDLE = 0x40548f;   // #40548F
const COLOR_ACTIVE = 0x809dff; // #809DFF
const DEFAULT_LUPA_OFFSET = { x: 48, y: 28 };

const OUTLINE_THICKNESS = 1;
const OUTLINE_OFFSETS = [
    [-OUTLINE_THICKNESS, 0],
    [OUTLINE_THICKNESS, 0],
    [0, -OUTLINE_THICKNESS],
    [0, OUTLINE_THICKNESS],
    [-OUTLINE_THICKNESS, -OUTLINE_THICKNESS],
    [OUTLINE_THICKNESS, -OUTLINE_THICKNESS],
    [-OUTLINE_THICKNESS, OUTLINE_THICKNESS],
    [OUTLINE_THICKNESS, OUTLINE_THICKNESS],
];

export function useInteractables() {
    const { getTiledProp } = useTiled()

    function _getOrCreateOutlineTexture(obj, imageKey) {
        const outlineKey = `${imageKey}__outline_${OUTLINE_THICKNESS}`;

        if (obj.textures.exists(outlineKey)) {
            return outlineKey;
        }

        const phaserTexture = obj.textures.get(imageKey);
        const sourceImg = phaserTexture?.getSourceImage();
        if (!sourceImg) return null;

        const baseW = sourceImg.width;
        const baseH = sourceImg.height;
        const pad = OUTLINE_THICKNESS + 1;

        const canvas = document.createElement("canvas");
        canvas.width = baseW + pad * 2;
        canvas.height = baseH + pad * 2;

        const ctx = canvas.getContext("2d");
        if (!ctx) return null;

        ctx.imageSmoothingEnabled = false;

        // Desenha o sprite deslocado nas 8 direções ao redor do centro
        for (const [ox, oy] of OUTLINE_OFFSETS) {
            ctx.drawImage(sourceImg, pad + ox, pad + oy, baseW, baseH);
        }

        // Transforma toda a silhueta em branco puro para aceitar setTint sem vazar cores originais
        ctx.globalCompositeOperation = "source-in";
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "source-over";

        obj.textures.addCanvas(outlineKey, canvas);
        return outlineKey;
    }

    function initInteractables(obj, layerName = "interactables", lupaOffset = DEFAULT_LUPA_OFFSET) {
        obj.lupaOffset = {
            x: lupaOffset?.x ?? DEFAULT_LUPA_OFFSET.x,
            y: lupaOffset?.y ?? DEFAULT_LUPA_OFFSET.y,
        };

        const rawObjects = obj.map?.getObjectLayer(layerName)?.objects ?? [];

        obj.interactables = rawObjects.map((item, index) => {
            const props = item.properties ?? [];
            const imageKey = getTiledProp(props, "imageKey");
            const hasCollision = Boolean(getTiledProp(props, "collision"));
            const propOffsetX = Number(getTiledProp(props, "offsetX") ?? 0);
            const propOffsetY = Number(getTiledProp(props, "offsetY") ?? 0);

            let spriteObj = null;
            let outlineObj = null;
            let w = item.width || 48;
            let h = item.height || 48;

            const baseCx = (item.x || 0) + (item.width ? item.width / 2 : 0) + propOffsetX;
            const baseCy = (item.y || 0) + (item.height ? item.height / 2 : 0) + propOffsetY;

            if (imageKey && obj.textures.exists(imageKey)) {
                // 1. Textura única de contorno atrás do sprite (depth 6)
                const outlineKey = _getOrCreateOutlineTexture(obj, imageKey);
                if (outlineKey) {
                    outlineObj = obj.add.image(baseCx, baseCy, outlineKey);
                    outlineObj.setTint(COLOR_IDLE);
                    outlineObj.setAlpha(0);
                    outlineObj.setDepth(6);
                }

                // 2. Sprite original acima do contorno (depth 7)
                spriteObj = hasCollision
                    ? obj.physics.add.staticImage(baseCx, baseCy, imageKey)
                    : obj.add.image(baseCx, baseCy, imageKey);

                spriteObj.setDepth(7);
                w = spriteObj.width;
                h = spriteObj.height;

                if (hasCollision && obj.player) {
                    spriteObj.refreshBody();
                    obj.physics.add.collider(obj.player, spriteObj);
                }
            }

            return {
                id: item.id ?? index,
                name: item.name || `Objeto ${index + 1}`,
                x: baseCx,
                y: baseCy,
                width: w,
                height: h,
                sprite: spriteObj,
                outline: outlineObj,
                properties: props,
            };
        });

        if (obj.textures.exists(INVESTIGATE_TEXTURE_KEY)) {
            obj.lupaSprite = obj.add.image(0, 0, INVESTIGATE_TEXTURE_KEY);
            obj.lupaSprite.setDepth(15);
            obj.lupaSprite.setAlpha(1);
            obj.lupaSprite.setVisible(false);
        }

        obj.activeInteractable = null;
        obj._lupaPhase = 0;
    }

    function updateInvestigationSystem(obj, delta = 16.67) {
        if (!obj.player || !obj.interactables?.length) {
            if (obj.lupaSprite) obj.lupaSprite.setVisible(false);
            obj.onActiveInteractableChange?.(null);
            return;
        }

        const safeDelta = Number.isFinite(delta) ? delta : 16.67;
        const maxRange = 128;
        const minRange = 48;

        let closest = null;
        let closestDist = Infinity;

        for (const item of obj.interactables) {
            const dist = Phaser.Math.Distance.Between(
                obj.player.x,
                obj.player.y,
                item.x,
                item.y
            );
            if (dist < closestDist) {
                closestDist = dist;
                closest = item;
            }
        }

        const isNearEnough = closest !== null && closestDist <= minRange;
        const selectedItem = isNearEnough ? closest : null;

        for (const item of obj.interactables) {
            if (!item.outline) continue;

            const dist = Phaser.Math.Distance.Between(
                obj.player.x,
                obj.player.y,
                item.x,
                item.y
            );
            const isSelected = selectedItem && item.id === selectedItem.id;

            item.outline.setTint(isSelected ? COLOR_ACTIVE : COLOR_IDLE);

            let outlineAlpha = 0;
            if (isSelected) {
                outlineAlpha = 1;
            } else if (dist < maxRange) {
                const rawAlpha = 1 - (dist - minRange) / (maxRange - minRange);
                outlineAlpha = Phaser.Math.Clamp(rawAlpha, 0, 1);
            }

            item.outline.setAlpha(outlineAlpha);
        }

        const prevId = obj.activeInteractable?.id ?? null;
        const nextId = selectedItem?.id ?? null;
        obj.activeInteractable = selectedItem;
        if (prevId !== nextId) {
            obj.onActiveInteractableChange?.(selectedItem);
        }

        if (obj.lupaSprite) {
            if (!selectedItem) {
                obj.lupaSprite.setVisible(false);
                return;
            }

            obj._lupaPhase += (safeDelta / 1000) * 2; // Velocidade da animação da lupa
            const floatY = Math.sin(obj._lupaPhase) * 1; // Distância da animação da lupa

            const spriteW = obj.player.width;
            const spriteH = obj.player.height;
            const topLeftX = obj.player.x - spriteW / 2;
            const topLeftY = obj.player.y - spriteH / 2;

            obj.lupaSprite.setVisible(true);
            obj.lupaSprite.setAlpha(1);
            obj.lupaSprite.setPosition(
                topLeftX + obj.lupaOffset.x,
                topLeftY + obj.lupaOffset.y + floatY
            );
        }
    }

    return { initInteractables, updateInvestigationSystem }

}