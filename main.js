import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const canvas = document.querySelector('canvas')
const status = document.querySelector('#status')

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const { scene, cameras } = await new GLTFLoader().loadAsync('/Alpine.glb')
  const camera = cameras[0]
  const origin = camera.position.clone()
  const focus = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(5.05).add(origin)
  scene.fog = new THREE.FogExp2(0xe1edf0, 0.022)
  scene.traverse(obj => {
    if (!obj.isMesh) return
    obj.castShadow = obj.position.length() < 9
    obj.receiveShadow = true
    // Blender exports the full emission of the mountain shader without its mix factor.
    if (obj.material.emissive.getHex() > 0) obj.material.emissiveIntensity = 0.06
    if (obj.material.name === 'e7f4f5') obj.castShadow = false
  })
  const sun = new THREE.DirectionalLight(0xffedd7, 2.25)
  sun.position.set(-5, 7, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left:-4, right:4, top:4, bottom:-4, far:20 })
  sun.shadow.normalBias = 0.008
  scene.add(sun, new THREE.HemisphereLight(0xd9edff, 0xc8d7ec, 1.95))
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300),
    new THREE.MeshStandardMaterial({color:0xe7f4f5}))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.09
  scene.add(ground)

  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 2.45
  controls.minPolarAngle = 0.18
  controls.maxPolarAngle = Math.PI / 2
  controls.target.copy(focus)
  controls.update()
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)
  function reset() {
    const fit = Math.max(1, 1.29 / camera.aspect)
    camera.position.copy(origin).sub(focus).multiplyScalar(fit).add(focus)
    controls.maxDistance = Math.max(10, fit * 6)
    controls.update()
    draw()
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    camera.updateProjectionMatrix()
    reset()
  }
  function move(scale, horizontal = 0, vertical = 0) {
    const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(focus))
    orbit.radius *= scale
    orbit.theta -= horizontal
    orbit.phi -= vertical
    camera.position.setFromSpherical(orbit).add(focus)
    controls.update()
  }
  window.addEventListener('resize', resize)
  resize()
  document.querySelector('#reset').onclick = reset
  document.querySelector('#in').onclick = () => { move(0.8); controls.update() }
  document.querySelector('#out').onclick = () => { move(1.25); controls.update() }
  canvas.onkeydown = event => {
    const actions = {
      ArrowLeft: () => move(1, 0.12),
      ArrowRight: () => move(1, -0.12),
      ArrowUp: () => move(1, 0, 0.12),
      ArrowDown: () => move(1, 0, -0.12),
      '+': () => move(0.8),
      '=': () => move(0.8),
      '-': () => move(1.25),
      Home: reset
    }
    if (!Object.hasOwn(actions, event.key) || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    actions[event.key]()
    controls.update()
  }
  status.hidden = true
  document.querySelector('nav').hidden = false
}

start().catch(error => {
  console.error(error)
  status.innerHTML = 'Не удалось открыть сцену. Проверьте подключение и поддержку WebGL 2.<a href="/">Повторить</a><a href="/Alpine.glb" download>Скачать GLB</a>'
})
