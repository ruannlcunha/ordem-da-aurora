import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import "./battle.style.css";
import { ContainerScreen, DPad } from "../../components";
import { BattleScene } from "../../scenes";
import { ALLY, CHARACTER, ENEMY } from "../../../constants/tests.constant";
import { useKeyboard } from "../../../hook/phaser/use-keyboard.hook";
import { DEFAULT_PHASER_CONFIG } from "../../../constants/game.constant";
import { SCREEN_SIZES } from "../../../constants/sizes.constant";

const TURN_PHASES = {
    AGENT_CHOICE: "escolha_agente",
    ACTION_CHOICE: "escolha_acao",
    MINIGAME: "minigame_ativo",
    ENEMY_TURN: "turno_inimigo",
    WIN: "vitoria",
    FAILED: "derrota",
};


const SAMPLE_WEAPONS = [
    {
        id: "tonfa_01",
        name: "Tonfa de Chumbo",
        kind: "melee",
        hits: 2,
        minDamage: 7,
        maxDamage: 12,
        attribute: "body",
        pdCost: 0,
        damageType: "Impacto",
    },
    {
        id: "magnum_38",
        name: "Magnum .38",
        kind: "ranged",
        shots: 2,
        minDamage: 8,
        maxDamage: 15,
        attribute: "mind",
        pdCost: 1,
        damageType: "Balístico",
    },
    {
        id: "ritual_pulse",
        name: "Pulso Carmesim",
        kind: "ritual",
        symbols: 3,
        minDamage: 10,
        maxDamage: 18,
        attribute: "emotion",
        pdCost: 2,
        damageType: "Sangue",
    },
];

function _mapKeyToAction(code, key) {
    const lowerKey = (key || "").toLowerCase();
    if (code === "KeyW" || code === "ArrowUp" || lowerKey === "w" || lowerKey === "arrowup") {
        return "up";
    }
    if (code === "KeyS" || code === "ArrowDown" || lowerKey === "s" || lowerKey === "arrowdown") {
        return "down";
    }
    if (code === "KeyA" || code === "ArrowLeft" || lowerKey === "a" || lowerKey === "arrowleft") {
        return "left";
    }
    if (code === "KeyD" || code === "ArrowRight" || lowerKey === "d" || lowerKey === "arrowright") {
        return "right";
    }
    if (code === "KeyZ" || lowerKey === "z") {
        return "action";
    }
    if (code === "KeyX" || lowerKey === "x") {
        return "back";
    }
    return null;
}

export function BattleScreen() {
    const containerRef = useRef(null);
    const gameRef = useRef(null);
    const sceneRef = useRef(null);
    const keyboardDownRef = useRef({
        up: false,
        down: false,
        left: false,
        right: false,
        action: false,
        back: false,
    });
    const prevCombinedRef = useRef({
        up: false,
        down: false,
        left: false,
        right: false,
        action: false,
        back: false,
    });

    const { inputRef, handleDirectionButton, handleActionButton } = useKeyboard();

    const [characters, setCharacters] = useState([]);
    const [enemys, setEnemys] = useState([]);
    const [turnPhase, setTurnPhase] = useState(TURN_PHASES.AGENT_CHOICE);
    const [selectedAgentId, setSelectedAgentId] = useState(null);
    const [selectedTargetId, setSelectedTargetId] = useState(null);
    const [focusZone, setFocusZone] = useState("agents");
    const [agentCursor, setAgentCursor] = useState(0);
    const [targetCursor, setTargetCursor] = useState(0);
    const [attackCursor, setAttackCursor] = useState(0);
    const [logMessage, setLogMessage] = useState("Use WASD/Setas/D-Pad e Z/Ação para escolher.");

    useEffect(() => {
        function onKeyDown(e) {
            const mapped = _mapKeyToAction(e.code, e.key);
            if (!mapped) return;
            keyboardDownRef.current[mapped] = true;
            if (inputRef.current) {
                inputRef.current[mapped] = true;
            }
        }

        function onKeyUp(e) {
            const mapped = _mapKeyToAction(e.code, e.key);
            if (!mapped) return;
            keyboardDownRef.current[mapped] = false;
            if (inputRef.current) {
                inputRef.current[mapped] = false;
            }
        }

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
        };
    }, [inputRef]);

    useEffect(() => {
        if (!containerRef.current || gameRef.current) return;

        const initialChars = fetchCharacters();
        const initialEnemys = fetchEnemys();

        setSelectedAgentId(initialChars[0]?.id ?? null);
        setSelectedTargetId(initialEnemys[0]?.id ?? null);
        setTurnPhase(TURN_PHASES.AGENT_CHOICE);
        setFocusZone("agents");

        const config = { ...DEFAULT_PHASER_CONFIG, parent: containerRef.current };
        const game = new Phaser.Game(config);
        const scene = new BattleScene({
            key: "BattleScene",
            inputState: inputRef.current,
            characters: initialChars,
            enemys: initialEnemys,
            onMinigameComplete: (result) => {
                scene._handleActionComplete?.(result);
            },
        });

        sceneRef.current = scene;
        game.scene.add("BattleScene", scene, true);
        gameRef.current = game;

        return () => {
            if (gameRef.current) {
                gameRef.current.destroy(true);
                gameRef.current = null;
                sceneRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            const dpad = inputRef.current || {};
            const keys = keyboardDownRef.current;
            const prev = prevCombinedRef.current;

            const combined = {
                up: Boolean(dpad.up || keys.up),
                down: Boolean(dpad.down || keys.down),
                left: Boolean(dpad.left || keys.left),
                right: Boolean(dpad.right || keys.right),
                action: Boolean(dpad.action || keys.action),
                back: Boolean(dpad.back || keys.back),
            };

            const justPressed = {
                up: combined.up && !prev.up,
                down: combined.down && !prev.down,
                left: combined.left && !prev.left,
                right: combined.right && !prev.right,
                action: combined.action && !prev.action,
                back: combined.back && !prev.back,
            };

            prevCombinedRef.current = combined;

            if (turnPhase === TURN_PHASES.MINIGAME || turnPhase === TURN_PHASES.ENEMY_TURN) return;
            if (turnPhase === TURN_PHASES.WIN || turnPhase === TURN_PHASES.FAILED) return;

            handleDpadNavigation(justPressed);
        }, 50);

        return () => clearInterval(interval);
    }, [turnPhase, focusZone, agentCursor, targetCursor, attackCursor, characters, enemys, selectedAgentId, selectedTargetId]);

    function handleDpadNavigation(justPressed) {
        const aliveEnemys = enemys.filter((e) => e.pv > 0);

        if (justPressed.back) {
            if (focusZone === "attacks" || focusZone === "targets") {
                setFocusZone("agents");
                setTurnPhase(TURN_PHASES.AGENT_CHOICE);
                setLogMessage("Voltou para a escolha de agente.");
            }
            return;
        }

        if (focusZone === "agents") {
            if (!characters.length) return;
            if (justPressed.down || justPressed.right) {
                setAgentCursor((idx) => (idx + 1) % characters.length);
            } else if (justPressed.up || justPressed.left) {
                setAgentCursor((idx) => (idx - 1 + characters.length) % characters.length);
            } else if (justPressed.action) {
                const candidate = characters[agentCursor];
                if (candidate && candidate.pv > 0 && !candidate.alreadyActed) {
                    handleSelectAgent(candidate.id);
                    setFocusZone("attacks");
                }
            }
            return;
        }

        if (focusZone === "attacks") {
            if (justPressed.down) {
                setAttackCursor((idx) => (idx + 1) % SAMPLE_WEAPONS.length);
            } else if (justPressed.up) {
                setAttackCursor((idx) => (idx - 1 + SAMPLE_WEAPONS.length) % SAMPLE_WEAPONS.length);
            } else if (justPressed.left && aliveEnemys.length) {
                setFocusZone("targets");
                setLogMessage("Escolha o alvo inimigo com W/S ou Cima/Baixo e Z/Ação.");
            } else if (justPressed.action) {
                const chosenWeapon = SAMPLE_WEAPONS[attackCursor];
                if (chosenWeapon) {
                    handleUseAttack(chosenWeapon);
                }
            }
            return;
        }

        if (focusZone === "targets") {
            if (!aliveEnemys.length) return;
            if (justPressed.down || justPressed.up) {
                const nextIdx =
                    (targetCursor + (justPressed.down ? 1 : -1) + aliveEnemys.length) %
                    aliveEnemys.length;
                setTargetCursor(nextIdx);
                setSelectedTargetId(aliveEnemys[nextIdx].id);
            } else if (justPressed.right || justPressed.action) {
                setFocusZone("attacks");
                setLogMessage("Alvo confirmado. Escolha o ataque e aperte Z/Ação.");
            }
        }
    }

    function fetchCharacters() {
        const list = [CHARACTER, ALLY].slice(0, 4).map((item) => ({
            ...item,
            alreadyActed: false,
            weapon: item.equipments?.weapon || SAMPLE_WEAPONS[0],
        }));
        setCharacters(list);
        return list;
    }

    function fetchEnemys() {
        const list = [ENEMY].slice(0, 4).map((item) => ({
            ...item,
            alreadyActed: false,
        }));
        setEnemys(list);
        return list;
    }

    function handleSelectAgent(agentId) {
        const agent = characters.find((c) => c.id === agentId);
        if (!agent || agent.pv <= 0 || agent.alreadyActed) return;
        if (turnPhase === TURN_PHASES.MINIGAME || turnPhase === TURN_PHASES.ENEMY_TURN) return;

        const idx = characters.findIndex((c) => c.id === agentId);
        if (idx >= 0) setAgentCursor(idx);

        setSelectedAgentId(agentId);
        setTurnPhase(TURN_PHASES.ACTION_CHOICE);
        setFocusZone("attacks");
        setLogMessage(`${agent.name} selecionado. Escolha o ataque ou vá para Alvos.`);
    }

    function handleUseAttack(weapon) {
        const agent = characters.find((c) => c.id === selectedAgentId);
        const aliveEnemys = enemys.filter((e) => e.pv > 0);
        const target =
            aliveEnemys.find((e) => e.id === selectedTargetId) ||
            aliveEnemys[0];

        if (!agent || !target || !sceneRef.current) return;
        if (agent.pd < (weapon.pdCost || 0)) {
            setLogMessage(`${agent.name} não tem PD suficiente (${weapon.pdCost} PD).`);
            return;
        }

        keyboardDownRef.current.action = false;
        if (inputRef.current) {
            inputRef.current.action = false;
        }
        prevCombinedRef.current.action = false;

        setSelectedTargetId(target.id);
        setTurnPhase(TURN_PHASES.MINIGAME);

        if (weapon.kind === "ranged") {
            setLogMessage(`Dispare quando a mira estiver no VERDE ou AMARELO (${weapon.name})!`);
        } else if (weapon.kind === "ritual") {
            setLogMessage(`Selecione os símbolos com A/D e confirme com Z/Ação (${weapon.name})!`);
        } else {
            setLogMessage(`Acerte a barra para ${weapon.name}!`);
        }

        sceneRef.current._handleActionComplete = (result) => {
            applyAttackDamage(agent.id, target.id, weapon, result);
        };
        sceneRef.current._prepareMinigameInputArming?.(0.18);
        sceneRef.current.startActionMinigame(weapon, target.id);
    }

    function applyAttackDamage(agentId, targetId, weapon, result) {
        const actingAgent = characters.find((c) => c.id === agentId);
        const attrValue = actingAgent?.attributes?.[weapon.attribute] || 0;
        const effectiveness = result.accuracy ?? 0.5;
        const rawDamage =
            weapon.minDamage + (weapon.maxDamage - weapon.minDamage) * effectiveness;
        const totalDamage = effectiveness <= 0 ? 0 : Math.max(1, Math.round(rawDamage + attrValue));

        const nextEnemys = enemys.map((enemy) =>
            enemy.id === targetId ? { ...enemy, pv: Math.max(0, enemy.pv - totalDamage) } : enemy
        );

        const nextChars = characters.map((char) =>
            char.id === agentId
                ? {
                    ...char,
                    pd: Math.max(0, char.pd - (weapon.pdCost || 0)),
                    alreadyActed: true,
                }
                : char
        );

        if (result.timedOut) {
            setLogMessage(`Tempo esgotado! ${weapon.name} falhou (0 de dano).`);
        } else {
            setLogMessage(
                totalDamage > 0
                    ? `${weapon.name} causou ${totalDamage} de dano (${weapon.damageType}).`
                    : `${weapon.name} errou o alvo (0 de dano).`
            );
        }

        setEnemys(nextEnemys);
        setCharacters(nextChars);
        setLogMessage(
            totalDamage > 0
                ? `${weapon.name} causou ${totalDamage} de dano (${weapon.damageType}).`
                : `${weapon.name} errou o alvo (0 de dano).`
        );

        if (nextEnemys.every((e) => e.pv <= 0)) {
            setTurnPhase(TURN_PHASES.WIN);
            setLogMessage("Vitória! Todos os inimigos foram derrotados.");
            return;
        }

        const aliveAgents = nextChars.filter((c) => c.pv > 0);
        if (aliveAgents.every((c) => c.alreadyActed)) {
            runEnemyTurn(nextChars, nextEnemys);
        } else {
            const nextIdx = nextChars.findIndex((c) => c.pv > 0 && !c.alreadyActed);
            const nextReady = nextIdx >= 0 ? nextChars[nextIdx] : null;
            if (nextIdx >= 0) setAgentCursor(nextIdx);
            setSelectedAgentId(nextReady ? nextReady.id : null);
            setFocusZone("agents");
            setTurnPhase(TURN_PHASES.AGENT_CHOICE);
        }
    }

    function runEnemyTurn(currentChars, currentEnemys) {
        setTurnPhase(TURN_PHASES.ENEMY_TURN);

        let updatedChars = currentChars.map((c) => ({ ...c }));
        const aliveEnemys = currentEnemys.filter((e) => e.pv > 0);

        aliveEnemys.forEach((enemy) => {
            const aliveTargets = updatedChars.filter((c) => c.pv > 0);
            if (aliveTargets.length === 0) return;

            const chosenTarget = aliveTargets[Math.floor(Math.random() * aliveTargets.length)];
            const dmg = enemy.attack?.damage ?? 6;
            updatedChars = updatedChars.map((c) =>
                c.id === chosenTarget.id ? { ...c, pv: Math.max(0, c.pv - dmg) } : c
            );
        });

        setCharacters(updatedChars);

        if (updatedChars.every((c) => c.pv <= 0)) {
            setTurnPhase(TURN_PHASES.FAILED);
            setLogMessage("Derrota! Todos os agentes ficaram sem PV.");
            return;
        }

        const resetChars = updatedChars.map((c) => ({ ...c, alreadyActed: false }));
        setCharacters(resetChars);
        const firstIdx = resetChars.findIndex((c) => c.pv > 0);
        const firstAlive = firstIdx >= 0 ? resetChars[firstIdx] : null;
        if (firstIdx >= 0) setAgentCursor(firstIdx);
        setSelectedAgentId(firstAlive ? firstAlive.id : null);
        setFocusZone("agents");
        setTurnPhase(TURN_PHASES.AGENT_CHOICE);
        setLogMessage("Turno dos inimigos encerrado. Escolha quem age agora.");
    }

    const activeAgent = characters.find((c) => c.id === selectedAgentId);
    const isLocked = turnPhase === TURN_PHASES.MINIGAME || turnPhase === TURN_PHASES.ENEMY_TURN;
    const aliveEnemys = enemys.filter((e) => e.pv > 0);

    return (
        <ContainerScreen>
            <div className="battle-screen">
                <div
                    ref={containerRef}
                    className="battle-canvas-host"
                    style={{ width: SCREEN_SIZES.WIDTH, height: SCREEN_SIZES.HEIGHT }}
                />

                <aside className="battle-hud">
                    <div className="battle-log">{logMessage}</div>

                    <div className={`battle-section ${focusZone === "agents" ? "is-zone-focused" : ""}`}>
                        <div className="battle-section-title">Aliados (Direita)</div>
                        {characters.map((char, idx) => {
                            const isCursor = focusZone === "agents" && agentCursor === idx;
                            return (
                                <button
                                    key={char.id}
                                    type="button"
                                    disabled={char.pv <= 0 || char.alreadyActed || isLocked}
                                    onClick={() => handleSelectAgent(char.id)}
                                    className={`battle-btn ${selectedAgentId === char.id ? "is-selected" : ""} ${isCursor ? "is-cursor" : ""}`}
                                >
                                    {char.name} — PV {char.pv} | PD {char.pd}
                                    {char.alreadyActed ? " [Agiu]" : ""}
                                </button>
                            );
                        })}
                    </div>

                    <div className={`battle-section ${focusZone === "targets" ? "is-zone-focused" : ""}`}>
                        <div className="battle-section-title">Inimigos (Esquerda)</div>
                        {enemys.map((enemy, idx) => {
                            const aliveIdx = aliveEnemys.findIndex((e) => e.id === enemy.id);
                            const isCursor = focusZone === "targets" && aliveIdx === targetCursor;
                            return (
                                <button
                                    key={enemy.id}
                                    type="button"
                                    disabled={enemy.pv <= 0 || isLocked}
                                    onClick={() => {
                                        setSelectedTargetId(enemy.id);
                                        if (aliveIdx >= 0) setTargetCursor(aliveIdx);
                                    }}
                                    className={`battle-btn ${selectedTargetId === enemy.id ? "is-selected" : ""} ${isCursor ? "is-cursor" : ""}`}
                                >
                                    {enemy.name} — PV {enemy.pv}
                                </button>
                            );
                        })}
                    </div>

                    {activeAgent && turnPhase !== TURN_PHASES.WIN && turnPhase !== TURN_PHASES.FAILED && (
                        <div className={`battle-section ${focusZone === "attacks" ? "is-zone-focused" : ""}`}>
                            <div className="battle-section-title">Ataques ({activeAgent.name})</div>
                            {SAMPLE_WEAPONS.map((weapon, idx) => {
                                const isCursor = focusZone === "attacks" && attackCursor === idx;
                                return (
                                    <button
                                        key={weapon.id}
                                        type="button"
                                        disabled={isLocked || activeAgent.alreadyActed || activeAgent.pv <= 0}
                                        onClick={() => {
                                            setAttackCursor(idx);
                                            handleUseAttack(weapon);
                                        }}
                                        className={`battle-btn ${isCursor ? "is-cursor" : ""}`}
                                    >
                                        {weapon.name} ({weapon.minDamage}~{weapon.maxDamage} +{" "}
                                        {weapon.attribute.toUpperCase()} {weapon.damageType}) · {weapon.pdCost} PD
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </aside>

                <DPad
                    handleDirectionButton={handleDirectionButton}
                    handleActionButton={handleActionButton}
                />
            </div>
        </ContainerScreen>
    );
}