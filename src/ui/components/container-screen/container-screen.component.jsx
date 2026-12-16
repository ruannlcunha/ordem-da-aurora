import { useEffect, useState } from "react";
import { ICONS } from "../../../constants";
import "./container-screen.style.css";
import { SCREEN_SIZES } from "../../../constants/sizes.constant";

const BASE_WIDTH = SCREEN_SIZES.WIDTH;
const BASE_HEIGHT = SCREEN_SIZES.HEIGHT;

function getViewportSize() {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

export function ContainerScreen({ children, style }) {
  const [viewport, setViewport] = useState(getViewportSize);

  useEffect(() => {
    function handleResize() {
      setViewport(getViewportSize());
    }

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  const isPortrait = viewport.height > viewport.width;
  const scaleX = viewport.width / BASE_WIDTH;
  const scaleY = viewport.height / BASE_HEIGHT;
  const scale = Math.min(scaleX, scaleY);

  return (
    <>
      {isPortrait && (
        <div className="portrait-screen">
          {/* <img src={ICONS.CHANGE_PORTRAIT} alt="Celular com seta apontando para girar para horizontal." /> */}
          <h1>Este jogo funciona apenas na orientação horizontal</h1>
        </div>
      )}

      <div className="viewport-stage">
        <div
          className="container-screen"
          style={{
            ...style,
            transform: `scale(${scale})`,
          }}
        >
          {children}
        </div>
      </div>
    </>
  );
}