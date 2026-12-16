import "./start.style.css"
import { OTHERS } from "../../../constants";
import { ContainerScreen } from "../../components";
import { useNavigate } from "react-router-dom"

export function StartScreen() {
    const navigate = useNavigate()

    return (
        <ContainerScreen>
            <div className="start-screen">
                <img src={OTHERS.SPRITE_TEST.src} alt={OTHERS.SPRITE_TEST.alt} style={{height: "400px"}}/>
                <button onClick={()=>navigate("/game-map")}>Teste</button>
            </div>
        </ContainerScreen>
    )

}