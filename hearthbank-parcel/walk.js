import { Raycaster, Vector3 } from 'three';

const radius = .29;
const step = .27;
const bodyHeight = 1.75;
const cellSize = 1.5;
const waterLevel = .12;
const probes = [[radius,0],[-radius,0],[0,radius],[0,-radius]];

function cell(value) {
  return Math.floor(value/cellSize);
}

function rasterize(index, triangle, margin) {
  const xs = triangle.points.map(point => point.x);
  const zs = triangle.points.map(point => point.z);
  for (let x=cell(Math.min(...xs)-margin); x<=cell(Math.max(...xs)+margin); x++) {
    for (let z=cell(Math.min(...zs)-margin); z<=cell(Math.max(...zs)+margin); z++) {
      const key = x+','+z;
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(triangle);
    }
  }
}

function floorHeight(points, x, z) {
  const [a,b,c] = points;
  const det = (b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
  const u = ((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/det;
  const v = ((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/det;
  const w = 1-u-v;
  // Cover narrow plank seams in the walking surface.
  const tolerance = .013/Math.abs(det);
  if (u < -tolerance*Math.hypot(b.x-c.x,b.z-c.z) ||
      v < -tolerance*Math.hypot(a.x-c.x,a.z-c.z) ||
      w < -tolerance*Math.hypot(a.x-b.x,a.z-b.z)) return null;
  return u*a.y+v*b.y+w*c.y;
}

function clipHeight(points, y, sign) {
  const result = [];
  for (let i=0; i<points.length; i++) {
    const a=points[i], b=points[(i+1)%points.length];
    const da=(a.y-y)*sign, db=(b.y-y)*sign;
    if (da>=0) result.push(a);
    if ((da<0 && db>0) || (da>0 && db<0)) result.push(a.clone().lerp(b, da/(da-db)));
  }
  return result;
}

function overlapsBody(triangle, x, y, z) {
  if (triangle.top < y+.12 || triangle.bottom > y+bodyHeight) return false;
  const polygon = clipHeight(clipHeight(triangle.points,y+.12,1),y+bodyHeight,-1);
  let positive=false, negative=false, area=0;
  for (let i=0; i<polygon.length; i++) {
    const a=polygon[i], b=polygon[(i+1)%polygon.length];
    const dx=b.x-a.x, dz=b.z-a.z;
    const px=x-a.x, pz=z-a.z;
    const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz || 1)));
    if ((px-t*dx)**2+(pz-t*dz)**2 < radius**2) return true;
    const side=dx*pz-dz*px;
    positive ||= side>1e-8;
    negative ||= side< -1e-8;
    area += a.x*b.z-a.z*b.x;
  }
  return Math.abs(area)>1e-7 && !(positive && negative);
}

export function createWalkCollision(scene) {
  const floors = new Map();
  const solids = new Map();
  const cameraMeshes = [];
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (!object.isMesh || ['Pine needles','Cloth'].includes(object.material.name)) return;
    let owner = object;
    while (owner && !owner.userData.collision) owner = owner.parent;
    if (!owner) return;
    cameraMeshes.push(object);
    const {index, attributes:{position}} = object.geometry;
    const count = index?.count ?? position.count;
    for (let i=0; i<count; i+=3) {
      const points = [i,i+1,i+2].map(vertex => new Vector3()
        .fromBufferAttribute(position,index ? index.getX(vertex) : vertex)
        .applyMatrix4(object.matrixWorld));
      if (owner.userData.collision==='floor') {
        const [a,b,c] = points;
        const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        if (normal.y>.66) rasterize(floors,{points},.02);
      } else {
        rasterize(solids,{points,label:owner.name.replaceAll('_',' '),
          bottom:Math.min(...points.map(point=>point.y)),
          top:Math.max(...points.map(point=>point.y))},radius);
      }
    }
  });

  function support(x, z, low, high) {
    let best = null;
    for (const triangle of floors.get(cell(x)+','+cell(z)) ?? []) {
      const y = floorHeight(triangle.points,x,z);
      if (y!==null && y>waterLevel+.035 && y>=low && y<=high && (best===null || y>best)) best=y;
    }
    return best;
  }

  function spawn(x,z) {
    const y = support(x,z,-Infinity,Infinity);
    return y===null ? null : {x,y,z};
  }

  function attempt(position, dx, dz) {
    const x = position.x+dx, z = position.z+dz;
    const y = support(x,z,position.y-step,position.y+step);
    if (y===null || probes.some(([ox,oz])=>support(x+ox,z+oz,y-.35,y+step)===null)) {
      return {position,blocked:'Steep ground, water, or parcel edge'};
    }
    for (const triangle of solids.get(cell(x)+','+cell(z)) ?? []) {
      if (overlapsBody(triangle,x,y,z)) return {position,blocked:triangle.label};
    }
    return {position:{x,y,z},blocked:null};
  }

  function move(position, dx, dz) {
    const count = Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
    let blocked = null;
    for (let i=0; i<count; i++) {
      const result = attempt(position,dx/count,dz/count);
      if (!result.blocked) {
        position = result.position;
        continue;
      }
      blocked = result.blocked;
      if (dx) position = attempt(position,dx/count,0).position;
      if (dz) position = attempt(position,0,dz/count).position;
    }
    return {position,blocked};
  }

  const sight = new Raycaster();
  const travel = new Vector3();
  const side = new Vector3();
  const origin = new Vector3();
  const up = new Vector3(0,1,0);
  function cameraDistance(focus, desired) {
    const distance = travel.subVectors(desired,focus).length();
    travel.divideScalar(distance);
    side.crossVectors(travel,up).normalize();
    let allowed = distance;
    for (const offset of [0,-.15,.15]) {
      origin.copy(focus).addScaledVector(side,offset);
      sight.set(origin,travel);
      sight.far = allowed;
      const hit = sight.intersectObjects(cameraMeshes,false)[0];
      if (hit) allowed = Math.max(.17,hit.distance-.16);
    }
    return allowed;
  }
  function footHeight(x,y,z) {
    return support(x,z,y-.22,y+.22) ?? y;
  }
  return {spawn,move,cameraDistance,footHeight};
}
