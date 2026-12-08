/**
 * 触摸手势层测试：手势数学、触摸相机、拖拽阈值。
 *
 * 这些都是纯逻辑（不依赖 WebGL / DOM），可以在 Node 中直接验证。
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  MOUSE_TURN_THRESHOLD_PX,
  TOUCH_TURN_THRESHOLD_PX,
  clampDistance,
  isDoubleTap,
  isTap,
  minScoreFor,
  orbitAngles,
  panOffsets,
  pinchScale,
  turnThresholdFor,
  twoFingerMetrics,
} from '../src/three/gesture';
import { TouchCameraRig } from '../src/three/TouchCameraRig';
import { resolveDragToMove } from '../src/three/dragResolver';
import type { Vec3i } from '../src/cube-engine/types';

/** 只实现 TouchCameraRig 用到的那几个成员的假 OrbitControls */
function fakeControls(distance: number) {
  const target = new THREE.Vector3(0, 0, 0);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, distance);
  camera.lookAt(target);
  const controls = {
    target,
    minDistance: 3,
    maxDistance: 20,
    maxTargetRadius: 5,
    update: () => true,
  } as unknown as OrbitControls;
  return { camera, controls };
}

describe('手势阈值', () => {
  it('触摸的转动阈值比鼠标更宽松', () => {
    expect(turnThresholdFor('touch')).toBe(TOUCH_TURN_THRESHOLD_PX);
    expect(turnThresholdFor('mouse')).toBe(MOUSE_TURN_THRESHOLD_PX);
    expect(turnThresholdFor('pen')).toBe(MOUSE_TURN_THRESHOLD_PX);
    expect(TOUCH_TURN_THRESHOLD_PX).toBeGreaterThan(MOUSE_TURN_THRESHOLD_PX);
  });

  it('触摸要求的方向匹配度更严格', () => {
    expect(minScoreFor('touch')).toBeGreaterThan(minScoreFor('mouse'));
  });

  it('拖拽解析支持自定义阈值与匹配度', () => {
    const project = (dir: Vec3i) => ({ x: dir[0] * 100, y: -dir[1] * 100 });
    const base = {
      cubiePos: [2, 2, 2] as Vec3i,
      normal: [0, 1, 0] as Vec3i,
      project,
      size: 3 as const,
    };

    // 10px：鼠标会执行，触摸不会
    expect(resolveDragToMove({ ...base, screenDelta: { x: 10, y: 0 } }).ok).toBe(true);
    expect(
      resolveDragToMove({
        ...base,
        screenDelta: { x: 10, y: 0 },
        thresholdPx: TOUCH_TURN_THRESHOLD_PX,
      }),
    ).toEqual({ ok: false, reason: 'too-short' });

    // 20px：触摸也执行
    expect(
      resolveDragToMove({
        ...base,
        screenDelta: { x: 20, y: 0 },
        thresholdPx: TOUCH_TURN_THRESHOLD_PX,
        minScore: minScoreFor('touch'),
      }).ok,
    ).toBe(true);
  });

  it('方向不明确时触摸手势拒绝执行', () => {
    const project = (dir: Vec3i) => ({ x: dir[0] * 100, y: -dir[1] * 100 });
    // 命中 U 面（法线 +Y），切向为 ±X 与 ±Z；这里让两个切向在屏幕上完全重合
    const result = resolveDragToMove({
      cubiePos: [2, 2, 2],
      normal: [0, 1, 0],
      screenDelta: { x: 30, y: -30 },
      project,
      size: 3,
      thresholdPx: TOUCH_TURN_THRESHOLD_PX,
      minScore: 0.95,
    });
    expect(result.ok).toBe(false);
  });
});

describe('双指度量与捏合', () => {
  it('中心点与间距计算正确', () => {
    const m = twoFingerMetrics({ x: 0, y: 0 }, { x: 100, y: 0 });
    expect(m.distance).toBeCloseTo(100);
    expect(m.center).toEqual({ x: 50, y: 0 });
  });

  it('张开拉近、捏合拉远', () => {
    expect(pinchScale(100, 200)).toBeCloseTo(2);
    expect(pinchScale(200, 100)).toBeCloseTo(0.5);
  });

  it('两指几乎重合或单帧变化过大时放弃这一帧', () => {
    expect(pinchScale(0, 200)).toBe(1);
    expect(pinchScale(100, 0)).toBe(1);
    expect(pinchScale(100, 1000)).toBe(1);
    expect(pinchScale(1000, 100)).toBe(1);
  });

  it('相机距离被限制在上下限内', () => {
    expect(clampDistance(1, 3, 20)).toBe(3);
    expect(clampDistance(50, 3, 20)).toBe(20);
    expect(clampDistance(10, 3, 20)).toBe(10);
    expect(clampDistance(Number.NaN, 3, 20)).toBe(3);
  });
});

describe('环绕与平移换算', () => {
  it('环绕角度只与视口高度有关', () => {
    const a = orbitAngles(100, 0, 400);
    const b = orbitAngles(100, 0, 800);
    expect(a.theta).toBeCloseTo((-2 * Math.PI * 100) / 400);
    expect(a.theta).toBeCloseTo(b.theta * 2);
    expect(a.phi).toBeCloseTo(0);
  });

  it('平移量与 OrbitControls 的公式一致', () => {
    const fov = 38;
    const distance = 10;
    const height = 400;
    const { right, up } = panOffsets(50, -20, height, fov, distance);
    const targetDistance = distance * Math.tan(((fov / 2) * Math.PI) / 180);
    expect(right).toBeCloseTo((-2 * 50 * targetDistance) / height);
    expect(up).toBeCloseTo((2 * -20 * targetDistance) / height);
  });
});

describe('点击与双击', () => {
  it('位移过大或按住过久都不算点击', () => {
    expect(isTap(2, 100)).toBe(true);
    expect(isTap(40, 100)).toBe(false);
    expect(isTap(2, 900)).toBe(false);
  });

  it('短时间内位置相近的两次点击算双击', () => {
    const first = { time: 1000, x: 100, y: 100 };
    expect(isDoubleTap(null, first)).toBe(false);
    expect(isDoubleTap(first, { time: 1200, x: 110, y: 105 })).toBe(true);
    expect(isDoubleTap(first, { time: 2000, x: 100, y: 100 })).toBe(false);
    expect(isDoubleTap(first, { time: 1100, x: 300, y: 300 })).toBe(false);
  });
});

describe('触摸相机', () => {
  it('环绕不会改变相机到目标点的距离', () => {
    const { camera, controls } = fakeControls(10);
    const rig = new TouchCameraRig(camera, controls);
    rig.orbit(120, 40, 400);
    expect(camera.position.distanceTo(controls.target)).toBeCloseTo(10, 6);
    // 位置确实改变了
    expect(Math.abs(camera.position.x) + Math.abs(camera.position.y)).toBeGreaterThan(0.1);
  });

  it('捏合缩放受最小 / 最大距离约束', () => {
    const { camera, controls } = fakeControls(10);
    const rig = new TouchCameraRig(camera, controls);
    rig.zoom(2);
    expect(camera.position.distanceTo(controls.target)).toBeCloseTo(5, 6);
    rig.zoom(100); // 远超下限
    expect(camera.position.distanceTo(controls.target)).toBeCloseTo(controls.minDistance, 6);
    rig.zoom(0.001); // 远超上限
    expect(camera.position.distanceTo(controls.target)).toBeCloseTo(controls.maxDistance, 6);
  });

  it('平移同时移动相机与目标点，观察距离不变', () => {
    const { camera, controls } = fakeControls(10);
    const rig = new TouchCameraRig(camera, controls);
    const before = controls.target.clone();
    rig.pan(80, -40, 400);
    expect(controls.target.distanceTo(before)).toBeGreaterThan(0.1);
    expect(camera.position.distanceTo(controls.target)).toBeCloseTo(10, 6);
  });

  it('缩放系数为 1 时不产生任何变化', () => {
    const { camera, controls } = fakeControls(10);
    const rig = new TouchCameraRig(camera, controls);
    const before = camera.position.clone();
    rig.zoom(1);
    expect(camera.position.distanceTo(before)).toBe(0);
  });
});
