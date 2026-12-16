import "./game-map.style.css";
import { ContainerScreen, DPad, GenericScene, InvestigationBadge, InvestigationModal } from "../../components";
import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { SCREEN_SIZES } from "../../../constants/sizes.constant";
import { useKeyboard } from "../../../hook/phaser/use-keyboard.hook";
import { OTHERS, TILES, TILESETS } from "../../../constants";
import { MAPS } from "../../../database";
import { DEFAULT_PHASER_CONFIG } from "../../../constants/game.constant";

const CHARACTER = {
    name: "Avatar",
    sprite: {
        idleSpritesheet: OTHERS.PLAYER_IDLE.src,
        walkSpritesheet: OTHERS.PLAYER_WALK.src,
        idleFrameCount: 6,
        walkFrameCount: 6,
        lupaOffSet: { x: 48, y: 28 }
    },
};

const INVESTIGATION_SCENE = {
    title: "InvestigationScene",
    onPreLoad: (obj) => {
        obj.load.image("tileset", TILESETS.TILESET_TEST);
        obj.load.image("computer", TILES.COMPUTER_1)

        obj.load.tilemapTiledJSON("map", MAPS.MY_MAP);
    },
    onCreate: (obj) => {
        obj.map = obj.make.tilemap({ key: "map" });
        const tilesetTest = obj.map.addTilesetImage("tileset", "tileset");
        const tilesets = [tilesetTest].filter(Boolean);

        obj.physics.world.setBounds(0, 0, obj.map.widthInPixels, obj.map.heightInPixels);

        const ground = obj.map.createLayer("ground", tilesets, 0, 0);
        const objects = obj.map.createLayer("objects", tilesets, 0, 0);

        if (typeof obj._initInteractables === "function") {
            obj._initInteractables("interactables", obj.lupaOffset);
        }

        if (objects) {
            objects.setCollisionByProperty({ collision: true });
            obj.physics.add.collider(obj.player, objects);
        }
    },
    onUpdate: (obj, time, delta) => {
        if (typeof obj._updateInvestigationSystem === "function") {
            obj._updateInvestigationSystem(delta);
        }
    },
};


export function GameMapScreen() {
    const containerRef = useRef(null);
    const gameRef = useRef(null);
    const { inputRef, handleDirectionButton, handleActionButton } = useKeyboard();
    const [activeInteractable, setActiveInteractable] = useState(null);
    const [inspectedItem, setInspectedItem] = useState(null);
    const sceneInstanceRef = useRef(null);
    const handleBackRef = _getHandleBackRef()

    useEffect(() => {
        if (!containerRef.current || gameRef.current) return;
        const sceneData = INVESTIGATION_SCENE;

        const config = { ...DEFAULT_PHASER_CONFIG, parent: containerRef.current }

        const game = new Phaser.Game(config);
        const scene = new GenericScene({
            key: sceneData.title,
            inputState: inputRef.current,
            character: CHARACTER,
            onPreLoad: sceneData.onPreLoad,
            onCreate: sceneData.onCreate,
            onUpdate: sceneData.onUpdate,
            onActiveInteractableChange: (item) => setActiveInteractable(item),
            onInspectInteractable: (item) => setInspectedItem(item),
            onBackPressed: () => handleBackRef.current(),
        });
        sceneInstanceRef.current = scene;
        game.scene.add(sceneData.title, scene, true);

        gameRef.current = game;
        return () => {
            if (gameRef.current) {
                gameRef.current.destroy(true);
                gameRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (sceneInstanceRef.current) {
            sceneInstanceRef.current.isMovementLocked = Boolean(inspectedItem);
        }
    }, [inspectedItem]);

    function _getHandleBackRef() {
        const handleBackRef = useRef(() => { });
        handleBackRef.current = () => {
            if (inspectedItem) {
                setInspectedItem(null);
                return;
            }
        };
        return handleBackRef
    }

    return (
        <ContainerScreen>
            <div className="game-map-screen">
                <div
                    className="phaser-canvas-host"
                    ref={containerRef}
                    style={{ width: SCREEN_SIZES.WIDTH, height: SCREEN_SIZES.HEIGHT }}
                />
                <InvestigationBadge interactable={activeInteractable} />
                <InvestigationModal
                    item={inspectedItem}
                    onClose={() => setInspectedItem(null)}
                />
                <DPad
                    handleDirectionButton={handleDirectionButton}
                    handleActionButton={handleActionButton}
                />
            </div>
        </ContainerScreen>
    );
}