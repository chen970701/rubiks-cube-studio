/**
 * 魔方 3D 模型：构建 cubie 网格，并从逻辑状态同步位置与朝向。
 *
 * 资源策略：
 *  - 所有 cubie 共用一份 BoxGeometry，所有贴纸共用一份 ShapeGeometry
 *  - 7 种材质（6 种贴纸色 + 机身）在整个模型生命周期内复用
 *  - dispose() 时统一释放，避免内存泄漏
 */
import * as THREE from 'three';
import { FACE_COLORS, STICKER_BORDER_COLOR } from '../cube-engine/core/faces';
import type { CubeSize, CubeState, Face, Vec3i } from '../cube-engine/types';
import { CUBIE_SPACING, layoutFromState } from './CubieLayout';

const BODY_RATIO = 0.98;
const STICKER_RATIO = 0.86;
const STICKER_CORNER = 0.14;
const STICKER_OFFSET = 0.491;

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

export class CubeModel {
  readonly root = new THREE.Group();
  readonly pivot = new THREE.Group();

  private readonly cubies = new Map<number, THREE.Group>();
  private readonly bodyGeometry: THREE.BoxGeometry;
  private readonly stickerGeometry: THREE.ShapeGeometry;
  private readonly bodyMaterial: THREE.MeshStandardMaterial;
  private readonly stickerMaterials: Record<Face, THREE.MeshStandardMaterial>;
  private readonly size: CubeSize;

  constructor(size: CubeSize) {
    this.size = size;
    this.root.name = 'cube-root';
    this.pivot.name = 'cube-pivot';
    this.root.add(this.pivot);

    const s = CUBIE_SPACING;
    this.bodyGeometry = new THREE.BoxGeometry(s * BODY_RATIO, s * BODY_RATIO, s * BODY_RATIO);
    this.stickerGeometry = new THREE.ShapeGeometry(
      roundedRectShape(s * STICKER_RATIO, s * STICKER_RATIO, s * STICKER_CORNER),
      6,
    );

    this.bodyMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(STICKER_BORDER_COLOR),
      roughness: 0.55,
      metalness: 0.1,
    });

    this.stickerMaterials = {} as Record<Face, THREE.MeshStandardMaterial>;
    (Object.keys(FACE_COLORS) as Face[]).forEach((face) => {
      this.stickerMaterials[face] = new THREE.MeshStandardMaterial({
        color: new THREE.Color(FACE_COLORS[face]),
        roughness: 0.35,
        metalness: 0.05,
      });
    });
  }

  get cubieCount(): number {
    return this.cubies.size;
  }

  /** 由逻辑状态创建全部 cubie 网格（仅首次调用） */
  build(state: CubeState): void {
    this.clearCubies();
    const data = layoutFromState(state);
    for (const item of data) {
      const group = new THREE.Group();
      group.name = `cubie-${item.id}`;
      group.userData.cubieId = item.id;

      const body = new THREE.Mesh(this.bodyGeometry, this.bodyMaterial);
      body.userData.cubieId = item.id;
      group.add(body);

      for (const sticker of item.stickers) {
        const mesh = new THREE.Mesh(this.stickerGeometry, this.stickerMaterials[sticker.face]);
        mesh.userData.cubieId = item.id;
        mesh.userData.localNormal = sticker.localNormal;
        mesh.position.set(
          sticker.localNormal[0] * STICKER_OFFSET,
          sticker.localNormal[1] * STICKER_OFFSET,
          sticker.localNormal[2] * STICKER_OFFSET,
        );
        mesh.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          new THREE.Vector3(...sticker.localNormal),
        );
        group.add(mesh);
      }

      this.cubies.set(item.id, group);
      this.root.add(group);
    }
    this.sync(state);
  }

  /**
   * 把所有 cubie 的位置与朝向对齐到逻辑状态。
   * 动画结束后调用本方法，彻底消除浮点误差与状态漂移。
   */
  sync(state: CubeState): void {
    if (state.size !== this.size) {
      throw new Error(`模型规格 ${this.size} 与状态规格 ${state.size} 不一致`);
    }
    const data = layoutFromState(state);
    const m = new THREE.Matrix4();
    for (const item of data) {
      const group = this.cubies.get(item.id);
      if (!group) continue;
      group.position.set(item.position[0], item.position[1], item.position[2]);
      const r = item.rotation;
      m.set(
        r[0], r[1], r[2], 0,
        r[3], r[4], r[5], 0,
        r[6], r[7], r[8], 0,
        0, 0, 0, 1,
      );
      group.quaternion.setFromRotationMatrix(m);
      group.scale.set(1, 1, 1);
    }
  }

  /** 把指定 cubie 挂到旋转枢轴上（动画开始时调用） */
  attachToPivot(ids: readonly number[]): void {
    for (const id of ids) {
      const group = this.cubies.get(id);
      if (group) this.pivot.add(group);
    }
  }

  /** 把所有 cubie 从枢轴移回根节点（动画结束时调用） */
  detachAllFromPivot(): void {
    for (const group of this.cubies.values()) {
      if (group.parent !== this.root) this.root.add(group);
    }
  }

  /** 所有可被射线检测的网格 */
  raycastTargets(): THREE.Object3D[] {
    const targets: THREE.Object3D[] = [];
    for (const group of this.cubies.values()) {
      targets.push(...group.children);
    }
    return targets;
  }

  /** 读取 cubie 当前的整数网格坐标（由世界坐标反推，用于调试与测试） */
  debugGridPosition(id: number): Vec3i | null {
    const group = this.cubies.get(id);
    if (!group) return null;
    const c = (this.size - 1) / 2;
    const p = group.position;
    return [
      Math.round(p.x / CUBIE_SPACING + c),
      Math.round(p.y / CUBIE_SPACING + c),
      Math.round(p.z / CUBIE_SPACING + c),
    ];
  }

  private clearCubies(): void {
    for (const group of this.cubies.values()) {
      group.removeFromParent();
    }
    this.cubies.clear();
  }

  /** 释放所有 GPU 资源 */
  dispose(): void {
    this.clearCubies();
    this.bodyGeometry.dispose();
    this.stickerGeometry.dispose();
    this.bodyMaterial.dispose();
    for (const mat of Object.values(this.stickerMaterials)) mat.dispose();
  }
}
