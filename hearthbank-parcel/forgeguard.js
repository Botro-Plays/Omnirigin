import {
  BufferGeometry, CanvasTexture, CylinderGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, SRGBColorSpace, ShapeUtils, Vector2, Vector3
} from 'three';

// Authored in meters against the Traveler's exported ready pose.
export function equipForgeguard(scene) {
  scene.updateMatrixWorld(true);
  function material(name, stops, metalness=0) {
    const canvas = document.createElement('canvas');
    canvas.width=canvas.height=256;
    const g=canvas.getContext('2d');
    const gradient=g.createLinearGradient(0,0,30,256);
    stops.forEach(([t,color])=>gradient.addColorStop(t,color));
    g.fillStyle=gradient;
    g.fillRect(0,0,256,256);
    let seed=711;
    const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    for(let i=0;i<1000;i++){
      const x=random()*256,y=random()*256;
      g.fillStyle=i%2 ? '#f5deae0f' : '#170f0928';
      g.fillRect(x,y,1+random()*4,1+random()*2);
    }
    if(metalness>0) {
      for(let i=0;i<38;i++){
        const x=random()*256,y=random()*256;
        g.strokeStyle=i%3 ? '#312c2555' : '#f7e1b24a';
        g.lineWidth=.6+random();
        g.beginPath();
        g.moveTo(x,y);
        g.lineTo(x+4+random()*20,y-2-random()*11);
        g.stroke();
      }
    }
    const map=new CanvasTexture(canvas);
    map.colorSpace=SRGBColorSpace;
    return new MeshStandardMaterial({name,map,roughness:metalness ? .68 : .91,metalness});
  }
  const iron=material('Forgeguard · blued hammered steel',[[0,'#a2a9a3'],[.42,'#657776'],[1,'#343d40']],.29);
  const brass=material('Forgeguard · worn brass',[[0,'#d7ac69'],[.42,'#a77c48'],[1,'#65523b']],.26);
  const shadow=material('Forgeguard · darkened edges',[[0,'#77736a'],[1,'#333530']],.18);
  const paint=material('Forgeguard · oxblood enamel',[[0,'#ad5b44'],[.40,'#77372d'],[1,'#482822']]);
  const leather=material('Forgeguard · saddle leather',[[0,'#876143'],[.46,'#5e412e'],[1,'#342923']]);
  const cloth=material('Forgeguard · madder wool',[[0,'#a75f45'],[.45,'#804532'],[1,'#573125']]);

  function plate(parent,name,outline,depth,crown,surface,edging=brass,bevel=.11) {
    let rim=outline.map(p=>new Vector2(...p));
    if(ShapeUtils.isClockWise(rim)) rim.reverse();
    const center=rim.reduce((sum,p)=>sum.add(p),new Vector2()).multiplyScalar(1/rim.length);
    const inner=rim.map(p=>p.clone().lerp(center,bevel));
    const points=[],indices=[],uv=[];
    const size=rim.reduce((m,p)=>Math.max(m,Math.abs(p.x-center.x),Math.abs(p.y-center.y)),.001);
    function vertex(p,z) {
      points.push(p.x,p.y,z);
      uv.push(.5+(p.x-center.x)/(2*size),.5+(p.y-center.y)/(2*size));
    }
    rim.forEach(p=>vertex(p,-depth));
    rim.forEach(p=>vertex(p,0));
    inner.forEach(p=>vertex(p,depth*.43));
    vertex(center,depth*.43+crown);
    const n=rim.length;
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      indices.push(i,j,j+n,i,j+n,i+n,i+n,j+n,j+2*n,i+n,j+2*n,i+2*n);
    }
    const edgingCount=indices.length;
    for(let i=0;i<n;i++)indices.push(2*n+i,2*n+(i+1)%n,3*n);
    ShapeUtils.triangulateShape(rim,[]).forEach(([a,b,c])=>indices.push(c,b,a));
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(points,3));
    geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.addGroup(0,edgingCount,0);
    geometry.addGroup(edgingCount,indices.length-edgingCount,1);
    geometry.computeVertexNormals();
    const mesh=new Mesh(geometry,[edging,surface]);
    mesh.name=name;
    parent.add(mesh);
    return mesh;
  }

  function forgeMark(parent,x,y,z,scale) {
    const mark=new Group();
    mark.position.set(x,y,z);
    mark.scale.setScalar(scale);
    parent.add(mark);
    plate(mark,'Raised anvil insignia',
      [[-.079,.026],[.079,.026],[.056,.003],[.026,.003],[.018,-.021],[.044,-.032],
       [-.045,-.032],[-.019,-.020],[-.023,.003],[-.052,.008]],
      .006,.002,brass,shadow,.035);
  }

  function rivet(parent,x,y,z) {
    const mesh=new Mesh(new CylinderGeometry(.008,.010,.008,6),brass);
    mesh.name='Hex rivet';
    mesh.position.set(x,y,z);
    mesh.rotation.x=Math.PI/2;
    parent.add(mesh);
  }

  function fittings(name,boneName,place) {
    const gear=new Group();
    gear.name=name;
    scene.add(gear);
    place(gear);
    scene.updateMatrixWorld(true);
    const bone=scene.getObjectByName(boneName);
    if(!bone?.isBone) throw new Error('Missing equipment bone '+boneName);
    bone.attach(gear);
    return gear;
  }

  fittings('Anvil breastplate','spine_03',gear=>{
    const breast=plate(gear,'Ridged steel cuirass',
      [[-.181,.111],[-.106,.157],[0,.123],[.106,.157],[.181,.111],[.165,-.042],
       [.099,-.144],[0,-.171],[-.099,-.144],[-.165,-.042]],
      .025,.063,iron,brass);
    breast.position.set(.006,1.285,.119);
    forgeMark(gear,.006,1.325,.185,.52);
    for(const side of [-1,1]) {
      rivet(gear,.006+side*.137,1.371,.147);
      rivet(gear,.006+side*.141,1.251,.150);
    }
    const lower=plate(gear,'Segmented lower cuirass',
      [[-.14,.039],[.14,.039],[.119,-.041],[0,-.061],[-.119,-.041]],
      .018,.024,shadow,brass);
    lower.position.set(.009,1.092,.123);
  });

  fittings('Forgeguard tabard and buckle','pelvis',gear=>{
    const tabard=plate(gear,'Split-bottom madder tabard',
      [[-.079,.108],[.081,.108],[.077,-.115],[.037,-.169],[.001,-.136],
       [-.045,-.162],[-.075,-.112]],
      .005,.008,cloth,leather,.055);
    tabard.position.set(.011,.974,.137);
    tabard.rotation.x=-.12;
    forgeMark(gear,.011,.934,.147,.52);
    const buckle=plate(gear,'Hexagonal anvil buckle',
      [[-.054,.014],[-.035,.038],[.035,.038],[.054,.014],[.034,-.028],[-.034,-.028]],
      .01,.014,shadow,brass,.24);
    buckle.position.set(.010,1.034,.157);
  });

  for(const side of [-1,1]){
    const left=side>0;
    fittings(left?'Shield-side pauldron':'Sword-side pauldron',left?'upperarm_l':'upperarm_r',gear=>{
      const shoulder=plate(gear,'Forged angular shoulder shell',
        [[-.105,.027],[-.064,.092],[.059,.096],[.111,.054],[.110,-.048],[.047,-.105],[-.082,-.075]],
        .026,.043,iron,brass,.16);
      shoulder.position.set(left?.204:-.18,1.420,left?.016:.013);
      shoulder.rotation.y=side*.55;
      shoulder.rotation.z=side*-.23;
      shoulder.scale.setScalar(left?1.15:.94);
      const upper=plate(gear,'Shoulder overlapping outer lamella',
        [[-.075,.018],[.062,.059],[.088,.029],[.054,-.035],[-.063,-.048]],
        .021,.015,shadow,brass);
      upper.position.set(left?.257:-.232,1.431,-.092);
      upper.rotation.y=side*1.35;
      upper.rotation.x=.20;
    });
    fittings(left?'Left forge vambrace':'Right forge vambrace',left?'lowerarm_l':'lowerarm_r',gear=>{
      const bracer=plate(gear,'Ribbed forearm splint',
        [[-.055,.063],[.040,.075],[.059,.041],[.040,-.068],[-.036,-.065],[-.055,-.033]],
        .014,.023,iron,brass);
      bracer.position.set(left?.250:-.223,left?1.071:1.066,left?.041:.006);
      bracer.rotation.y=side*.28;
      bracer.rotation.z=side*.10;
    });
  }

  fittings('Slagwall shield harness','spine_03',gear=>{
    const shield=new Group();
    shield.name='Slagwall shield';
    shield.position.set(.015,1.196,-.242);
    shield.rotation.set(-.11,Math.PI,-.13,'YXZ');
    gear.add(shield);
    const rim=[[-.192,.202],[-.104,.275],[.104,.275],[.192,.202],[.176,-.119],
               [.103,-.215],[0,-.282],[-.103,-.215],[-.176,-.119]];
    plate(shield,'Deep steel shield rim',rim,.036,.026,shadow,brass,.13);
    const field=plate(shield,'Red enamel shield face',rim.map(([x,y])=>[x*.82,y*.87]),
                      .014,.053,paint,iron,.11);
    field.position.z=.019;
    forgeMark(shield,0,.033,.078,1.18);
    for(const side of [-1,1]){
      for(const y of [.171,.021,-.121]) rivet(shield,side*(y<0?.142:.157),y,.029);
      const harness=plate(gear,'Leather back harness',
        [[-.020,.150],[.020,.150],[.021,-.146],[-.021,-.146]],.020,.007,leather,shadow,.04);
      harness.position.set(.015+side*.071,1.232,-.183);
      harness.rotation.z=side*.18;
    }
  });
  scene.updateMatrixWorld(true);
  return scene;
}
