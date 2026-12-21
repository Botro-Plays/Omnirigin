import {
  AnimationClip, Bone, Box3, BoxGeometry, BufferAttribute, Group, MathUtils, Mesh, MeshStandardMaterial,
  Quaternion, QuaternionKeyframeTrack, Skeleton, SkinnedMesh, Vector3, VectorKeyframeTrack
} from 'three';
import { bevelPanel, paintedSurface } from './forgeguard-body.js';

const height=1.74, stride=1.20;
const smooth=MathUtils.smoothstep;

function median(values,fallback){
  if(!values.length)return fallback;
  values.sort((a,b)=>a-b);
  return values[Math.floor(values.length/2)];
}

export function fitGeneratedForgeguard(source,{yaw=0}={}){
  source.rotateY(yaw);
  source.updateMatrixWorld(true);
  const bounds=new Box3().setFromObject(source,true), size=bounds.getSize(new Vector3());
  const center=bounds.getCenter(new Vector3()), scale=height/size.y;
  const half=size.x*scale/2;
  if(half<.42)throw Error('The source must be a humanoid with extended arms.');
  const meshes=[], points=[];
  source.traverse(object=>{
    if(!object.isMesh)return;
    if(object.isSkinnedMesh)throw Error('Expected the original unrigged generation.');
    const geo=object.geometry.clone().applyMatrix4(object.matrixWorld);
    geo.translate(-center.x,-bounds.min.y,-center.z).scale(scale,scale,scale);
    const attr=geo.attributes.position;
    for(let i=0;i<attr.count;i++)points.push(new Vector3().fromBufferAttribute(attr,i));
    const tuneMaterial=material=>new MeshStandardMaterial({
      name:'Tripo painted Forgeguard',map:material.map,metalness:.13,roughness:.82
    });
    geo.deleteAttribute('tangent');
    meshes.push([geo,Array.isArray(object.material)
      ? object.material.map(tuneMaterial) : tuneMaterial(object.material)]);
  });
  const root=new Group();
  root.name='Omnirigin Tripo Forgeguard';
  root.userData.walkCycleMeters=stride;
  const bones=[], rest=[];
  function joint(name,parent,x,y,z){
    const object=new Bone();
    object.name='fg_tr_'+name;
    object.position.set(x,y,z);
    rest.push(object.position.clone());
    if(parent.isBone)object.position.sub(rest[bones.indexOf(parent)]);
    parent.add(object);bones.push(object);
    return object;
  }
  const at=bone=>rest[bones.indexOf(bone)];
  const pelvis=joint('pelvis',root,0,height*.482,0);
  const chest=joint('chest',pelvis,0,height*.679,0);
  const head=joint('head',chest,0,height*.855,0);
  const shoulders=MathUtils.clamp(half*.34,.19,.245);
  const elbows=shoulders+(half-shoulders)*.422,wrist=shoulders+(half-shoulders)*.81;
  const limbs=[-1,1].map(side=>{
    function armJoint(name,parent,x){
      const band=points.filter(p=>Math.abs(p.x-x)<.038&&p.y>height*.56);
      return joint(name+side,parent,x,median(band.map(p=>p.y),height*.79),median(band.map(p=>p.z),0));
    }
    const arm=armJoint('arm',chest,side*shoulders);
    const fore=armJoint('forearm',arm,side*elbows);
    const hand=armJoint('hand',fore,side*wrist);
    const x=side*median(points.filter(p=>p.x*side>0&&p.y<height*.29).map(p=>Math.abs(p.x)),.107);
    const hip=joint('hip'+side,pelvis,x*.77,height*.47,0);
    const knee=joint('knee'+side,hip,x,height*.265,.018);
    const foot=joint('foot'+side,knee,x,height*.067,.010);
    return {side,arm,fore,hand,hip,knee,foot,
            axes:[fore,hand,knee,foot].map(bone=>bone.position.clone().normalize())};
  });
  root.updateMatrixWorld(true);
  const skeleton=new Skeleton(bones);
  function weights({x,y,z}){
    const {arm,fore,hand,hip,knee,foot}=limbs[x<0?0:1],a=Math.abs(x);
    const waist=smooth(y,height*.426,height*.52), neck=smooth(y,height*.808,height*.871);
    const back=smooth(y,height*.52,height*.70), shin=smooth(y,at(foot).y-.04,at(foot).y+.043);
    const kneeHeight=at(knee).y;
    const frontPlate=smooth(z,at(knee).z+.019,at(knee).z+.062);
    // Keep the front knee plate on the shin. Blend the textile behind the
    // knee over a wider region so the bend doesn't crease the metal.
    const thigh=smooth(y,kneeHeight-.064+.082*frontPlate,
                         kneeHeight+.068+.041*frontPlate);
    const upper=Math.min(at(arm).y,at(fore).y);
    const inSleeve=smooth(a,shoulders-.054,shoulders+.076)*
      smooth(y,upper-.18,upper-.085)*(1-smooth(y,height*.86,height*.92));
    // The generated hands droop in its A-pose. Beyond the shoulder shell,
    // classify by horizontal distance so finger tips stay with the wrist.
    const wing=Math.max(inSleeve,smooth(a,shoulders+.11,elbows+.03));
    const elbowMix=smooth(a,elbows-.059,elbows+.059),wristMix=smooth(a,wrist-.037,wrist+.038);
    return [[foot,(1-waist)*(1-shin)], [knee,(1-waist)*shin*(1-thigh)], [hip,(1-waist)*shin*thigh],
            [pelvis,waist*(1-back)*(1-neck)],[chest,waist*back*(1-neck)],[head,waist*neck]]
      .map(([bone,w])=>[bone,w*(1-wing)])
      .concat([[arm,wing*(1-elbowMix)],[fore,wing*elbowMix*(1-wristMix)],[hand,wing*elbowMix*wristMix]])
      .sort((a,b)=>b[1]-a[1]).slice(0,4);
  }
  for(const [geo,material] of meshes){
    const pos=geo.attributes.position, indices=new Uint16Array(pos.count*4), amounts=new Float32Array(pos.count*4);
    const point=new Vector3();
    for(let i=0;i<pos.count;i++){
      const picked=weights(point.fromBufferAttribute(pos,i)), sum=picked.reduce((s,p)=>s+p[1],0);
      picked.forEach(([bone,w],j)=>{indices[i*4+j]=bones.indexOf(bone);amounts[i*4+j]=w/sum;});
    }
    geo.setAttribute('skinIndex',new BufferAttribute(indices,4));
    geo.setAttribute('skinWeight',new BufferAttribute(amounts,4));
    const mesh=new SkinnedMesh(geo,material);
    mesh.name='Tripo Forgeguard textured armor and body';root.add(mesh);mesh.bind(skeleton);
    mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
  }
  const rot=(axis,target)=>new Quaternion().setFromUnitVectors(axis,target.clone().normalize());
  const forward=new Vector3(0,0,1);
  function pose(phase,time,w){
    const tick=phase*Math.PI*2;
    pelvis.position.copy(at(pelvis)).add(new Vector3(.008*(1-w)+.009*Math.sin(tick)*w,
      -.008-(.011+.028*Math.abs(Math.cos(tick)))*w+.002*Math.sin(time*Math.PI),0));
    pelvis.rotation.set(.008,0,-.014*(1-w));
    chest.rotation.set(.033+.024*w,.075+.048*Math.sin(tick)*w,-.017);
    head.rotation.set(-.035,-.10-.056*Math.sin(tick)*w,.04);
    limbs.forEach(({side,arm,fore,hand,hip,knee,foot,axes},i)=>{
      const u=side>0?new Vector3(.053,-.219,.112+.016*Math.sin(tick)*w):
                      new Vector3(-.044,-.232,-.012+.074*Math.sin(tick)*w);
      const f=side>0?new Vector3(-.151,.052,.153):
                      new Vector3(-.007,-.201,.033+.071*Math.sin(tick)*w);
      arm.quaternion.copy(rot(axes[0],u));
      // Preserve the shoulder's roll as the forearm bends. Solving the
      // forearm against its bind pose alone rolls the wrist on deep bends.
      const inherited=axes[1].clone().applyQuaternion(arm.quaternion);
      fore.quaternion.copy(arm.quaternion).invert()
        .multiply(rot(inherited,f)).multiply(arm.quaternion);
      hand.rotation.set(0,side*.025,0);
      const t=(phase+i*.5)%1, s=(t-.60)/.40, reach=stride*.60/2;
      const z=(s<=0?reach*(1-2*t/.60):reach*(2*s*s*(3-2*s)-1))*w+side*.038*(1-w);
      const lift=s>0?.084*Math.sin(s*Math.PI)*w:0;
      const offset=new Vector3(at(foot).x,at(foot).y+lift,at(foot).z+z)
        .sub(pelvis.position).applyQuaternion(pelvis.quaternion.clone().invert()).sub(hip.position);
      const a=knee.position.length(),b=foot.position.length();
      const d=Math.min(a+b-.0015,offset.length());
      const ankle=offset.normalize();
      const pole=forward.clone().add(new Vector3(side*.11,0,0));
      pole.addScaledVector(ankle,-pole.dot(ankle)).normalize();
      const along=(a*a+d*d-b*b)/(2*d);
      const kneePoint=ankle.clone().multiplyScalar(along)
        .addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
      const shinDirection=ankle.clone().multiplyScalar(d).sub(kneePoint);
      hip.quaternion.copy(rot(axes[2],kneePoint));
      knee.quaternion.copy(hip.quaternion).invert().multiply(rot(axes[3],shinDirection));
      foot.quaternion.copy(pelvis.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).invert();
    });
  }
  pose(0,0,0);
  root.updateMatrixWorld(true);
  attachShield(root,limbs[1].fore,limbs[1].hand);
  const animations=[['Idle',4,0],['Walk',1.04,1]].map(([name,duration,w])=>{
    const frames=Math.ceil(duration*30),times=[],positions=[],data=bones.map(()=>[]);
    for(let i=0;i<=frames;i++){
      const t=i/frames;pose(t%1,t*duration,w);
      times.push(t*duration);positions.push(...pelvis.position.toArray());
      bones.forEach((bone,j)=>data[j].push(...bone.quaternion.toArray()));
    }
    const tracks=[new VectorKeyframeTrack(pelvis.name+'.position',times,positions)];
    bones.forEach((bone,j)=>tracks.push(new QuaternionKeyframeTrack(bone.name+'.quaternion',times,data[j])));
    return new AnimationClip(name,duration,tracks);
  });
  pose(0,0,0);root.updateMatrixWorld(true);
  return {root,animations};
}

export function createShield(){
  const shield=new Group();
  shield.name='Forgeguard left forearm shield';
  const bronze=paintedSurface('Hammered copper rim',[[0,'#c8a175'],[.48,'#926648'],[1,'#554238']],.26);
  const iron=paintedSurface('Quenched steel shield backing',[[0,'#89928d'],[.49,'#5c6a70'],[1,'#353c40']],.24);
  const paint=paintedSurface('Worn oxblood enamel',[[0,'#a56b51'],[.48,'#7d4230'],[1,'#492d28']],.09);
  const shape=[[-.18,.148],[-.132,.217],[.126,.217],[.181,.148],[.171,-.106],
              [.090,-.198],[0,-.229],[-.097,-.197],[-.171,-.102]];
  const panel=(name,points,depth,rise,material,z)=>{
    const mesh=new Mesh(bevelPanel(points,depth,rise),material);
    mesh.name=name;mesh.position.z=z;mesh.castShadow=mesh.receiveShadow=true;shield.add(mesh);
  };
  panel('Copper outer edge',shape,.028,.022,bronze,0);
  panel('Shield reinforcing plate',shape.map(p=>p.map(v=>v*.90)),.017,.027,iron,.016);
  panel('Painted shield face',shape.map(p=>p.map(v=>v*.78)),.013,.038,paint,.026);
  panel('Raised forge diamond',[[-.064,0],[0,.077],[.064,0],[0,-.077]],.017,.031,bronze,.057);
  return shield;
}

export function attachShield(root,forearm,hand,gripOffset=new Vector3(.035,0,0)){
  const elbow=forearm.getWorldPosition(new Vector3());
  const grip=hand.localToWorld(gripOffset);
  const shield=createShield();
  shield.position.copy(elbow).lerp(grip,.56).add(new Vector3(-.038,-.007,.108));
  shield.rotation.set(.028,.11,-.14,'YXZ');
  root.add(shield);
  const leather=paintedSurface('Fitted leather shield straps',[[0,'#81604b'],[.6,'#4e362a'],[1,'#342821']]);
  root.updateMatrixWorld(true);
  for(const [name,world,length,width] of [['Grip',grip,.079,.029],['Forearm loop',elbow.clone().lerp(grip,.36),.094,.036]]){
    const p=shield.worldToLocal(world.clone()),depth=Math.max(.018,-.01-p.z);
    const mesh=new Mesh(new BoxGeometry(length,width,depth),leather);
    mesh.name=name;mesh.position.set(p.x,p.y,p.z+depth/2);mesh.rotation.z=-.21;shield.add(mesh);
  }
  root.updateMatrixWorld(true);
  forearm.attach(shield);
}
