import { Scene, FogExp2, Color, AmbientLight, HemisphereLight } from "three"

export function createScene() {
  const scene = new Scene()
  scene.background = new Color(0x87ceeb)
  scene.name = "Relm Scene"

  // With two renderers (WebGLRenderer, CSS3DRenderer) we can speed
  // things up by manually handling updateMatrixWorld on the scene
  scene.autoUpdate = false

  scene.fog = new FogExp2(0xbfe3f5, 0.005)

  const hemiLight = new HemisphereLight(0xcfe8ff, 0x4a7c3a, 0.55)
  scene.add(hemiLight)

  const ambientLight = new AmbientLight(0xfff2dd, 0.18)
  scene.add(ambientLight)

  return scene
}
