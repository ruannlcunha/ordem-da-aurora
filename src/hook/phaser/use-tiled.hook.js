
export function useTiled() {

    function getTiledProp(properties = [], propName) {
        return properties.find((p) => p.name === propName)?.value;
    }
    return { getTiledProp }

}