import { useRef } from "react";

export function useKeyboard() {
    const inputRef = useRef({
        up: false,
        down: false,
        left: false,
        right: false,
        action: false,
        back: false,
        menu: false,
    });

    function _setDirection(direction, pressed) {
        inputRef.current[direction] = pressed;
    }

    function _setInput(key, pressed) {
        inputRef.current[key] = pressed;
    }

    function _releaseDirection(e, direction) {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
        _setDirection(direction, false);
    }

    function handleActionButton(actionName) {
        return {
            onPointerDown: (e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                _setInput(actionName, true);
            },
            onPointerUp: (e) => {
                if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                }
                _setInput(actionName, false);
            },
            onPointerCancel: (e) => {
                if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                }
                _setInput(actionName, false);
            },
            onLostPointerCapture: (e) => {
                _setInput(actionName, false);
            },
            onContextMenu: (e) => e.preventDefault(),
        };
    }

    function handleDirectionButton(direction) {
        return {
            onPointerDown: (e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                _setDirection(direction, true);
            },
            onPointerUp: (e) => _releaseDirection(e, direction),
            onPointerCancel: (e) => _releaseDirection(e, direction),
            onLostPointerCapture: (e) => _releaseDirection(e, direction),
            onContextMenu: (e) => e.preventDefault(),
        };
    }

    return { inputRef, handleDirectionButton, handleActionButton }
}