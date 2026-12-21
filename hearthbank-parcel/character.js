import {
  AnimationClip, Bone, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  Group, Mesh, MeshStandardMaterial, MathUtils, QuaternionKeyframeTrack,
  RepeatWrapping, Skeleton, SkinnedMesh, SphereGeometry, SRGBColorSpace,
  VectorKeyframeTrack
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintTravelerTextures } from './traveler-textures.js';

const thighLength = .424;
const shinLength = .421;
const gaitDistance = 1.54;
const stanceFraction = .58;

function materialGrain(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(128,128);
  let seed = 417;
  function random() {
    seed = (1664525*seed+1013904223)>>>0;
    return seed/4294967296;
  }
  for (let y=0; y<128; y++) {
    for (let x=0; x<128; x++) {
      const crossed = kind==='cloth' ? ((x%4===0 || y%5===0) ? -13 : 3) :
        -9*Math.sin((x+2*Math.sin(y/17))*Math.PI/13)**6;
      const grain = 222+crossed+(random()-.5)*18+7*Math.sin(y/13+x/23);
      const i = (y*128+x)*4;
      pixels.data.set([grain,grain,grain,255],i);
    }
  }
  context.putImageData(pixels,0,0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

// Each ring supplies height, half-width, half-depth, and optional forward offset.
export function loft(rings, sides=12, sculpt) {
  const position=[], uv=[], indices=[];
  const firstY=rings[0][0], height=rings.at(-1)[0]-firstY;
  for (const [y,width,depth,center=0] of rings) {
    for (let i=0; i<=sides; i++) {
      const angle = i/sides*Math.PI*2;
      const point = [Math.cos(angle)*width,y,center+Math.sin(angle)*depth];
      position.push(...(sculpt ? sculpt(point,angle) : point));
      uv.push(i/sides,(y-firstY)/height);
    }
  }
  const row=sides+1;
  for (let r=0; r<rings.length-1; r++) {
    for (let i=0; i<sides; i++) {
      const a=r*row+i, b=a+row;
      indices.push(a,b,b+1,a,b+1,a+1);
    }
  }
  for (const [ring,top] of [[0,false],[rings.length-1,true]]) {
    const [y,,,center=0] = rings[ring];
    const c=position.length/3;
    position.push(0,y,center);
    uv.push(.5,top ? 1 : 0);
    for (let i=0; i<sides; i++) {
      const a=ring*row+i;
      indices.push(c,top ? a+1 : a,top ? a : a+1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(position),3));
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  for (let r=0; r<rings.length; r++) {
    const a=r*row,b=a+sides;
    const x=normals.getX(a)+normals.getX(b),y=normals.getY(a)+normals.getY(b);
    const z=normals.getZ(a)+normals.getZ(b), length=Math.hypot(x,y,z);
    normals.setXYZ(a,x/length,y/length,z/length);
    normals.setXYZ(b,x/length,y/length,z/length);
  }
  return geometry;
}

export function buildTraveler() {
  const root = new Group();
  root.name = 'Hearthbank traveler';
  const hips = new Bone();
  hips.name = 'pelvis';
  hips.position.y = .936;
  root.add(hips);
  const fabric = materialGrain('cloth'), leather = materialGrain('leather');
  const surface = (color,map=null,metalness=0) => new MeshStandardMaterial({
    color,map,metalness,roughness:metalness ? .67 : .91
  });
  const painted = paintTravelerTextures();
  const scarf = surface(0xffffff,painted.mantle);
  const coat = surface(0xffffff,painted.tunic);
  const undershirt = surface(0x373632,fabric);
  const trousers = surface(0x514335,fabric);
  const darkLeather = surface(0xbeb1a5,painted.leather);
  const lightLeather = surface(0x856245,leather);
  const brass = surface(0xa78c57,null,.43);
  const iron = surface(0xffffff,painted.steel,.12);
  const skin = surface(0xba8968);
  const hair = surface(0xffffff,painted.hair);
  const faceSkin = surface(0xffffff,painted.face);
  const orb = new SphereGeometry(1,12,8);
  const block = new BoxGeometry(1,1,1);
  function joint(name,parent,x,y,z=0) {
    const group = new Bone();
    group.name = name;
    group.position.set(x,y,z);
    parent.add(group);
    return group;
  }
  function part(parent,geometry,material,x=0,y=0,z=0,sx=1,sy=1,sz=1) {
    const mesh = new Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function shaped(parent,rings,material,x=0,y=0,z=0,sides=12) {
    return part(parent,loft(rings,sides),material,x,y,z);
  }

  const torso = joint('chest',hips,0,0);
  shaped(torso,[[.04,.143,.104],[.15,.158,.115],[.27,.182,.134],
                [.36,.206,.144],[.425,.22,.128],[.49,.152,.103],[.52,.078,.069]],coat);
  shaped(torso,[[-.128,.177,.115],[-.075,.174,.112],[.035,.142,.105],
                [.11,.148,.113]],coat);
  shaped(torso,[[-.131,.176,.116],[-.107,.179,.117]],lightLeather);
  shaped(torso,[[.015,.149,.112],[.074,.153,.115]],darkLeather);
  part(torso,block,brass,0,.045,.119,.063,.046,.02);
  part(torso,block,darkLeather,0,.045,.131,.034,.023,.008);
  shaped(torso,[[.468,.115,.091],[.501,.11,.093],[.526,.102,.078],[.547,.081,.069]],scarf);
  part(torso,orb,skin,0,.554,.005,.054,.067,.054);
  const mantle = loft([[.308,.239,.162],[.377,.245,.163],[.442,.226,.144],[.489,.167,.125],
                       [.53,.101,.080]],14,([x,y,z],angle)=>{
    const back = Math.max(0,-Math.sin(angle));
    const left = Math.max(0,-Math.cos(angle));
    const weight = 1-MathUtils.smoothstep(y,.308,.50);
    return [x-.013*left*weight,y+(.035*(1-back)-.04*left)*weight,z];
  });
  part(torso,mantle,scarf);
  part(torso,orb,brass,-.102,.42,.122,.027,.026,.013);

  const roll = shaped(torso,[[-.135,.054,.056],[-.116,.065,.063],
                             [.113,.065,.063],[.135,.052,.053]],
                      darkLeather,0,.196,-.159,10);
  roll.rotation.z = 1.40;
  for (const y of [-.083,.083]) {
    shaped(roll,[[y-.018,.068,.065],[y+.018,.068,.065]],lightLeather);
  }
  // The rolled field kit hangs from a narrow strap over the right shoulder.
  part(torso,block,lightLeather,.086,.364,-.138,.023,.25,.018).rotation.z=.23;
  part(torso,block,darkLeather,.074,.35,.144,.022,.225,.017).rotation.z=-.27;
  const pouch = shaped(torso,[[.005,.033,.031],[.036,.049,.041],[.10,.041,.033]],
                       darkLeather,.163,-.015,-.046,9);
  pouch.rotation.z = .19;
  part(torso,orb,brass,.174,.067,-.008,.012,.012,.007);

  const head = joint('head',torso,0,.545,.006);
  const face = loft([[.026,.047,.045,.011],[.064,.071,.062,.010],[.091,.076,.071,.009],
                     [.123,.083,.080,.005],[.146,.090,.078,.001],[.172,.091,.078,0],
                     [.20,.091,.077,-.002],[.238,.078,.066,-.008],[.267,.043,.041,-.009]],
                    24,([x,y,z],angle)=>{
    const front = Math.max(0,Math.sin(angle));
    const nose = .024*Math.exp(-((y-.132)**2)/.0009)*front**24;
    const jaw = 1+.055*Math.sin(Math.PI*MathUtils.clamp((.172-y)/.146,0,1));
    return [x*.92*jaw,y*.93,z+nose];
  });
  part(head,face,faceSkin);
  const sweptHair = loft([[.10,.084,.052,-.032],[.154,.097,.073,-.029],
                          [.215,.103,.088,-.017],[.263,.087,.082,-.021],
                          [.290,.052,.058,-.025],[.306,.014,.023,-.042]],15,
                         ([x,y,z],angle)=>{
    const crown = MathUtils.smoothstep(y,.16,.30);
    const strands = .005*Math.sin(angle*9+.8)*crown;
    return [x*.94-.021*crown+Math.cos(angle)*strands,y*.93,
            z-.015*crown+Math.sin(angle)*strands];
  });
  part(head,sweptHair,hair);
  for (const side of [-1,1]) {
    part(head,orb,skin,side*.080,.125,-.009,.017,.027,.017);
  }

  for (const side of [-1,1]) {
    const suffix = side<0 ? 'L' : 'R';
    const shoulder = joint('shoulder_'+suffix,torso,side*.195,.419);
    shoulder.rotation.z = side*.13;
    const elbow = joint('elbow_'+suffix,shoulder,0,-.238);
    const sleeve = shaped(shoulder,[[-.456,.035,.038],[-.351,.050,.051],[-.268,.049,.054],
                          [-.238,.049,.052],[-.203,.056,.058],[-.144,.066,.068],
                          [-.064,.073,.071],[.022,.064,.062]],undershirt);
    sleeve.transition = {joint:elbow,pivot:-.238,range:.083};
    if (side>0) {
      shaped(shoulder,[[-.126,.063,.072],[-.092,.076,.087],[-.039,.090,.091],
                       [.019,.084,.083],[.058,.05,.062]],iron,.018,0,-.004,8);
      shaped(shoulder,[[-.130,.067,.073],[-.111,.074,.082]],lightLeather,.016,0,-.004,8);
    }
    shaped(elbow,[[-.20,.036,.037],[-.135,.047,.05],[-.036,.052,.052],[.021,.043,.045]],
           darkLeather);
    shaped(elbow,[[-.161,.043,.044],[-.134,.048,.05]],iron);
    shaped(elbow,[[-.286,.025,.023,.009],[-.264,.037,.034,.009],
                  [-.212,.037,.038,.003],[-.188,.027,.025,0]],skin,0,0,0,8);
    part(elbow,orb,skin,-side*.028,-.234,.028,.014,.029,.015);

    const hip = joint('hip_'+suffix,hips,side*.091,-.016);
    const knee = joint('knee_'+suffix,hip,0,-thighLength);
    const leg = shaped(hip,[[-.68,.056,.06],[-.55,.063,.066],[-.47,.062,.058],
                             [-.424,.062,.06],[-.367,.068,.065],[-.28,.076,.071],
                             [-.164,.083,.077],[-.045,.084,.079],[.044,.079,.073]],trousers);
    leg.transition = {joint:knee,pivot:-thighLength,range:.104};
    shaped(knee,[[-shinLength+.006,.047,.051],[-.282,.056,.058],[-.166,.056,.059],
                 [-.100,.066,.066],[-.048,.066,.065]],darkLeather);
    shaped(knee,[[-.084,.043,.042,.028],[-.055,.060,.051,.029],
                 [.021,.055,.043,.025],[.044,.038,.035,.022]],iron,0,0,0,8);
    shaped(knee,[[-.211,.06,.064],[-.18,.062,.068]],lightLeather);
    const boot = joint('boot_'+suffix,knee,0,-shinLength);
    shaped(boot,[[-.082,.064,.133,.049],[-.056,.071,.138,.05],
                 [-.024,.067,.126,.045],[.038,.054,.071,.014],[.092,.05,.048,0]],
           darkLeather,0,0,0,12);
    shaped(boot,[[-.084,.064,.135,.05],[-.068,.071,.141,.049]],undershirt);
  }

  const mesh = bindMeshes(root);
  root.add(mesh);
  const animations = bakeClips(root, mesh.skeleton.bones);
  return {root,animations};
}

export function bindMeshes(root) {
  root.updateMatrixWorld(true);
  const bones=[], parts=[];
  root.traverse(object => {
    if (object.isBone) bones.push(object);
    if (object.isMesh) parts.push(object);
  });
  const boneIndices=new Map(bones.map((bone,index)=>[bone,index]));
  const byMaterial=new Map();
  for (const part of parts) {
    let owner=part.parent;
    while(!owner.isBone) owner=owner.parent;
    const geometry=part.geometry.toNonIndexed();
    const positions=geometry.attributes.position;
    const indices = new Uint16Array(positions.count*4);
    const weights = new Float32Array(positions.count*4);
    for(let i=0;i<positions.count;i++){
      indices[i*4]=boneIndices.get(owner);
      const transition=part.transition;
      const blend=transition ? 1-MathUtils.smoothstep(positions.getY(i),
          transition.pivot-transition.range/2,transition.pivot+transition.range/2) : 0;
      indices[i*4+1]=transition ? boneIndices.get(transition.joint) : indices[i*4];
      weights[i*4]=1-blend;
      weights[i*4+1]=blend;
    }
    geometry.setAttribute('skinIndex',new BufferAttribute(indices,4));
    geometry.setAttribute('skinWeight',new BufferAttribute(weights,4));
    geometry.applyMatrix4(part.matrixWorld);
    if (!byMaterial.has(part.material)) byMaterial.set(part.material,[]);
    byMaterial.get(part.material).push(geometry);
  }
  for (const part of parts) part.removeFromParent();
  const geometry=mergeGeometries([...byMaterial.values()].map(list=>mergeGeometries(list)),true);
  const mesh=new SkinnedMesh(geometry,[...byMaterial.keys()]);
  mesh.name='Traveler_mesh';
  mesh.bind(new Skeleton(bones));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

function bakeClips(root,bones) {
  const walker=bindWalker(root);
  const bindPose=bones.map(bone=>[bone.position.clone(),bone.quaternion.clone()]);
  const definitions=[['Idle',4,0],['Walk',.78,1]];
  const clips=definitions.map(([name,duration,walking])=>{
    const frames=Math.ceil(duration*30);
    const times=[], positions=[];
    const rotations=bones.map(()=>[]);
    for(let i=0;i<=frames;i++){
      const phase=i/frames;
      walker.pose(walking,phase*duration,phase%1,0);
      times.push(phase*duration);
      positions.push(...bones[0].position.toArray());
      bones.forEach((bone,j)=>rotations[j].push(...bone.quaternion.toArray()));
    }
    const tracks=[new VectorKeyframeTrack(bones[0].name+'.position',times,positions)];
    bones.forEach((bone,i)=>tracks.push(new QuaternionKeyframeTrack(bone.name+'.quaternion',times,rotations[i])));
    return new AnimationClip(name,duration,tracks);
  });
  bones.forEach((bone,i)=>{
    bone.position.copy(bindPose[i][0]);
    bone.quaternion.copy(bindPose[i][1]);
  });
  return clips;
}

export function bindWalker(root) {
  const bone = name => {
    const object=root.getObjectByName(name);
    if (!object?.isBone) throw new Error('Missing traveler joint '+name);
    return object;
  };
  const hips=bone('pelvis'), torso=bone('chest'), head=bone('head');
  const limbs=['L','R'].map(suffix=>({
    shoulder:bone('shoulder_'+suffix),elbow:bone('elbow_'+suffix),
    hip:bone('hip_'+suffix),knee:bone('knee_'+suffix),boot:bone('boot_'+suffix),groundOffset:0
  }));
  let distance=0, time=0, walking=0;
  function update(delta, traveled, footHeight) {
    time += delta;
    distance=(distance+traveled/gaitDistance)%1;
    walking=MathUtils.damp(walking,Number(traveled>1e-4),14,delta);
    pose(walking,time,distance,delta,footHeight);
  }

  function pose(walking,time,distance,delta,footHeight) {
    const cycle=distance*Math.PI*2;
    const breathing=Math.sin(time*Math.PI)*(1-walking);
    hips.position.set(0,.936+.003*breathing-(.042+.046*Math.abs(Math.cos(cycle)))*walking,0);
    torso.rotation.set(.018*breathing+.052*walking,.095*Math.sin(cycle)*walking,
                       .034*Math.cos(cycle)*walking);
    head.rotation.set(-torso.rotation.x*.66,Math.sin(time*Math.PI/2)*.065*(1-walking)-torso.rotation.y*.57,
                      -torso.rotation.z*.65);
    for (let i=0;i<limbs.length;i++) {
      const limb=limbs[i];
      const {shoulder,elbow,hip,knee,boot}=limb;
      const phase=(distance+i*.5)%1;
      const swing=(phase-stanceFraction)/(1-stanceFraction);
      const reach=gaitDistance*stanceFraction*.46;
      let ankleZ=reach*(1-2*phase/stanceFraction);
      let lift=0, toePitch=0;
      if (swing>0) {
        ankleZ=reach*(2*swing*swing*(3-2*swing)-1);
        lift=.13*Math.sin(Math.PI*swing);
        toePitch=.27*Math.sin(swing*Math.PI*2);
      }
      ankleZ *= walking;
      if (footHeight) {
        const sine=Math.sin(root.rotation.y), cosine=Math.cos(root.rotation.y);
        const {x,y,z}=root.position;
        const ground=footHeight(x+hip.position.x*cosine+ankleZ*sine,y,
                                z-hip.position.x*sine+ankleZ*cosine);
        limb.groundOffset=MathUtils.damp(limb.groundOffset,ground-y,25,delta);
      }
      const below=hips.position.y+hip.position.y-.085-lift*walking-limb.groundOffset;
      const length=Math.min(thighLength+shinLength-.003,Math.hypot(below,ankleZ));
      const upperAngle=Math.acos((thighLength**2+length**2-shinLength**2)/(2*thighLength*length));
      hip.rotation.x=Math.atan2(-ankleZ,below)-upperAngle;
      knee.rotation.x=Math.PI-Math.acos((thighLength**2+shinLength**2-length**2)/(2*thighLength*shinLength));
      boot.rotation.x=-hip.rotation.x-knee.rotation.x+toePitch*walking;
      const armSwing=Math.cos(phase*Math.PI*2);
      shoulder.rotation.x=.028*breathing+.37*armSwing*walking;
      elbow.rotation.x=-.14-.22*(.5+.5*armSwing)*walking;
    }
  }
  update(0,0);
  return {root,update,pose};
}
