import {
  AnimationClip, Bone, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, Quaternion, QuaternionKeyframeTrack, ShapeUtils, SRGBColorSpace,
  TextureLoader, Vector2, Vector3, VectorKeyframeTrack, MathUtils
} from 'three';
import { bindMeshes, loft } from './character.js';

const thigh=.404, shin=.387, stride=1.23;
const down=new Vector3(0,-1,0);

export function paintedSurface(name, colors, metal=0, cloth=false) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=256;
  const c=tile.getContext('2d');
  const gradient=c.createLinearGradient(18,0,80,256);
  colors.forEach(([t,color])=>gradient.addColorStop(t,color));
  c.fillStyle=gradient;
  c.fillRect(0,0,256,256);
  let seed=619;
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  for(let i=0;i<1250;i++){
    const x=rand()*256,y=rand()*256;
    c.fillStyle=i%3 ? '#170f111d':'#f1cb9c25';
    c.fillRect(x,y,1+rand()*(cloth?5:2),1+rand()*2);
  }
  for(let i=0;i<(cloth?20:62);i++){
    const x=rand()*256,y=rand()*256;
    c.strokeStyle=i%3 ? '#3526243a':'#ffe5c25b';
    c.lineWidth=cloth?2+rand()*3:.6+rand();
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+9,y-6,x+18+rand()*17,y-(cloth?2:12));c.stroke();
  }
  const map=new CanvasTexture(tile);
  map.colorSpace=SRGBColorSpace;
  return new MeshStandardMaterial({name,map,metalness:metal,roughness:metal?.71:.91});
}

export function bevelPanel(outline,thickness,rise) {
  let points=outline.map(pair=>new Vector2(...pair));
  if(ShapeUtils.isClockWise(points))points.reverse();
  const n=points.length;
  const center=points.reduce((sum,p)=>sum.add(p),new Vector2()).multiplyScalar(1/n);
  const size=Math.max(...points.map(p=>p.distanceTo(center)),.001);
  const positions=[],uv=[],indices=[];
  function vertex(p,z){
    positions.push(p.x,p.y,z);
    uv.push(.5+(p.x-center.x)/(2*size),.5+(p.y-center.y)/(2*size));
  }
  points.forEach(p=>vertex(p,-thickness));
  points.forEach(p=>vertex(p,0));
  const inner=points.map(p=>p.clone().lerp(center,.13));
  inner.forEach(p=>vertex(p,rise*.37));
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    indices.push(i,j,j+n,i,j+n,i+n,i+n,j+n,j+2*n,i+n,j+2*n,i+2*n);
  }
  for(const [a,b,c] of ShapeUtils.triangulateShape(points,[]))indices.push(c,b,a);
  if(rise>.008){
    vertex(center,rise);
    for(let i=0;i<n;i++)indices.push(2*n+i,2*n+(i+1)%n,3*n);
  }else{
    for(const [a,b,c] of ShapeUtils.triangulateShape(inner,[]))indices.push(a+2*n,b+2*n,c+2*n);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createGuardMesh(root, faceTexture) {
  const skin=paintedSurface('Umber skin · hands and neck',[[0,'#a46e50'],[.5,'#845339'],[1,'#65422e']]);
  const faceMat=new MeshStandardMaterial({name:'Original face projection',map:faceTexture,roughness:.9});
  const hair=paintedSurface('Iron-grey braided hair',[[0,'#6e6860'],[.48,'#464340'],[1,'#2a2728']],0,true);
  const wool=paintedSurface('Dyed slate quilting',[[0,'#515b5e'],[.47,'#3a4b4c'],[1,'#232d32']],0,true);
  const red=paintedSurface('Ember-dyed skirt panels',[[0,'#8f5440'],[.46,'#754034'],[1,'#432c29']],0,true);
  const pants=paintedSurface('Smoked walnut canvas',[[0,'#6b6150'],[.55,'#4f4539'],[1,'#302e29']],0,true);
  const leather=paintedSurface('Worked leather',[[0,'#796045'],[.5,'#503b2f'],[1,'#2c2622']],0,true);
  const steel=paintedSurface('Scale plate and quenched iron',[[0,'#969d93'],[.44,'#586768'],[1,'#2c393e']],.28);
  const edges=paintedSurface('Burnished copper edges',[[0,'#c69c67'],[.45,'#986148'],[1,'#614531']],.26);
  const shieldPaint=paintedSurface('Kiln enamel',[[0,'#a56946'],[.58,'#783c2a'],[1,'#4b2b25']],.12);
  function joint(parent,name,x=0,y=0,z=0){
    const b=new Bone();b.name=name;b.position.set(x,y,z);parent.add(b);return b;
  }
  function part(parent,name,geometry,material,x=0,y=0,z=0){
    const mesh=new Mesh(geometry,material);mesh.name=name;mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function fit(parent,name,rings,material,sides=12){
    return part(parent,name,loft(rings,sides),material);
  }
  function plate(parent,name,outline,depth,rise,material,x,y,z){
    return part(parent,name,bevelPanel(outline,depth,rise),material,x,y,z);
  }

  const hips=joint(root,'fg_pelvis',0,.885);
  const torso=joint(hips,'fg_chest');
  const head=joint(torso,'fg_head',0,.505,.015);
  const torsoRings=[[-.124,.143,.111],[-.060,.160,.118],[.060,.151,.116],[.167,.168,.125],
                   [.269,.184,.135],[.354,.184,.116],[.401,.146,.107],[.453,.099,.076]];
  fit(torso,'Tailored padded coat',torsoRings,wool,14);
  const shell=loft([[.058,.173,.134],[.106,.177,.139],[.175,.191,.151],[.252,.208,.154],
                   [.329,.211,.145],[.384,.182,.134],[.424,.134,.102]],12,
                  ([x,y,z],angle)=>[x,y,z+.025*Math.max(0,Math.sin(angle))**14]);
  part(torso,'Close fitted polygonal cuirass',shell,steel);
  fit(torso,'Cuirass copper edge',[[.049,.171,.134],[.074,.177,.14]],edges,12);
  fit(torso,'Collar underlayer',[[.43,.106,.082],[.48,.089,.072],[.509,.077,.068]],leather,10);
  fit(torso,'Neck',[[.473,.064,.062],[.548,.064,.059],[.586,.055,.055]],skin);
  const chevron=[[-.142,.044],[-.103,.069],[0,.036],[.103,.069],[.142,.044],[.103,.045],[0,.012],[-.103,.045]];
  plate(torso,'Tapered copper chest trim',chevron,.009,.003,edges,0,.293,.139);
  const center=[[-.027,.029],[0,.053],[.027,.029],[.023,-.027],[0,-.047],[-.023,-.027]];
  plate(torso,'Forge keeper crest',center,.010,.008,edges,0,.261,.18);
  fit(hips,'Wide waist belt',[[-.064,.170,.13],[-.013,.173,.134]],leather,12);
  plate(hips,'Chamfered waist clasp',[[-.047,-.018],[.043,-.018],[.049,.010],[.033,.025],[-.033,.025],[-.049,.010]],
        .012,.008,edges,0,-.036,.140);
  for(const side of [-1,1]){
    const skirt=plate(hips,'Layered red cloth tasset',
      [[-.060,.074],[.063,.078],[.063,-.146],[.029,-.184],[-.040,-.15],[-.067,-.117]],
      .009,.014,red,side*.091,-.143,.126);
    skirt.rotation.y=side*.33;
    skirt.rotation.z=side*.085;
    plate(hips,'Small steel waist flap',[[-.05,.025],[.05,.026],[.046,-.026],[.003,-.053],[-.046,-.030]],
          .015,.014,steel,side*.095,-.11,.136).rotation.y=side*.34;
  }

  const headGeo=loft([[.017,.044,.046,.019],[.042,.073,.063,.013],[.079,.078,.074,.008],
                     [.108,.085,.077,.004],[.138,.090,.075,0],[.167,.094,.079,-.003],
                     [.197,.091,.078,-.006],[.222,.077,.071,-.011],[.245,.058,.050,-.016]],
                    28,([x,y,z],angle)=>{
    const forward=Math.max(0,Math.sin(angle));
    const nose=.031*Math.exp(-((y-.113)**2)/.001)*forward**26;
    const cheek=.010*Math.exp(-((y-.134)**2)/.0013)*(Math.sin(Math.PI*forward)**1.5);
    return [x,y,z+nose+cheek];
  });
  const headPos=headGeo.attributes.position, headUv=headGeo.attributes.uv;
  for(let i=0;i<headPos.count;i++){
    const x=headPos.getX(i),y=headPos.getY(i),z=headPos.getZ(i);
    const u=z<-.005 ? (x<0?.035:.965) : MathUtils.clamp(.5+x/.225,.045,.955);
    headUv.setXY(i,u,.07+(y-.017)*.81/.219);
  }
  part(head,'Broad jaw and brow sculpt',headGeo,faceMat);
  const hairGeo=loft([[.108,.072,.045,-.048],[.155,.092,.059,-.039],[.198,.098,.078,-.013],
                      [.227,.089,.081,-.014],[.252,.065,.058,-.018],[.271,.029,.033,-.034]],
                     12,([x,y,z],angle)=>{
    const cut=MathUtils.smoothstep(y,.164,.252);
    return [x+.018*cut,y+.012*Math.cos(angle*3)*cut,z-.008*cut];
  });
  part(head,'Angular silver cropped ridge',hairGeo,hair);
  for(const side of [-1,1]){
    const ear=fit(head,'Angular ear',[[.093,.011,.010],[.126,.014,.015],[.155,.010,.011]],skin,7);
    ear.position.set(side*.086,0,-.013);
    const temple=plate(head,'Copper temple clasp',
      [[-.010,.014],[.008,.012],[.014,-.009],[.001,-.019],[-.014,-.005]],
      .004,.004,edges,side*.091,.113,.003);
    temple.rotation.y=side*1.12;
  }

  const limbs=[];
  for(const side of [-1,1]){
    const label=side<0?'right':'left';
    const arm=joint(torso,'fg_'+label+'_arm',side*.197,.352,0);
    const forearm=joint(arm,'fg_'+label+'_forearm',0,-.224,0);
    const sleeve=fit(arm,'Continuous padded sleeve',
      [[-.414,.036,.037],[-.300,.042,.046],[-.253,.046,.046],[-.222,.054,.049],
       [-.175,.067,.061],[-.110,.076,.068],[-.035,.072,.068],[.018,.062,.058]],wool,10);
    sleeve.transition={joint:forearm,pivot:-.224,range:.09};
    fit(arm,'Tapered fitted shoulder plate',[[-.124,.061,.068],[-.082,.079,.078],
        [-.033,.090,.084],[.011,.080,.074],[.045,.051,.054]],steel,8);
    fit(arm,'Shoulder plate copper lip',[[-.124,.062,.069],[-.104,.073,.075]],edges,8);
    fit(forearm,'Fitted forged vambrace',[[-.198,.045,.042],[-.171,.05,.05],
        [-.099,.057,.058],[-.063,.060,.060],[-.044,.057,.060]],steel,8);
    fit(forearm,'Wrist cuff',[[-.202,.045,.044],[-.179,.049,.048]],edges,8);
    const hand=joint(forearm,'fg_'+label+'_hand',0,-.199,.003);
    fit(hand,'Closed glove',[[-.082,.020,.025,.012],[-.070,.034,.033,.012],
        [-.029,.038,.037,.004],[.009,.031,.031]],leather,8);
    const thumb=fit(hand,'Glove thumb',[[-.062,.012,.013],[-.038,.015,.016],[-.017,.010,.01]],leather,7);
    thumb.position.set(-side*.027,.005,.026);
    const hip=joint(hips,'fg_'+label+'_hip',side*.093,-.014);
    const knee=joint(hip,'fg_'+label+'_knee',0,-thigh);
    const leg=fit(hip,'Continuous fitted canvas leg',
      [[-.595,.057,.063],[-.489,.059,.062],[-.436,.060,.060],[-.405,.063,.062],
       [-.365,.065,.068],[-.237,.074,.081],[-.110,.081,.081],[-.019,.084,.076],[.047,.081,.073]],pants,10);
    leg.transition={joint:knee,pivot:-thigh,range:.109};
    fit(knee,'Tapered leather boot shaft',[[-.378,.045,.053],[-.302,.051,.058],
        [-.211,.063,.067],[-.128,.065,.060],[-.079,.065,.064]],leather,10);
    plate(knee,'Angular knee cop',
      [[-.049,.022],[0,.047],[.047,.022],[.052,-.025],[.019,-.059],[-.027,-.059],[-.052,-.029]],
      .027,.027,steel,0,-.03,.056);
    fit(knee,'Boot shaft fastening',[[-.131,.068,.066],[-.109,.071,.068]],edges,9);
    const foot=joint(knee,'fg_'+label+'_foot',0,-shin);
    fit(foot,'Faceted toe and heel',[[-.080,.065,.12,.047],[-.060,.071,.122,.048],
        [-.019,.062,.105,.046],[.030,.051,.066,.016],[.058,.046,.051]],leather,10);
    fit(foot,'Welt and sole',[[-.084,.066,.121,.047],[-.071,.072,.125,.047]],wool,10);
    limbs.push({arm,forearm,hand,hip,knee,foot});
  }
  return {hips,torso,head,limbs,plate,steel,edges,leather,shieldPaint};
}

function settle(rig, time, phase, walk) {
  const {hips,torso,head,limbs}=rig;
  const cycle=phase*Math.PI*2, breath=Math.sin(time*Math.PI);
  hips.position.set(.014*(1-walk)+Math.sin(cycle)*.011*walk,
                     .883-.060*Math.abs(Math.cos(cycle))*walk-.018*walk+.003*breath*(1-walk),0);
  torso.rotation.set(.029+.037*walk,.10+.092*Math.sin(cycle)*walk,-.042+.036*Math.cos(cycle)*walk);
  head.rotation.set(-.032,-.10-.057*Math.sin(cycle)*walk,.04);
  for(let i=0;i<2;i++){
    const {arm,forearm,hand,hip,knee,foot}=limbs[i];
    const t=(phase+i*.5)%1, reach=stride*.58/2;
    const swing=(t-.58)/.42;
    const forward=(swing<=0 ? reach*(1-2*t/.58) : reach*(2*swing*swing*(3-2*swing)-1))*walk;
    const lift=swing>0 ? .105*Math.sin(swing*Math.PI)*walk:0;
    const z=forward+(i===1?.073:-.078)*(1-walk);
    const y=hips.position.y+hip.position.y-.084-lift;
    const length=Math.min(thigh+shin-.003,Math.hypot(y,z));
    const angle=Math.acos(MathUtils.clamp((thigh*thigh+length*length-shin*shin)/(2*thigh*length),-1,1));
    hip.rotation.set(Math.atan2(-z,y)-angle,0,(i===0?-1:1)*.065*(1-walk));
    knee.rotation.set(Math.PI-Math.acos(MathUtils.clamp((thigh*thigh+shin*shin-length*length)/(2*thigh*shin),-1,1)),0,0);
    foot.rotation.set(-hip.rotation.x-knee.rotation.x+(swing>0?.24*Math.sin(2*Math.PI*swing)*walk:0),0,
                      -hip.rotation.z);
    if(i===1){
      arm.quaternion.setFromUnitVectors(down,new Vector3(.053,-.190,.101+.018*Math.sin(cycle)*walk).normalize());
      const folded=new Vector3(-.184,.078,.080).normalize()
        .applyQuaternion(arm.quaternion.clone().invert());
      forearm.quaternion.setFromUnitVectors(down,folded);
      hand.rotation.set(-.12,.22,.04);
    }else{
      arm.rotation.set(.14+.26*Math.sin(cycle)*walk,0,-.12);
      forearm.rotation.set(-.33-.10*Math.cos(cycle)*walk,0,.09);
      hand.rotation.set(.04,0,0);
    }
  }
}

function mountShield(root, rig) {
  const {plate,steel,edges,leather,shieldPaint,limbs}=rig;
  const shield=new Group();
  shield.name='Slagwall shield · left forearm mount';
  shield.position.set(.135,1.133,.303);
  shield.rotation.set(.035,.13,-.13,'YXZ');
  root.add(shield);
  const outline=[[-.180,.169],[-.124,.222],[.106,.222],[.182,.169],[.174,-.093],
                 [.086,-.185],[0,-.222],[-.101,-.181],[-.176,-.096]];
  plate(shield,'Copper-banded shield',outline,.030,.034,edges,0,0,0);
  plate(shield,'Quenched inner field',outline.map(([x,y])=>[x*.91,y*.91]),.016,.040,steel,0,0,.013);
  plate(shield,'Inset kiln enamel',outline.map(([x,y])=>[x*.79,y*.81]),.010,.041,shieldPaint,0,0,.028);
  const diamond=[[-.063,0],[0,.079],[.063,0],[0,-.079]];
  plate(shield,'Raised ember boss',diamond,.022,.028,edges,0,.008,.069);
  plate(shield,'Left leather forearm loop',[[-.028,.063],[.028,.063],[.030,-.063],[-.030,-.063]],
        .043,.005,leather,.034,.011,-.051).rotation.z=-1.10;
  plate(shield,'Left hand grip',[[-.014,.042],[.014,.042],[.014,-.042],[-.014,-.042]],
        .040,.006,leather,-.073,.02,-.066).rotation.z=1.1;
  root.updateMatrixWorld(true);
  limbs[1].forearm.attach(shield);
}

function bake(root, bones, rig) {
  const clips=[];
  for(const [name,duration,walk] of [['Idle',4,0],['Walk',1.05,1]]){
    const times=[],positions=[],values=bones.map(()=>[]);
    const frames=Math.ceil(duration*30);
    for(let i=0;i<=frames;i++){
      const phase=i/frames;
      settle(rig,duration*phase,phase%1,walk);
      times.push(duration*phase);
      positions.push(...rig.hips.position.toArray());
      bones.forEach((b,j)=>values[j].push(...b.quaternion.toArray()));
    }
    const tracks=[new VectorKeyframeTrack('fg_pelvis.position',times,positions)];
    bones.forEach((joint,i)=>tracks.push(new QuaternionKeyframeTrack(joint.name+'.quaternion',times,values[i])));
    clips.push(new AnimationClip(name,duration,tracks));
  }
  settle(rig,0,0,0);
  root.updateMatrixWorld(true);
  return clips;
}

export async function buildOriginalForgeguard() {
  const faceTexture=await new TextureLoader().loadAsync(new URL('./forgeguard-face.png',import.meta.url).href);
  faceTexture.colorSpace=SRGBColorSpace;
  const root=new Group();
  root.name='Omnirigin Forgeguard — Karran';
  root.userData.walkCycleMeters=stride;
  root.userData.provenance='Original Omnirigin geometry, textures and motion. Tripo traveler used as visual benchmark only.';
  const rig=createGuardMesh(root,faceTexture);
  const mesh=bindMeshes(root);
  mesh.name='Karran_skinned_body_and_armor';
  root.add(mesh);
  settle(rig,0,0,0);
  mountShield(root,rig);
  const animations=bake(root,mesh.skeleton.bones,rig);
  return {root,animations};
}
