import "./start.style.css"
import { ContainerScreen } from "../../components";
import { useNavigate } from "react-router-dom"

export function StartScreen() {
    const navigate = useNavigate()

    return (
        <ContainerScreen>
            <div className="start-screen">
                <button onClick={()=>navigate("/game-map")}>Cena de Investigação</button>
                <button onClick={()=>navigate("/battle")}>Cena de Batalha</button>
            </div>
        </ContainerScreen>
    )

}