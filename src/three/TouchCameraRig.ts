/**
 * 触摸相机手势：环绕、缩放、平移。
 *
 * 为什么不用 OrbitControls 处理触摸：
 *  - OrbitControls 无法在「第一根手指已经落在魔方上」之后再接管成双指手势；
 *  - 我们需要在双指出现时保证绝不触发转面，这要求自己掌握完整的指针状态。
 *
 * 因此触摸指针完全由 CubeInteraction 接管，并在这里直接改写相机，
 * 再调用 controls.update() 让 OrbitControls 的一致性约束（距离上下限、
 * 目标点范围）继续生效。鼠标路径仍然由 OrbitControls 处理，二者互不干扰。
 */
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clampDistance, orbitAngles, panOffsets } from './gesture';

const EPS = 0.000001;

export class TouchCameraRig {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly spherical = new THREE.Spherical();
  private readonly offset = new THREE.Vector3();
  private readonly axisX = new THREE.Vector3();
  private readonly axisY = new THREE.Vector3();
  private readonly delta = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    this.camera = camera;
    this.controls = controls;
  }

  /** 相机到目标点的当前距离 */
  get distance(): number {
    return this.camera.position.distanceTo(this.controls.target);
  }

  /** 单指拖动：绕目标点环绕 */
  orbit(dx: number, dy: number, viewportHeight: number, rotateSpeed = 1): void {
    const { theta, phi } = orbitAngles(dx, dy, viewportHeight, rotateSpeed);
    this.offset.copy(this.camera.position).sub(this.controls.target);
    this.spherical.setFromVector3(this.offset);
    this.spherical.theta += theta;
    this.spherical.phi = Math.min(Math.PI - EPS, Math.max(EPS, this.spherical.phi + phi));
    this.spherical.radius = this.clampRadius(this.spherical.radius);
    this.spherical.makeSafe();
    this.offset.setFromSpherical(this.spherical);
    this.camera.position.copy(this.controls.target).add(this.offset);
    this.camera.lookAt(this.controls.target);
    this.controls.update();
  }

  /** 双指捏合：scale > 1 拉近，scale < 1 拉远 */
  zoom(scale: number): void {
    if (scale === 1) return;
    this.offset.copy(this.camera.position).sub(this.controls.target);
    const length = this.offset.length();
    if (length < EPS) return;
    this.offset.setLength(this.clampRadius(length / scale));
    this.camera.position.copy(this.controls.target).add(this.offset);
    this.camera.lookAt(this.controls.target);
    this.controls.update();
  }

  /** 双指平移：沿相机的右 / 上方向移动观察位置 */
  pan(dx: number, dy: number, viewportHeight: number, panSpeed = 1): void {
    if (dx === 0 && dy === 0) return;
    const { right, up } = panOffsets(dx, dy, viewportHeight, this.camera.fov, this.distance, panSpeed);
    this.camera.updateMatrix();
    this.axisX.setFromMatrixColumn(this.camera.matrix, 0);
    this.axisY.setFromMatrixColumn(this.camera.matrix, 1);
    this.delta
      .set(0, 0, 0)
      .addScaledVector(this.axisX, right)
      .addScaledVector(this.axisY, up);
    this.controls.target.add(this.delta);
    this.camera.position.add(this.delta);
    // update() 会把 target 限制在 maxTargetRadius 之内，避免把魔方拖出画面
    this.controls.update();
  }

  private clampRadius(radius: number): number {
    return clampDistance(radius, this.controls.minDistance, this.controls.maxDistance);
  }
}
