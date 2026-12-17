import { createHashRouter } from "react-router-dom";
import { 
  BattleScreen,
  GameMapScreen,
  RootScreen,
  StartScreen,
} from "../ui/screens";

export const router = createHashRouter([
  {
    path: "*",
    element: <RootScreen />,
  },
  { 
    path: `/`,
    element: <RootScreen />,
    children: [
      {
        path: `/`,
        element: <StartScreen />,
      },
      {
        path: `/game-map`,
        element: <GameMapScreen />,
      },
      {
        path: `/battle`,
        element: <BattleScreen />,
      },
    ],
  },
]);
