
function _centralizeCamera(cam, map, player) {
    const viewW = cam.width / cam.zoom;
    const viewH = cam.height / cam.zoom;

    const boundsX = map.widthInPixels < viewW
        ? (map.widthInPixels - viewW) / 2
        : 0;

    const boundsY = map.heightInPixels < viewH
        ? (map.heightInPixels - viewH) / 2
        : 0;

    const boundsW = Math.max(map.widthInPixels, viewW);
    const boundsH = Math.max(map.heightInPixels, viewH);

    cam.setBounds(boundsX, boundsY, boundsW, boundsH);
    cam.centerOn(map.widthInPixels / 2, map.heightInPixels / 2);
    cam.startFollow(player, true);
}

function setCamera(obj) {
    obj.cameras.main.startFollow(obj.player, true);
    obj.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
    obj.cameras.main.setZoom(2.5);
    _centralizeCamera(obj.cameras.main, this.map, obj.player);
}