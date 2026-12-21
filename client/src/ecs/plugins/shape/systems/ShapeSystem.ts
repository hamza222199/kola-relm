import { CanvasTexture, type Material, Mesh, MeshStandardMaterial, RepeatWrapping, sRGBEncoding, type Texture } from "three"

import { isBrowser } from "~/utils/isBrowser"

import { type Entity, System, Not, Modified, Groups } from "~/ecs/base"
import { Object3DRef } from "~/ecs/plugins/core"

import { Shape3, ShapeMesh, ShapeTexture, ShapeAssetLoaded } from "../components"
import { shapeParamsToGeometry, toShapeParams } from "~/ecs/shared/createShape"
import { TEXTURE_PER_WORLD_UNIT } from "~/config/constants"

export class ShapeSystem extends System {
  active = isBrowser()

  // Must be after AssetSystem
  order = Groups.Initialization + 10

  static queries = {
    modified: [Modified(Shape3)],

    added: [Shape3, Object3DRef, Not(ShapeMesh)],
    addedAsset: [Shape3, ShapeMesh, ShapeAssetLoaded, Not(ShapeTexture)],

    removedMesh: [Not(Shape3), ShapeMesh],
    removedTexture: [Not(Shape3), ShapeTexture],
  }

  update() {
    this.queries.modified.forEach((entity) => {
      this.remove(entity)
      this.removeTexture(entity)
    })

    this.queries.added.forEach((entity) => {
      this.build(entity)
    })

    this.queries.addedAsset.forEach((entity) => {
      this.buildTexture(entity)
    })

    this.queries.removedMesh.forEach((entity) => {
      this.remove(entity)
    })
    this.queries.removedTexture.forEach((entity) => {
      this.removeTexture(entity)
    })
  }

  build(entity: Entity) {
    const shape: Shape3 = entity.get(Shape3)

    const material = new MeshStandardMaterial({
      color: shape.color,
      roughness: shape.roughness,
      metalness: shape.metalness,
      emissive: shape.emissive,
    })
    // KOLA: procedural detailed grass / stone so the world reads rich
    // without downloading heavy textures (fast full-map load on phones).
    const procedural = proceduralTexture(entity.name)
    if (procedural) {
      material.map = procedural
      material.color.set("#ffffff")
      material.roughness = 1
    }
    const mesh = this.makeMesh(shape, material)
    entity.add(ShapeMesh, { value: mesh })

    // Final step, attach the mesh to the entity's object3d container
    this.attach(entity)
  }

  remove(entity: Entity) {
    this.detach(entity)

    const mesh: ShapeMesh = entity.get(ShapeMesh)

    if (mesh) {
      mesh.value.geometry?.dispose()
      entity.remove(ShapeMesh)
    }
  }

  buildTexture(entity: Entity) {
    const spec: Shape3 = entity.get(Shape3)
    const texture: Texture = entity.get(ShapeAssetLoaded).value
    const mesh: ShapeMesh = entity.get(ShapeMesh)

    if (!texture) {
      console.error("Can't build texture; texture is null", entity.id, spec.asset.url)
      return
    }
    ;(mesh.value.material as MeshStandardMaterial).map = texture

    if (spec.fixedTexture) {
      const tw = texture.image.naturalWidth
      const th = texture.image.naturalHeight

      let w, h
      if (spec.kind === "BOX") {
        w = spec.size.x
        h = spec.size.z
      } else {
        w = spec.size.x // radius
        h = spec.size.x // radius
      }

      const repeatX = (spec.textureScale * w) / (tw / TEXTURE_PER_WORLD_UNIT)
      const repeatY = (spec.textureScale * h) / (th / TEXTURE_PER_WORLD_UNIT)

      texture.repeat.set(repeatX, repeatY)

      // center it
      texture.offset.set(-((repeatX - 1) / 2), -((repeatY - 1) / 2))
    } else {
      texture.repeat.set(spec.textureScale, spec.textureScale)
    }
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping

    texture.rotation = (spec.textureRotate / 180) * Math.PI

    entity.add(ShapeTexture)
  }

  removeTexture(entity: Entity) {
    const mesh: ShapeMesh = entity.get(ShapeMesh)
    if (mesh) {
      ;(mesh.value.material as MeshStandardMaterial).map = null
    }

    entity.maybeRemove(ShapeTexture)
  }

  attach(entity: Entity) {
    const object3dref: Object3DRef = entity.get(Object3DRef)

    // Attach shape mesh to container object3d
    const mesh: ShapeMesh = entity.get(ShapeMesh)
    object3dref.value.add(mesh.value)

    // Notify dependencies, e.g. BoundingBox, that object3d has changed
    object3dref.modified()
  }

  detach(entity: Entity) {
    // Detach shape mesh from container object3d
    const mesh: ShapeMesh = entity.get(ShapeMesh)
    mesh?.value.removeFromParent()

    // Notify dependencies, (e.g. collider), that object3d has changed
    const object3dref: Object3DRef = entity.get(Object3DRef)
    object3dref?.modified()
  }

  makeMesh(shape: Shape3, material: Material) {
    const geometry = shapeParamsToGeometry(toShapeParams(shape.kind, shape.size, shape.detail))

    const mesh = new Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true

    return mesh
  }
}


const proceduralCache = new Map<string, Texture>()
function proceduralTexture(name: string): Texture | null {
  if (name !== "Ground" && name !== "Plaza") return null
  if (proceduralCache.has(name)) return proceduralCache.get(name)
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d")
  if (name === "Ground") {
    ctx.fillStyle = "#4c8a3f"; ctx.fillRect(0, 0, size, size)
    const greens = ["#57a047", "#3f7d34", "#6cb354", "#478c3c", "#7cc465", "#356e2c"]
    for (let i = 0; i < 9000; i++) {
      ctx.strokeStyle = greens[(Math.random() * greens.length) | 0]
      ctx.lineWidth = 1.4
      const x = Math.random() * size, y = Math.random() * size, h = 4 + Math.random() * 7
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() * 3 - 1.5), y - h); ctx.stroke()
    }
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? "#8fd07a" : "#2f6428"
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2)
    }
  } else {
    ctx.fillStyle = "#c9b489"; ctx.fillRect(0, 0, size, size)
    const tile = 64
    for (let y = 0; y < size / tile; y++) for (let x = 0; x < size / tile; x++) {
      ctx.fillStyle = ["#d3bf96", "#c2ab7d", "#cdb488"][(x + y) % 3]
      ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4)
      for (let i = 0; i < 140; i++) {
        ctx.fillStyle = Math.random() < 0.5 ? "#b89f72" : "#e2d0a6"
        ctx.fillRect(x * tile + Math.random() * tile, y * tile + Math.random() * tile, 2, 2)
      }
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(name === "Ground" ? 60 : 10, name === "Ground" ? 60 : 10)
  texture.anisotropy = 4
  texture.encoding = sRGBEncoding
  proceduralCache.set(name, texture)
  return texture
}
