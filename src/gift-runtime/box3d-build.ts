import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  DataTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  PlaneGeometry,
  RedFormat,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * Builds the 3D gift box (body, ribbon cross, spring-off lid with bow) as plain
 * three.js meshes. Colours come from the scene's CSS custom properties so the
 * occasion kits keep recolouring the box. No textures, no network, no assets.
 */

export interface BoxPalette {
  body: string
  top: string
  ribbon: string
  ink: string
  inside: string
}

export interface GiftBoxMeshes {
  gift: Group
  lid: Group
  /** Soft contact shadow on the tabletop; shrinks while the box hops. */
  shadow: Mesh
}

const SIZE = 1.6
const BODY_HEIGHT = 1.3
const BODY_Y = -0.15
const LID_HEIGHT = 0.3
const LID_WIDTH = SIZE + 0.08
const LID_Y = 0.65
const BAND = 0.24

const FALLBACK: BoxPalette = {
  body: '#ffd34e',
  top: '#ffe16b',
  ribbon: '#ff5a4a',
  ink: '#17141c',
  inside: '#7d5410',
}

function cssVar(el: HTMLElement, name: string, fallback: string): string {
  const value = getComputedStyle(el).getPropertyValue(name).trim()
  return value || fallback
}

/** Reads the Paper Arcade box colours (occasion kits override them). */
export function readBoxPalette(root: HTMLElement): BoxPalette {
  return {
    body: cssVar(root, '--box-front', FALLBACK.body),
    top: cssVar(root, '--box-top', FALLBACK.top),
    ribbon: cssVar(root, '--ribbon', FALLBACK.ribbon),
    ink: cssVar(root, '--ink', FALLBACK.ink),
    inside: cssVar(root, '--box-inside-b', FALLBACK.inside),
  }
}

/** Four flat steps give the paper-arcade cel look instead of a smooth ramp. */
function gradientMap(): DataTexture {
  const steps = new Uint8Array([96, 156, 214, 255])
  const texture = new DataTexture(steps, steps.length, 1, RedFormat)
  texture.minFilter = NearestFilter
  texture.magFilter = NearestFilter
  texture.needsUpdate = true
  return texture
}

function buildBow(material: MeshToonMaterial): Group {
  const bow = new Group()
  bow.position.y = 0.85
  const loop = new TorusGeometry(0.17, 0.075, 12, 28)

  const left = new Mesh(loop, material)
  left.scale.set(1, 0.62, 0.7)
  left.position.set(-0.17, 0.03, 0)
  left.rotation.set(0, 0.35, 0.62)

  const right = new Mesh(loop, material)
  right.scale.set(1, 0.62, 0.7)
  right.position.set(0.17, 0.03, 0)
  right.rotation.set(0, -0.35, -0.62)

  const knot = new Mesh(new SphereGeometry(0.1, 20, 14), material)
  knot.scale.set(1, 0.8, 0.8)
  knot.position.y = 0.02

  // Two ribbon tails lying on the lid, angled away from the knot.
  const tail = new BoxGeometry(0.11, 0.02, 0.34)
  const tailLeft = new Mesh(tail, material)
  tailLeft.position.set(-0.14, 0, 0.2)
  tailLeft.rotation.y = 0.5
  const tailRight = new Mesh(tail, material)
  tailRight.position.set(0.14, 0, 0.2)
  tailRight.rotation.y = -0.5

  bow.add(left, right, knot, tailLeft, tailRight)
  return bow
}

/** Soft radial contact shadow drawn once into a canvas texture. */
function buildShadow(): Mesh {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      4,
      size / 2,
      size / 2,
      size / 2,
    )
    grad.addColorStop(0, 'rgba(23, 20, 28, 0.42)')
    grad.addColorStop(0.55, 'rgba(23, 20, 28, 0.2)')
    grad.addColorStop(1, 'rgba(23, 20, 28, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const mesh = new Mesh(
    new PlaneGeometry(3.2, 2),
    new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  // Pulled toward the viewer so the soft edge peeks out under the box.
  mesh.position.set(0, -0.88, 0.5)
  return mesh
}

export function buildGiftBox(palette: BoxPalette): GiftBoxMeshes {
  const ramp = gradientMap()
  const bodyMat = new MeshToonMaterial({
    color: palette.body,
    gradientMap: ramp,
  })
  const lidMat = new MeshToonMaterial({ color: palette.top, gradientMap: ramp })
  const ribbonMat = new MeshToonMaterial({
    color: palette.ribbon,
    gradientMap: ramp,
  })
  const inkMat = new MeshBasicMaterial({
    color: palette.ink,
    side: BackSide,
  })
  const insideMat = new MeshBasicMaterial({ color: palette.inside })

  const gift = new Group()

  // Body: a solid cube plus a dark top that reads as the open box inside.
  const bodyGeo = new RoundedBoxGeometry(SIZE, BODY_HEIGHT, SIZE, 4, 0.07)
  const body = new Mesh(bodyGeo, bodyMat)
  body.position.y = BODY_Y
  const bodyInk = new Mesh(bodyGeo, inkMat)
  bodyInk.position.y = BODY_Y
  bodyInk.scale.setScalar(1.018)
  const inside = new Mesh(
    new BoxGeometry(SIZE - 0.12, 0.04, SIZE - 0.12),
    insideMat,
  )
  inside.position.y = 0.5

  // Ribbon cross on the body: one band front-to-back, one side-to-side.
  const bandA = new Mesh(
    new BoxGeometry(BAND, BODY_HEIGHT + 0.03, SIZE + 0.02),
    ribbonMat,
  )
  bandA.position.y = BODY_Y
  const bandB = new Mesh(
    new BoxGeometry(SIZE + 0.02, BODY_HEIGHT + 0.02, BAND),
    ribbonMat,
  )
  bandB.position.y = BODY_Y
  gift.add(body, bodyInk, inside, bandA, bandB)

  // Lid: its own group so it can spring off with the bow attached.
  const lid = new Group()
  const lidGeo = new RoundedBoxGeometry(LID_WIDTH, LID_HEIGHT, LID_WIDTH, 4, 0.07)
  const lidMesh = new Mesh(lidGeo, lidMat)
  lidMesh.position.y = LID_Y
  const lidInk = new Mesh(lidGeo, inkMat)
  lidInk.position.y = LID_Y
  lidInk.scale.setScalar(1.018)
  const lidBandA = new Mesh(
    new BoxGeometry(BAND, LID_HEIGHT + 0.02, LID_WIDTH + 0.02),
    ribbonMat,
  )
  lidBandA.position.y = LID_Y
  const lidBandB = new Mesh(
    new BoxGeometry(LID_WIDTH + 0.02, LID_HEIGHT + 0.02, BAND),
    ribbonMat,
  )
  lidBandB.position.y = LID_Y
  lid.add(lidMesh, lidInk, lidBandA, lidBandB, buildBow(ribbonMat))
  gift.add(lid)

  return { gift, lid, shadow: buildShadow() }
}
