import { AnimationMixer, Box3, BoxGeometry, Group, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { createShield } from './tripo-forgeguard-fit.js';

function fitShield(root, forearm, hand, side) {
  const upper = forearm.parent;
  const shield = createShield();
  root.add(shield);
  const leather = new MeshStandardMaterial({color:0x39271e,roughness:.9});
  const fittings = ['Forearm loop','Hand grip'].map(name => {
    const mesh = new Mesh(new BoxGeometry(1,1,1),leather);
    mesh.name = name;
    shield.add(mesh);
    return mesh;
  });
  const facing = new Quaternion();
  const rotation = new Quaternion();
  const parentRotation = new Quaternion();
  const pivot = new Vector3();
  const direction = new Vector3();
  const elbow = new Vector3();
  const wrist = new Vector3();
  const normal = new Vector3();
  const vertical = new Vector3();
  const horizontal = new Vector3();
  const basis = new Matrix4();
  const anchor = new Vector3();
  const animatedUpper = new Quaternion();
  const animatedForearm = new Quaternion();
  let adjusted = false;

  function aim(bone, child, x, y, z, weight) {
    bone.getWorldPosition(pivot);
    child.getWorldPosition(direction).sub(pivot).normalize();
    normal.set(x,y,z).normalize().applyQuaternion(facing);
    rotation.setFromUnitVectors(direction,normal);
    bone.getWorldQuaternion(parentRotation);
    rotation.multiply(parentRotation);
    bone.parent.getWorldQuaternion(parentRotation);
    bone.quaternion.slerp(rotation.premultiply(parentRotation.invert()),weight);
  }

  function restore() {
    if (!adjusted) return;
    upper.quaternion.copy(animatedUpper);
    forearm.quaternion.copy(animatedForearm);
    adjusted = false;
  }

  function pose(guard) {
    root.getWorldQuaternion(facing);
    if (guard > .001) {
      animatedUpper.copy(upper.quaternion);
      animatedForearm.copy(forearm.quaternion);
      adjusted = true;
      aim(upper,forearm,side*.09,-.24,.16,guard);
      aim(forearm,hand,-side*.19,.12,.11,guard);
    }
    root.worldToLocal(forearm.getWorldPosition(elbow));
    root.worldToLocal(hand.getWorldPosition(wrist));
    vertical.copy(elbow).sub(wrist).normalize().lerp(direction.set(0,1,0),guard);
    if (vertical.lengthSq()<.01) vertical.set(0,1,0);
    vertical.normalize();
    normal.set(side,0,.20).lerp(direction.set(side*.16,0,1),guard);
    normal.addScaledVector(vertical,-normal.dot(vertical));
    if (normal.lengthSq()<.01) normal.set(0,0,1).addScaledVector(vertical,-vertical.z);
    normal.normalize();
    horizontal.crossVectors(vertical,normal);
    shield.quaternion.setFromRotationMatrix(basis.makeBasis(horizontal,vertical,normal));
    shield.position.copy(elbow).lerp(wrist,.58).addScaledVector(normal,.089);
    rotation.copy(shield.quaternion).invert();
    for (let i=0;i<fittings.length;i++) {
      anchor.copy(elbow).lerp(wrist,i===0?.30:.88).sub(shield.position).applyQuaternion(rotation);
      const depth = MathUtils.clamp(-.013-anchor.z,.025,.073);
      fittings[i].position.set(anchor.x,anchor.y,-.013-depth/2);
      fittings[i].scale.set(i===0?.085:.063,.032,depth);
    }
  }
  return {pose,restore};
}

export function createTripoAnimationPlayer(gltf) {
  const root = new Group();
  const model = gltf.scene;
  root.add(model);
  const rest = new Box3().setFromObject(model,true);
  const scale = 1.74/rest.getSize(new Vector3()).y;
  model.scale.multiplyScalar(scale);
  model.position.y -= rest.min.y*scale;
  model.traverse(object => {
    if (!object.isSkinnedMesh) return;
    // This vertex in the Tripo export follows an unrelated joint and spikes
    // out of the left bracer. Blend the upper-arm and forearm weights from its neighbors.
    const {skinIndex, skinWeight} = object.geometry.attributes;
    if (skinIndex.count > 25032 && skinIndex.getX(25032) === 65) {
      skinIndex.setXYZW(25032,15,16,0,0);
      skinWeight.setXYZW(25032,.49,.51,0,0);
      skinIndex.needsUpdate = skinWeight.needsUpdate = true;
    }
    const material = object.material;
    object.material = new MeshStandardMaterial({map:material.map,roughness:.82,metalness:.13});
  });

  const hipsTrack = clip => clip.tracks.find(track => /hips\.position$/i.test(track.name));
  const idleSource = gltf.animations.find(clip => clip.name==='idle');
  const walkSource = gltf.animations.find(clip => clip.name==='walk');
  const anchored = hipsTrack(idleSource).values;
  const strideTrack = hipsTrack(walkSource);
  const end = strideTrack.values.length-3;
  const stride = scale*Math.hypot(strideTrack.values[end]-strideTrack.values[0],
                                  strideTrack.values[end+2]-strideTrack.values[2]);
  if (!(stride>.1)) throw new Error('No forward distance found in the Tripo walk clip.');
  const clips = new Map(gltf.animations.map(source => {
    const clip = source.clone();
    const track = hipsTrack(clip);
    if (track) {
      for(let i=0;i<track.values.length;i+=3){
        track.values[i]=anchored[0];
        track.values[i+2]=anchored[2];
      }
    }
    return [clip.name,clip];
  }));
  const mixer = new AnimationMixer(model);
  const idle = mixer.clipAction(clips.get('idle'));
  const walk = mixer.clipAction(clips.get('walk'));
  let preview, blend=0, guard=0, carry='town';
  let shieldRig;

  function reset() {
    shieldRig?.restore();
    mixer.stopAllAction();
    preview=undefined;
    blend=0;
    idle.reset().setEffectiveWeight(1).play();
    walk.reset().setEffectiveWeight(0).play();
    walk.paused=true;
    mixer.update(0);
  }

  reset();
  root.updateMatrixWorld(true);
  const posed = new Box3().setFromObject(model,true);
  model.position.y -= posed.min.y;
  root.updateMatrixWorld(true);
  let forearm,hand,rightForearm;
  model.traverse(bone => {
    if(!bone.isBone)return;
    if(/leftforearm$/i.test(bone.name))forearm=bone;
    if(/lefthand$/i.test(bone.name))hand=bone;
    if(/rightforearm$/i.test(bone.name))rightForearm=bone;
  });
  const side = Math.sign(forearm.getWorldPosition(new Vector3()).x-rightForearm.getWorldPosition(new Vector3()).x);
  shieldRig = fitShield(root,forearm,hand,side);
  shieldRig.pose(0);

  return {
    root, reset, clips:[...clips.keys()],
    setShieldCarry(mode) { carry=mode; },
    select(name) {
      if(!name){reset();return;}
      shieldRig.restore();
      mixer.stopAllAction();
      preview=mixer.clipAction(clips.get(name));
      preview.reset().setEffectiveWeight(1).play();
      mixer.update(0);
    },
    update(delta,distance) {
      shieldRig.restore();
      if(!preview){
        blend=MathUtils.damp(blend,Number(distance>1e-4),15,delta);
        idle.setEffectiveWeight(1-blend);
        walk.setEffectiveWeight(blend);
        walk.time=(walk.time+distance*walk.getClip().duration/stride)%walk.getClip().duration;
      }
      mixer.update(delta);
      guard = preview ? 0 : MathUtils.damp(guard,Number(carry==='guard'),16,delta);
      shieldRig.pose(guard);
    },
  };
}
