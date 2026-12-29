// Skeleton kanonik 21 tulang: pose-T, orientasi istirahat identitas, menghadap +Z, kiri = +X.
import { T } from './lib.mjs';
export const BONES = ['hips','spine','chest','upper','neck','head','jaw','lClav','lArm','lFore','lHand','rClav','rArm','rFore','rHand','lThigh','lCalf','lFoot','rThigh','rCalf','rFoot'];
export const PARENT = [-1,0,1,2,3,4,5,3,7,8,9,3,11,12,13,0,15,16,0,18,19];
const B = Object.fromEntries(BONES.map((b, i) => [b, i]));
const E = s => new RegExp('(^|[ :_])' + s + '(_\\d+)?$');
export const RIGS = {
  rb: { hips: /Pelvis$/, spine: /Bip01 Spine$/, chest: /Spine1$/, upper: /Spine2$/, neck: /Neck$/, head: /Bip01 Head$/, jaw: /MJaw$/, lClav: /L Clavicle$/, lArm: /L UpperArm$/, lFore: /L Forearm$/, lHand: /L Hand$/, rClav: /R Clavicle$/, rArm: /R UpperArm$/, rFore: /R Forearm$/, rHand: /R Hand$/, lThigh: /L Thigh$/, lCalf: /L Calf$/, lFoot: /L Foot$/, rThigh: /R Thigh$/, rCalf: /R Calf$/, rFoot: /R Foot$/, lTip: /L Finger2$/, rTip: /R Finger2$/ },
  mx: { hips: E('Hips'), spine: E('Spine'), chest: E('Spine1'), upper: E('Spine2'), neck: E('Neck'), head: E('Head'), lClav: E('LeftShoulder'), lArm: E('LeftArm'), lFore: E('LeftForeArm'), lHand: E('LeftHand'), rClav: E('RightShoulder'), rArm: E('RightArm'), rFore: E('RightForeArm'), rHand: E('RightHand'), lThigh: E('LeftUpLeg'), lCalf: E('LeftLeg'), lFoot: E('LeftFoot'), rThigh: E('RightUpLeg'), rCalf: E('RightLeg'), rFoot: E('RightFoot') },
  bh: { hips: /Pelvis_/, spine: /HumanSpine1_/, chest: /HumanSpine2_/, upper: /Ribcage_/, neck: /Neck_/, head: /HumanHead_/, jaw: /HeadJaw_/, lClav: /LArmCollarbone/, lArm: /LArmUpperarm/, lFore: /LArmForearm/, lHand: /LArmPalm/, rClav: /RArmCollarbone/, rArm: /RArmUpperarm/, rFore: /RArmForearm/, rHand: /RArmPalm/, lThigh: /LLegThigh/, lCalf: /LLegCalf/, lFoot: /LLegFoot/, rThigh: /RThigh/, rCalf: /RCalf/, rFoot: /RFoot/, lTip: /LArmDigit31/, rTip: /RArmDigit31/ },
  gh: { hips: /^hips_/, spine: /^spine_/, chest: /^chest_/, neck: /^neck_/, head: /^head_/, jaw: /^jaw_/, lClav: /^L_shoulder/, lArm: /^L_arm/, lFore: /^L_elbow/, lHand: /^L_wrist/, rClav: /^R_shoulder/, rArm: /^R_arm/, rFore: /^R_elbow/, rHand: /^R_wrist/, lThigh: /^L_leg/, lCalf: /^L_knee/, lFoot: /^L_ankle/, rThigh: /^R_leg/, rCalf: /^R_knee/, rFoot: /^R_ankle/, lTip: /^L_middle1/, rTip: /^R_middle1/ },
  st: { hips: /^Hips$/, spine: /^Chest2$/, chest: /^Chest3$/, upper: /^Chest4$/, neck: /^Neck$/, head: /^Head$/, lClav: /^LeftCollar$/, lArm: /^LeftShoulder$/, lFore: /^LeftElbow$/, lHand: /^LeftWrist$/, rClav: /^RightCollar$/, rArm: /^RightShoulder$/, rFore: /^RightElbow$/, rHand: /^RightWrist$/, lThigh: /^LeftHip$/, lCalf: /^LeftKnee$/, lFoot: /^LeftAnkle$/, rThigh: /^RightHip$/, rCalf: /^RightKnee$/, rFoot: /^RightAnkle$/ },
};
export function mapBones(joints, rig) { // -> {kanonik: node}
  const R = RIGS[rig], m = {}; for (const [k, rx] of Object.entries(R)) { const j = joints.find(j => rx.test(j.getName())); if (j) m[k] = j; } return m;
}
const pq = m => { const p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); m.decompose(p, q, s); return [p, q]; };
// data kanonik dari pose referensi (W = matriks dunia)
export function canon(map, W, height) {
  const P = {}, Q = {}; for (const [k, n] of Object.entries(map)) [P[k], Q[k]] = pq(W.get(n));
  const left = P.lArm.clone().sub(P.rArm).setY(0).normalize(), fwd = new T.Vector3().crossVectors(left, new T.Vector3(0, 1, 0));
  const face = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.atan2(fwd.x, fwd.z));
  const top = P.head.y, foot = Math.min(P.lFoot.y, P.rFoot.y); // skala relatif jarak kaki-kepala
  const G = new T.Matrix4().makeRotationFromQuaternion(face), c = P.hips.clone();
  const fix = v => v.clone().sub(new T.Vector3(c.x, 0, c.z)).applyQuaternion(face);
  for (const k in P) { P[k] = fix(P[k]); Q[k] = face.clone().multiply(Q[k]); }
  if (!P.upper) { P.upper = P.chest.clone().lerp(P.neck, 0.5); Q.upper = Q.chest.clone(); }
  if (!P.jaw) { P.jaw = P.head.clone(); Q.jaw = Q.head.clone(); }
  const A = {}; for (const b of BONES) A[b] = new T.Quaternion();
  const sw = (d, t, pre) => { const v = d.clone().normalize(); if (pre) v.applyQuaternion(pre); return new T.Quaternion().setFromUnitVectors(v, t).multiply(pre || new T.Quaternion()); };
  for (const s of ['l', 'r']) {
    const X = new T.Vector3(s === 'l' ? 1 : -1, 0, 0), D = new T.Vector3(0, -1, 0), d = (a, b) => P[b].clone().sub(P[a]);
    A[s + 'Arm'] = sw(d(s + 'Arm', s + 'Fore'), X); A[s + 'Fore'] = sw(d(s + 'Fore', s + 'Hand'), X, A[s + 'Arm']);
    A[s + 'Hand'] = P[s + 'Tip'] ? sw(d(s + 'Hand', s + 'Tip'), X, A[s + 'Fore']) : A[s + 'Fore'].clone();
    A[s + 'Thigh'] = sw(d(s + 'Thigh', s + 'Calf'), D); A[s + 'Calf'] = sw(d(s + 'Calf', s + 'Foot'), D, A[s + 'Thigh']);
  }
  const off = BONES.map((b, i) => i ? P[b].clone().sub(P[BONES[PARENT[i]]]).applyQuaternion(A[BONES[PARENT[i]]]) : new T.Vector3());
  const leg = P.lThigh.distanceTo(P.lCalf) + P.lCalf.distanceTo(P.lFoot);
  return { P, Q, A, off, face, center: c, top, foot, leg, hip: P.hips.y - P.lThigh.y + leg + P.lFoot.y };
}
// rotasi global kanonik dari pose sumber
export function globals(map, W, ref) {
  const g = []; for (const b of BONES) { const n = map[b]; if (!n) { g.push(null); continue; } const q = pq(W.get(n))[1]; g.push(ref.face.clone().multiply(q).multiply(ref.Q[b].clone().invert()).multiply(ref.A[b].clone().invert()).normalize()); }
  return g;
}
export const toLocal = g => { const o = g.slice(); for (let i = 0; i < o.length; i++) if (!o[i]) o[i] = (i ? o[PARENT[i]] : new T.Quaternion()).clone(); return o.map((q, i) => i ? o[PARENT[i]].clone().invert().multiply(q).normalize() : q.clone()); };
