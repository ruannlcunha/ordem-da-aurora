import Phaser from "phaser";
import { SPRITE_SIZES } from "../../../constants/sizes.constant";

const DIAMOND_OFFSETS = [
    { nx: 0, ny: -1 },   // 0: topo
    { nx: -1, ny: 0 },   // 1: esquerda
    { nx: 1, ny: 0 },    // 2: direita
    { nx: 0, ny: 1 },    // 3: base
];

const RITUAL_GLYPHS = ["◈", "✦", "☽", "✹", "⬟", "❖"];

const AIM_SLOTS = [
    { kind: "crit", label: "VERDE", color: 0x2ecc71, dx: -26, dy: -22 },
    { kind: "normal", label: "AMARELO", color: 0xf1c40f, dx: 26, dy: -22 },
    { kind: "normal", label: "AMARELO", color: 0xf1c40f, dx: -26, dy: 22 },
    { kind: "miss", label: "ERRO", color: 0xe74c3c, dx: 26, dy: 22 },
];

const MINIGAME_DURATION_SEC = 10;

const RANGED_DIAMOND_SLOTS = [
    { kind: "crit", label: "VERDE", color: 0x2ecc71, nx: 0, ny: -1 },     // 0: topo
    { kind: "normal", label: "AMARELO", color: 0xf1c40f, nx: -1, ny: 0 }, // 1: esquerda
    { kind: "normal", label: "AMARELO", color: 0xf1c40f, nx: 1, ny: 0 },  // 2: direita
    { kind: "miss", label: "ERRO", color: 0xe74c3c, nx: 0, ny: 1 },       // 3: base
];


export class BattleScene extends Phaser.Scene {
    constructor({
        key = "BattleScene",
        inputState,
        characters = [],
        enemys = [],
        onMinigameComplete = () => { },
    } = {}) {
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
        this.characters = characters;
        this.enemys = enemys;
        this.onMinigameComplete = onMinigameComplete;

        this.agentSprites = [];
        this.enemySprites = [];
        this.minigame = null;
        this._prevActionDown = false;
        this._prevLeftDown = false;
        this._prevRightDown = false;
    }

    preload() {
        const all = [...this.characters, ...this.enemys];
        all.forEach((entity, idx) => {
            const idleSrc = entity?.sprite?.idleSpritesheet;
            if (!idleSrc) return;
            const textureKey = `battle_idle_${entity.id ?? idx}_${entity.name}`;
            if (!this.textures.exists(textureKey)) {
                this.load.spritesheet(textureKey, idleSrc, {
                    frameWidth: SPRITE_SIZES.CHARACTER.width,
                    frameHeight: SPRITE_SIZES.CHARACTER.height,
                });
            }
        });
    }

    create() {
        const { width, height } = this.scale;
        this.add.rectangle(width / 2, height / 2, width, height, 0x11131a);

        this.actionKeys = this.input.keyboard.addKeys({
            action: Phaser.Input.Keyboard.KeyCodes.Z,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            cursorLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
            cursorRight: Phaser.Input.Keyboard.KeyCodes.RIGHT,
        });

        this.renderCombatants(this.characters, this.enemys);
    }

    _prepareMinigameInputArming(graceSec = 0.18) {
        const actionCurrentlyDown = Boolean(
            this.inputState?.action || this.actionKeys?.action?.isDown
        );
        this._prevActionDown = actionCurrentlyDown;
        this._minigameNeedsRelease = actionCurrentlyDown;
        this._minigameGraceSec = graceSec;
    }

    _consumeMinigameActionJustPressed(dt) {
        if (this._minigameGraceSec > 0) {
            this._minigameGraceSec = Math.max(0, this._minigameGraceSec - dt);
            this._prevActionDown = Boolean(
                this.inputState?.action || this.actionKeys?.action?.isDown
            );
            return false;
        }

        const actionDown = Boolean(
            this.inputState?.action || this.actionKeys?.action?.isDown
        );

        // Só arma o gatilho depois que o jogador soltar o botão/tecla usado para confirmar o ataque
        if (this._minigameNeedsRelease) {
            if (!actionDown) {
                this._minigameNeedsRelease = false;
            }
            this._prevActionDown = actionDown;
            return false;
        }

        const justPressed =
            (this.actionKeys?.action && Phaser.Input.Keyboard.JustDown(this.actionKeys.action)) ||
            (actionDown && !this._prevActionDown);

        this._prevActionDown = actionDown;
        return justPressed;
    }

    _computeDiamondLayout(width, height) {
        const baseW = SPRITE_SIZES.CHARACTER.width;
        const baseH = SPRITE_SIZES.CHARACTER.height;

        const maxScaleByHeight = (height * 0.84) / (baseH * 1.9);
        const maxScaleByGroupWidth = (width * 0.42) / (baseW * 1.6);
        const combatScale = Phaser.Math.Clamp(
            Math.min(maxScaleByHeight, maxScaleByGroupWidth),
            1.1,
            2.05
        );

        const spriteW = baseW * combatScale;
        const spriteH = baseH * combatScale;

        const rx = Math.max(spriteW * 0.54, width * 0.075);
        const ry = Math.max(spriteH * 0.54, height * 0.18);

        const centerY = height * 0.5;

        // Aproximados do centro do palco, mantendo os 4 em losango à esquerda e 4 à direita
        const enemyCenterX = Phaser.Math.Clamp(width * 0.27, spriteW * 0.5 + rx, width * 0.36);
        const agentCenterX = Phaser.Math.Clamp(width * 0.62, width * 0.52, width - spriteW * 0.5 - rx);

        return {
            combatScale,
            enemyCenterX,
            agentCenterX,
            centerY,
            rx,
            ry,
        };
    }

    _getDiamondPosition(centerX, centerY, rx, ry, index) {
        const slot = DIAMOND_OFFSETS[index % DIAMOND_OFFSETS.length];
        return {
            x: centerX + slot.nx * rx,
            y: centerY + slot.ny * ry,
        };
    }

    renderCombatants(characters = [], enemys = []) {
        this.agentSprites.forEach((item) => item.sprite.destroy());
        this.enemySprites.forEach((item) => item.sprite.destroy());
        this.agentSprites = [];
        this.enemySprites = [];

        const { width, height } = this.scale;
        const layout = this._computeDiamondLayout(width, height);

        enemys.slice(0, 4).forEach((enemy, idx) => {
            const pos = this._getDiamondPosition(
                layout.enemyCenterX,
                layout.centerY,
                layout.rx,
                layout.ry,
                idx
            );
            const sprite = this._createCombatantSprite(
                enemy,
                pos.x,
                pos.y,
                idx,
                false,
                layout.combatScale
            );
            this.enemySprites.push({ id: enemy.id, sprite });
        });

        characters.slice(0, 4).forEach((char, idx) => {
            const pos = this._getDiamondPosition(
                layout.agentCenterX,
                layout.centerY,
                layout.rx,
                layout.ry,
                idx
            );
            const sprite = this._createCombatantSprite(
                char,
                pos.x,
                pos.y,
                idx,
                true,
                layout.combatScale
            );
            this.agentSprites.push({ id: char.id, sprite });
        });
    }

    _createCombatantSprite(entity, x, y, idx, flipX, combatScale = 1.5) {
        const textureKey = `battle_idle_${entity.id ?? idx}_${entity.name}`;
        const animKey = `anim_${textureKey}`;

        if (this.textures.exists(textureKey)) {
            if (!this.anims.exists(animKey)) {
                const endFrame = (entity.sprite?.idleFrameCount ?? 6) - 1;
                this.anims.create({
                    key: animKey,
                    frames: this.anims.generateFrameNumbers(textureKey, { start: 0, end: endFrame }),
                    frameRate: 4,
                    repeat: -1,
                });
            }
            const spr = this.add.sprite(x, y, textureKey).setFlipX(flipX).setScale(combatScale);
            spr.play(animKey);
            return spr;
        }

        const baseW = SPRITE_SIZES.CHARACTER.width * 0.55;
        const baseH = SPRITE_SIZES.CHARACTER.height * 0.55;
        return this.add
            .rectangle(x, y, baseW, baseH, flipX ? 0x4a77e5 : 0xc0392b)
            .setScale(combatScale);
    }

    _getEnemyTargetPosition(targetId) {
        const found = this.enemySprites.find((item) => item.id === targetId) || this.enemySprites[0];
        if (found?.sprite) {
            return { x: found.sprite.x, y: found.sprite.y };
        }
        return { x: this.scale.width * 0.28, y: this.scale.height * 0.5 };
    }

    _getMinigameAnchorNearTarget(targetId, boxWidth = 260, boxHeight = 64) {
        const { width, height } = this.scale;
        const targetPos = this._getEnemyTargetPosition(targetId);

        // Posiciona o minigame logo abaixo do alvo (ou acima se estiver muito embaixo)
        const belowY = targetPos.y + 92;
        const aboveY = targetPos.y - 92;
        const rawY = belowY + boxHeight / 2 <= height - 16 ? belowY : Math.max(64, aboveY);

        const minX = boxWidth / 2 + 16;
        const maxX = Math.max(minX, width * 0.72 - boxWidth / 2);
        const clampedX = Phaser.Math.Clamp(targetPos.x + 36, minX, maxX);

        return { x: clampedX, y: rawY };
    }

    _createTopTimerHud(durationSec = MINIGAME_DURATION_SEC) {
        const { width } = this.scale;
        const barWidth = Math.min(340, width * 0.52);
        const barHeight = 14;
        const topX = width * 0.44;
        const topY = 24;

        const container = this.add.container(topX, topY).setDepth(30);
        const track = this.add
            .rectangle(0, 0, barWidth, barHeight, 0x1a1f2e, 0.95)
            .setStrokeStyle(1, 0xffffff);

        // Barra que vai descendo/encolhendo da esquerda para a direita ao longo do tempo
        const fill = this.add
            .rectangle(-barWidth / 2, 0, barWidth, barHeight - 4, 0xf39c12)
            .setOrigin(0, 0.5);

        const timeLabel = this.add
            .text(barWidth / 2 + 10, 0, `${durationSec.toFixed(1)}s`, {
                fontSize: "12px",
                color: "#ffffff",
            })
            .setOrigin(0, 0.5);

        container.add([track, fill, timeLabel]);

        return {
            container,
            fill,
            timeLabel,
            barWidth,
            duration: durationSec,
            remaining: durationSec,
        };
    }

    _updateTopTimerHud(timer, dt) {
        if (!timer) return;
        timer.remaining = Math.max(0, timer.remaining - dt);
        const ratio = timer.remaining / timer.duration;

        // Barrinha descendo (encolhendo em largura e altura para transmitir queda de tempo)
        timer.fill.width = Math.max(0, timer.barWidth * ratio);
        timer.fill.height = Math.max(2, 10 * (0.4 + 0.6 * ratio));
        timer.timeLabel.setText(`${timer.remaining.toFixed(1)}s`);

        if (ratio > 0.5) {
            timer.fill.setFillStyle(0x2ecc71);
        } else if (ratio > 0.25) {
            timer.fill.setFillStyle(0xf1c40f);
        } else {
            timer.fill.setFillStyle(0xe74c3c);
        }

        return timer.remaining <= 0;
    }

    _destroyMinigameVisuals(mg) {
        if (!mg) return;
        mg.timer?.container?.destroy();
        mg.container?.destroy();
        mg.slotMarkers?.forEach((s) => s.marker.destroy());
        mg.crosshair?.destroy();
        mg.hudContainer?.destroy();
    }

    startActionMinigame(weapon = {}, targetId = null) {
        if (this.minigame) return;

        const kind = weapon.kind || "melee";
        if (kind === "ranged") {
            this._startRangedMinigame(weapon.shots || 1, targetId);
        } else if (kind === "ritual") {
            this._startRitualMinigame(weapon.symbols || 3, targetId);
        } else {
            this._startMeleeMinigame(weapon.hits || 1, targetId);
        }
    }

    // 1. Corpo a Corpo: barra horizontal estilo Undertale próxima ao alvo
    _startMeleeMinigame(hits = 1, targetId = null) {
        this._prepareMinigameInputArming(0.18);
        const { width } = this.scale;
        const barWidth = Math.min(260, width * 0.36);
        const barHeight = 22;
        const anchor = this._getMinigameAnchorNearTarget(targetId, barWidth + 24, 56);
        const timer = this._createTopTimerHud(MINIGAME_DURATION_SEC);

        const container = this.add.container(anchor.x, anchor.y).setDepth(20);
        const bg = this.add.rectangle(0, 0, barWidth, barHeight, 0x1b2030).setStrokeStyle(2, 0xffffff);
        const centerZone = this.add.rectangle(0, 0, barWidth * 0.2, barHeight - 4, 0x2ecc71, 0.5);
        const cursor = this.add.rectangle(-barWidth / 2 + 8, 0, 8, barHeight + 8, 0xf1c40f);
        const label = this.add
            .text(0, -20, `Golpe 1/${hits}`, { fontSize: "12px", color: "#ffffff" })
            .setOrigin(0.5);

        container.add([bg, centerZone, cursor, label]);

        this.minigame = {
            kind: "melee",
            hits,
            currentHit: 1,
            scores: [],
            barWidth,
            cursor,
            label,
            container,
            timer,
            direction: 1,
            speed: 280,
        };
    }

    // 2. À Distância: mira alternando entre 4 posições no inimigo (1 verde, 2 amarelas, 1 erro)
    _startRangedMinigame(shots = 1, targetId = null) {
        const targetEntry =
            this.enemySprites.find((item) => item.id === targetId) || this.enemySprites[0];
        const targetPos = targetEntry?.sprite
            ? { x: targetEntry.sprite.x, y: targetEntry.sprite.y }
            : { x: this.scale.width * 0.28, y: this.scale.height * 0.5 };

        const spriteScale = targetEntry?.sprite?.scaleX ?? 1.5;
        const diamondRadius = Math.max(18, 16 * spriteScale);

        const diamondSlots = RANGED_DIAMOND_SLOTS.map((slot) => ({
            ...slot,
            dx: slot.nx * diamondRadius,
            dy: slot.ny * diamondRadius,
        }));

        const shuffledSlots = Phaser.Utils.Array.Shuffle([...diamondSlots]);
        const timer = this._createTopTimerHud(MINIGAME_DURATION_SEC);

        const slotMarkers = shuffledSlots.map((slot) => {
            const marker = this.add
                .circle(targetPos.x + slot.dx, targetPos.y + slot.dy, 10, slot.color, 0.35)
                .setStrokeStyle(2, slot.color)
                .setDepth(19);
            return { ...slot, marker };
        });

        const crosshair = this.add
            .rectangle(
                targetPos.x + slotMarkers[0].dx,
                targetPos.y + slotMarkers[0].dy,
                22,
                22
            )
            .setStrokeStyle(2, 0xffffff)
            .setFillStyle(0xffffff, 0.15)
            .setDepth(21);

        const hudAnchor = this._getMinigameAnchorNearTarget(targetId, 280, 34);
        const hudContainer = this.add.container(hudAnchor.x, hudAnchor.y).setDepth(22);
        const panel = this.add.rectangle(0, 0, 280, 30, 0x151924, 0.92).setStrokeStyle(1, 0xffffff);
        const label = this.add
            .text(0, 0, `Disparo 1/${shots} — ${slotMarkers[0].label}`, {
                fontSize: "11px",
                color: "#ffffff",
            })
            .setOrigin(0.5);
        hudContainer.add([panel, label]);

        this.minigame = {
            kind: "ranged",
            shots,
            currentShot: 1,
            slotIndex: 0,
            slotMarkers,
            crosshair,
            hudContainer,
            label,
            timer,
            stepTimer: 0,
            stepInterval: 0.42,
            results: [],
        };
    }

    // 3. Ritualístico: X símbolos em ordem aleatória, 3 opções por etapa perto do alvo
    _startRitualMinigame(symbolsCount = 3, targetId = null) {
        this._prepareMinigameInputArming(0.18);
        const boxW = 288;
        const boxH = 74;
        const anchor = this._getMinigameAnchorNearTarget(targetId, boxW, boxH);
        const timer = this._createTopTimerHud(MINIGAME_DURATION_SEC);

        const sequence = Array.from({ length: symbolsCount }, () => {
            return RITUAL_GLYPHS[Math.floor(Math.random() * RITUAL_GLYPHS.length)];
        });

        const container = this.add.container(anchor.x, anchor.y).setDepth(20);
        const bg = this.add.rectangle(0, 0, boxW, boxH, 0x171a26, 0.95).setStrokeStyle(2, 0x9b59b6);
        const stepText = this.add
            .text(0, -21, `Símbolo 1/${symbolsCount}`, {
                fontSize: "12px",
                color: "#e8d5ff",
            })
            .setOrigin(0.5);

        const optionBoxes = [];
        const optionTexts = [];
        const spacing = 82;

        for (let i = 0; i < 3; i += 1) {
            const ox = (i - 1) * spacing;
            const oy = 11;
            const box = this.add
                .rectangle(ox, oy, 64, 30, 0x24293d)
                .setStrokeStyle(2, i === 0 ? 0xf1c40f : 0x7f8c8d);
            const txt = this.add
                .text(ox, oy, RITUAL_GLYPHS[i], {
                    fontSize: "16px",
                    color: "#ffffff",
                })
                .setOrigin(0.5);
            optionBoxes.push(box);
            optionTexts.push(txt);
        }

        container.add([bg, stepText, ...optionBoxes, ...optionTexts]);

        const state = {
            kind: "ritual",
            symbolsCount,
            currentStep: 0,
            sequence,
            optionCursor: 0,
            options: [],
            optionBoxes,
            optionTexts,
            stepText,
            container,
            timer,
            hitsCount: 0,
            mistakesCount: 0,
        };

        this.minigame = state;
        this._setupRitualStep(state);
    }

    _setupRitualStep(mg) {
        const expected = mg.sequence[mg.currentStep];
        const distractors = Phaser.Utils.Array.Shuffle(
            RITUAL_GLYPHS.filter((g) => g !== expected)
        ).slice(0, 2);
        const choices = Phaser.Utils.Array.Shuffle([expected, ...distractors]);

        mg.options = choices;
        mg.optionCursor = 0;
        mg.stepText.setText(`Símbolo ${mg.currentStep + 1}/${mg.symbolsCount} (A/D + Z/Ação)`);

        choices.forEach((glyph, idx) => {
            mg.optionTexts[idx].setText(glyph);
            const selected = idx === mg.optionCursor;
            mg.optionBoxes[idx].setStrokeStyle(2, selected ? 0xf1c40f : 0x7f8c8d);
            mg.optionBoxes[idx].setFillStyle(selected ? 0x352a52 : 0x24293d);
        });
    }

    _updateRitualCursor(mg, deltaIndex) {
        mg.optionCursor = (mg.optionCursor + deltaIndex + 3) % 3;
        mg.options.forEach((_, idx) => {
            const selected = idx === mg.optionCursor;
            mg.optionBoxes[idx].setStrokeStyle(2, selected ? 0xf1c40f : 0x7f8c8d);
            mg.optionBoxes[idx].setFillStyle(selected ? 0x352a52 : 0x24293d);
        });
    }

    update(_, delta) {
        if (!this.minigame) return;

        const dt = delta / 1000;
        const mg = this.minigame;

        const timedOut = this._updateTopTimerHud(mg.timer, dt);
        if (timedOut) {
            this._destroyMinigameVisuals(mg);
            this.minigame = null;
            this.onMinigameComplete({
                kind: mg.kind,
                timedOut: true,
                accuracy: 0,
            });
            return;
        }

        const actionDown = Boolean(this.inputState?.action || this.actionKeys?.action?.isDown);
        const actionJustPressed = this._consumeMinigameActionJustPressed(dt);
        this._prevActionDown = actionDown;

        const leftDown = Boolean(
            this.inputState?.left ||
            this.actionKeys?.left?.isDown ||
            this.actionKeys?.cursorLeft?.isDown
        );
        const leftJustPressed =
            (this.actionKeys?.left && Phaser.Input.Keyboard.JustDown(this.actionKeys.left)) ||
            (this.actionKeys?.cursorLeft && Phaser.Input.Keyboard.JustDown(this.actionKeys.cursorLeft)) ||
            (leftDown && !this._prevLeftDown);
        this._prevLeftDown = leftDown;

        const rightDown = Boolean(
            this.inputState?.right ||
            this.actionKeys?.right?.isDown ||
            this.actionKeys?.cursorRight?.isDown
        );
        const rightJustPressed =
            (this.actionKeys?.right && Phaser.Input.Keyboard.JustDown(this.actionKeys.right)) ||
            (this.actionKeys?.cursorRight && Phaser.Input.Keyboard.JustDown(this.actionKeys.cursorRight)) ||
            (rightDown && !this._prevRightDown);
        this._prevRightDown = rightDown;

        if (mg.kind === "melee") {
            const halfW = mg.barWidth / 2 - 8;
            mg.cursor.x += mg.direction * mg.speed * dt;
            if (mg.cursor.x >= halfW) {
                mg.cursor.x = halfW;
                mg.direction = -1;
            } else if (mg.cursor.x <= -halfW) {
                mg.cursor.x = -halfW;
                mg.direction = 1;
            }

            if (!actionJustPressed) return;

            const distRatio = Math.min(1, Math.abs(mg.cursor.x) / halfW);
            const accuracy = Number((1 - distRatio).toFixed(2));
            mg.scores.push(accuracy);

            if (mg.currentHit < mg.hits) {
                mg.currentHit += 1;
                mg.label.setText(`Golpe ${mg.currentHit}/${mg.hits}`);
                mg.speed += 50;
            } else {
                const avgAccuracy = mg.scores.reduce((sum, n) => sum + n, 0) / mg.scores.length;
                const scores = [...mg.scores];
                this._destroyMinigameVisuals(mg);
                this.minigame = null;
                this.onMinigameComplete({ kind: "melee", hits: scores, accuracy: avgAccuracy });
            }
            return;
        }

        if (mg.kind === "ranged") {
            mg.stepTimer += dt;
            if (mg.stepTimer >= mg.stepInterval) {
                mg.stepTimer = 0;
                mg.slotIndex = (mg.slotIndex + 1) % mg.slotMarkers.length;
                const activeSlot = mg.slotMarkers[mg.slotIndex];
                mg.crosshair.setPosition(activeSlot.marker.x, activeSlot.marker.y);
                mg.label.setText(`Disparo ${mg.currentShot}/${mg.shots} — ${activeSlot.label}`);
            }

            if (!actionJustPressed) return;

            const activeSlot = mg.slotMarkers[mg.slotIndex];
            const shotFactor =
                activeSlot.kind === "crit" ? 1.35 : activeSlot.kind === "normal" ? 0.85 : 0;
            mg.results.push(shotFactor);

            if (mg.currentShot < mg.shots) {
                mg.currentShot += 1;
                mg.stepInterval = Math.max(0.22, mg.stepInterval - 0.05);
                const nextSlot = mg.slotMarkers[mg.slotIndex];
                mg.label.setText(`Disparo ${mg.currentShot}/${mg.shots} — ${nextSlot.label}`);
            } else {
                const avgFactor = mg.results.reduce((sum, v) => sum + v, 0) / mg.results.length;
                const shotsResults = [...mg.results];
                this._destroyMinigameVisuals(mg);
                this.minigame = null;
                this.onMinigameComplete({
                    kind: "ranged",
                    shots: shotsResults,
                    accuracy: avgFactor,
                });
            }
            return;
        }

        if (mg.kind === "ritual") {
            if (leftJustPressed) {
                this._updateRitualCursor(mg, -1);
            } else if (rightJustPressed) {
                this._updateRitualCursor(mg, 1);
            }

            if (!actionJustPressed) return;

            const chosenGlyph = mg.options[mg.optionCursor];
            const expectedGlyph = mg.sequence[mg.currentStep];
            const isCorrect = chosenGlyph === expectedGlyph;

            if (isCorrect) {
                mg.hitsCount += 1;
            } else {
                mg.mistakesCount += 1;
            }

            mg.currentStep += 1;

            if (mg.currentStep < mg.symbolsCount) {
                this._setupRitualStep(mg);
            } else {
                const ratio = mg.hitsCount / mg.symbolsCount;
                const finalAccuracy = Number((ratio * (1 + mg.hitsCount * 0.15)).toFixed(2));
                const summary = {
                    kind: "ritual",
                    hitsCount: mg.hitsCount,
                    mistakesCount: mg.mistakesCount,
                    symbolsCount: mg.symbolsCount,
                    accuracy: finalAccuracy,
                };
                this._destroyMinigameVisuals(mg);
                this.minigame = null;
                this.onMinigameComplete(summary);
            }
        }
    }
}