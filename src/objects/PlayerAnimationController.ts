import { damp } from '../physics/MathPhysics';

export type PlayerAnimationState =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'fall'
  | 'land'
  | 'inspect'
  | 'interact';

export interface PlayerPose {
  state: PlayerAnimationState;
  torsoBob: number;
  torsoLean: number;
  headTilt: number;
  squashY: number;
  frontArmAngle: number;
  frontForearmBend: number;
  backArmAngle: number;
  backForearmBend: number;
  frontLegAngle: number;
  frontKneeBend: number;
  backLegAngle: number;
  backKneeBend: number;
  apronSway: number;
  breathScale: number;
}

export interface AnimationInputs {
  vx: number;
  vy: number;
  grounded: boolean;
  justLanded: boolean;
  reducedMotion: boolean;
}

export class PlayerAnimationController {
  private state: PlayerAnimationState = 'idle';
  private stridePhase = 0;
  private idleTime = 0;
  private landTimer = 0;
  private actionTimer = 0;
  private activeAction: 'inspect' | 'interact' | null = null;
  private prevStrideSign = 1;

  private pose: PlayerPose = {
    state: 'idle',
    torsoBob: 0,
    torsoLean: 0,
    headTilt: 0,
    squashY: 1,
    frontArmAngle: 0.08,
    frontForearmBend: -0.25,
    backArmAngle: -0.06,
    backForearmBend: -0.2,
    frontLegAngle: 0.04,
    frontKneeBend: 0.05,
    backLegAngle: -0.04,
    backKneeBend: 0.05,
    apronSway: 0,
    breathScale: 1,
  };

  public reset(): void {
    this.state = 'idle';
    this.stridePhase = 0;
    this.idleTime = 0;
    this.landTimer = 0;
    this.actionTimer = 0;
    this.activeAction = null;
    this.prevStrideSign = 1;
    this.pose.torsoBob = 0;
    this.pose.torsoLean = 0;
    this.pose.headTilt = 0;
    this.pose.squashY = 1;
    this.pose.frontArmAngle = 0.08;
    this.pose.frontForearmBend = -0.25;
    this.pose.backArmAngle = -0.06;
    this.pose.backForearmBend = -0.2;
    this.pose.frontLegAngle = 0.04;
    this.pose.frontKneeBend = 0.05;
    this.pose.backLegAngle = -0.04;
    this.pose.backKneeBend = 0.05;
    this.pose.apronSway = 0;
    this.pose.breathScale = 1;
  }

  public triggerInspect(): void {
    this.activeAction = 'inspect';
    this.actionTimer = 0.62;
  }

  public triggerInteract(): void {
    this.activeAction = 'interact';
    this.actionTimer = 0.42;
  }

  public getState(): PlayerAnimationState {
    return this.state;
  }

  public getPose(): PlayerPose {
    return this.pose;
  }

  public update(
    dt: number,
    inputs: AnimationInputs,
    onFootstep?: () => void,
  ): PlayerAnimationState {
    const { vx, vy, grounded, justLanded, reducedMotion } = inputs;
    this.idleTime += dt;

    if (justLanded) {
      this.landTimer = 0.16;
    } else if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - dt);
    }

    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      if (this.actionTimer === 0) {
        this.activeAction = null;
      }
    }

    // Cancel prolonged inspect/interact if the player begins walking briskly or leaps
    const absVx = Math.abs(vx);
    if (!grounded || absVx > 45) {
      if (this.activeAction === 'inspect') {
        this.activeAction = null;
        this.actionTimer = 0;
      }
    }

    if (!grounded) {
      this.state = vy < -25 ? 'jump' : 'fall';
    } else if (this.activeAction) {
      this.state = this.activeAction;
    } else if (this.landTimer > 0 && absVx < 95) {
      this.state = 'land';
    } else if (absVx > 16) {
      this.state = 'walk';
    } else {
      this.state = 'idle';
    }

    // Target pose values per state
    let targetBob = 0;
    let targetLean = 0;
    let targetHeadTilt = 0;
    let targetSquash = 1;
    let targetFrontArm = 0.06;
    let targetFrontForearm = -0.22;
    let targetBackArm = -0.06;
    let targetBackForearm = -0.18;
    let targetFrontLeg = 0.04;
    let targetFrontKnee = 0.04;
    let targetBackLeg = -0.04;
    let targetBackKnee = 0.04;
    let targetApronSway = 0;
    let targetBreath = 1;

    const motionAmp = reducedMotion ? 0.25 : 1;

    switch (this.state) {
      case 'idle': {
        const breath = Math.sin(this.idleTime * 2.1);
        targetBob = breath * 1.4 * motionAmp;
        targetBreath = 1 + breath * 0.025 * motionAmp;
        targetFrontArm = 0.08 + Math.sin(this.idleTime * 1.6) * 0.05 * motionAmp;
        targetFrontForearm = -0.28 + Math.cos(this.idleTime * 1.6) * 0.04 * motionAmp;
        targetBackArm = -0.06 - Math.sin(this.idleTime * 1.6) * 0.04 * motionAmp;
        targetBackForearm = -0.2;
        targetHeadTilt = Math.sin(this.idleTime * 0.9) * 0.025 * motionAmp;
        targetApronSway = Math.sin(this.idleTime * 1.4) * 0.02 * motionAmp;
        break;
      }
      case 'walk': {
        this.stridePhase += absVx * dt * 0.046;
        const swing = Math.sin(this.stridePhase);
        const stepSign = swing >= 0 ? 1 : -1;
        if (stepSign !== this.prevStrideSign) {
          this.prevStrideSign = stepSign;
          onFootstep?.();
        }
        const strideRatio = Math.min(1, absVx / 260);
        targetBob = -Math.abs(swing) * 4.2 * strideRatio * motionAmp;
        targetLean = 0.09 * strideRatio;
        targetHeadTilt = -0.03 * strideRatio;
        targetFrontLeg = swing * 0.56 * strideRatio;
        targetBackLeg = -swing * 0.56 * strideRatio;
        targetFrontKnee = Math.max(0.05, -swing * 0.42 * strideRatio);
        targetBackKnee = Math.max(0.05, swing * 0.42 * strideRatio);
        targetFrontArm = -swing * 0.48 * strideRatio;
        targetBackArm = swing * 0.44 * strideRatio;
        targetFrontForearm = -0.45;
        targetBackForearm = -0.35;
        targetApronSway = -0.14 * strideRatio + Math.cos(this.stridePhase * 2) * 0.04 * motionAmp;
        break;
      }
      case 'jump': {
        targetSquash = 1.05;
        targetLean = 0.06;
        targetHeadTilt = -0.06;
        targetFrontArm = -0.58;
        targetFrontForearm = -0.62;
        targetBackArm = 0.34;
        targetBackForearm = -0.35;
        targetFrontLeg = 0.34;
        targetFrontKnee = 0.68;
        targetBackLeg = -0.26;
        targetBackKnee = 0.22;
        targetApronSway = -0.22;
        break;
      }
      case 'fall': {
        targetLean = 0.03;
        targetHeadTilt = 0.06;
        targetFrontArm = -0.42;
        targetFrontForearm = -0.45;
        targetBackArm = -0.3;
        targetBackForearm = -0.4;
        targetFrontLeg = 0.16;
        targetFrontKnee = 0.38;
        targetBackLeg = -0.18;
        targetBackKnee = 0.44;
        targetApronSway = -0.28;
        break;
      }
      case 'land': {
        const landStrength = this.landTimer / 0.16;
        targetSquash = 1 - 0.09 * landStrength;
        targetBob = 6 * landStrength;
        targetLean = 0.12 * landStrength;
        targetFrontArm = 0.28 * landStrength;
        targetFrontForearm = -0.55;
        targetBackArm = -0.24 * landStrength;
        targetFrontLeg = 0.22;
        targetFrontKnee = 0.55;
        targetBackLeg = -0.18;
        targetBackKnee = 0.55;
        targetApronSway = 0.1 * landStrength;
        break;
      }
      case 'inspect': {
        const pulse = Math.sin((1 - this.actionTimer / 0.62) * Math.PI);
        targetLean = 0.11 * pulse;
        targetHeadTilt = 0.09 * pulse;
        targetFrontArm = -0.82 * pulse;
        targetFrontForearm = -0.52 * pulse;
        targetBackArm = 0.14;
        targetBackForearm = -0.3;
        targetApronSway = 0.04;
        break;
      }
      case 'interact': {
        const t = 1 - this.actionTimer / 0.42;
        const thrust = Math.sin(t * Math.PI);
        targetLean = 0.16 * thrust;
        targetBob = 2.5 * thrust;
        targetFrontArm = -1.08 * thrust;
        targetFrontForearm = -0.22;
        targetBackArm = -0.22 * thrust;
        targetBackForearm = -0.45;
        targetApronSway = -0.08 * thrust;
        break;
      }
    }

    const blendSpeed = this.state === 'land' || this.state === 'interact' ? 22 : 14;
    this.pose.state = this.state;
    this.pose.torsoBob = damp(this.pose.torsoBob, targetBob, blendSpeed, dt);
    this.pose.torsoLean = damp(this.pose.torsoLean, targetLean, blendSpeed, dt);
    this.pose.headTilt = damp(this.pose.headTilt, targetHeadTilt, blendSpeed, dt);
    this.pose.squashY = damp(this.pose.squashY, targetSquash, blendSpeed, dt);
    this.pose.frontArmAngle = damp(this.pose.frontArmAngle, targetFrontArm, blendSpeed, dt);
    this.pose.frontForearmBend = damp(this.pose.frontForearmBend, targetFrontForearm, blendSpeed, dt);
    this.pose.backArmAngle = damp(this.pose.backArmAngle, targetBackArm, blendSpeed, dt);
    this.pose.backForearmBend = damp(this.pose.backForearmBend, targetBackForearm, blendSpeed, dt);
    this.pose.frontLegAngle = damp(this.pose.frontLegAngle, targetFrontLeg, blendSpeed, dt);
    this.pose.frontKneeBend = damp(this.pose.frontKneeBend, targetFrontKnee, blendSpeed, dt);
    this.pose.backLegAngle = damp(this.pose.backLegAngle, targetBackLeg, blendSpeed, dt);
    this.pose.backKneeBend = damp(this.pose.backKneeBend, targetBackKnee, blendSpeed, dt);
    this.pose.apronSway = damp(this.pose.apronSway, targetApronSway, blendSpeed, dt);
    this.pose.breathScale = damp(this.pose.breathScale, targetBreath, 10, dt);

    return this.state;
  }
}
