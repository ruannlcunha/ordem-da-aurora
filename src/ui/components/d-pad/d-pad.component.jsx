import "./d-pad.style.css";

export function DPad({ handleDirectionButton, handleActionButton }) {
    return (
        <div className="touch-controls">
            <div className="touch-dpad">
                <button
                    type="button"
                    className="dpad-btn dpad-up"
                    {...handleDirectionButton("up")}
                >
                    ▲
                </button>
                <button
                    type="button"
                    className="dpad-btn dpad-left"
                    {...handleDirectionButton("left")}
                >
                    ◀
                </button>
                <button
                    type="button"
                    className="dpad-btn dpad-down"
                    {...handleDirectionButton("down")}
                >
                    ▼
                </button>
                <button
                    type="button"
                    className="dpad-btn dpad-right"
                    {...handleDirectionButton("right")}
                >
                    ▶
                </button>
            </div>

            <div className="action-controls" aria-label="Ações">
                <button
                    type="button"
                    className="action-btn btn-b"
                    {...handleActionButton("back")}
                >
                    B
                </button>
                <button
                    type="button"
                    className="action-btn btn-a"
                    {...handleActionButton("action")}
                >
                    A
                </button>
            </div>

            <button
                type="button"
                className="menu-btn"
                {...handleActionButton("menu")}
            >
                MENU
            </button>
        </div>
    );
}