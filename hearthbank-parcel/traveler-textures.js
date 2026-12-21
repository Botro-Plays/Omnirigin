import { CanvasTexture, SRGBColorSpace } from 'three';

export function paintTravelerTextures() {
  function texture(stops, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const base = ctx.createLinearGradient(0,0,0,256);
    stops.forEach(([y,color]) => base.addColorStop(y,color));
    ctx.fillStyle=base;
    ctx.fillRect(0,0,256,256);
    function shape(path,color) {
      ctx.fillStyle=color;
      ctx.fill(new Path2D(path));
    }
    function line(path,color,width=1) {
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.lineCap='round';
      ctx.lineJoin='round';
      ctx.stroke(new Path2D(path));
    }
    function shade(x,y,radius,color) {
      const fade=ctx.createRadialGradient(x,y,2,x,y,radius);
      fade.addColorStop(0,color);
      fade.addColorStop(1,'#0000');
      ctx.fillStyle=fade;
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    paint({ctx,shape,line,shade});
    const result = new CanvasTexture(canvas);
    result.colorSpace=SRGBColorSpace;
    return result;
  }

  const face=texture([[0,'#a47352'],[.41,'#c3936c'],[.67,'#b9855b'],[1,'#815438']],
    ({ctx,shape,line,shade})=>{
      shade(64,96,65,'#f5c59588');
      shade(32,114,35,'#713b3077');
      shade(97,114,35,'#713b3077');
      shade(41,158,27,'#d9896566');
      shade(87,158,27,'#d9896566');
      shade(65,218,32,'#644e4644');
      for (const side of [-1,1]) {
        ctx.save();
        ctx.translate(64,0);
        ctx.scale(side,1);
        shape('M 6 115 Q 15 103 27 111 L 32 118 Q 17 126 7 121Z','#8a563e');
        shape('M 8 116 Q 17 110 28 116 Q 21 123 11 120Z','#e0c2a2');
        shape('M 15 114 Q 18 112 22 114 L 22 120 Q 17 123 14 119Z','#514939');
        shape('M 17 114 L 19 114 L 20 119 L 16 119Z','#27211c');
        shape('M 17 115 L 19 115 L 18 117Z','#e7d19e');
        line('M 8 116 Q 17 109 28 116','#49312a',2);
        line('M 9 103 Q 19 97 29 106','#5c392c',3.5);
        shape('M 31 131 Q 27 150 19 160 L 33 153 L 40 145Z','#a3614a7a');
        ctx.restore();
      }
      shade(64,141,19,'#ffcc9477');
      line('M 57 162 Q 60 164 64 163 Q 68 164 72 161','#6e4938',2.2);
      shape('M 48 194 Q 59 187 64 190 Q 68 188 80 194 Q 67 203 55 198Z','#92614e');
      line('M 50 194 Q 57 194 63 194 Q 71 195 78 193','#5e3a32',2.2);
      line('M 58 198 Q 64 200 70 197','#d49778',1.4);
      shade(78,209,12,'#593b3836');
    });

  const hair=texture([[0,'#4e3022'],[.42,'#654232'],[1,'#302522']],({line,shade})=>{
    for(let i=0;i<36;i++){
      const x=i*7;
      const bend=9+10*Math.sin(i*1.23);
      line('M '+x+' 244 Q '+(x+bend)+' 112 '+(x+23)+' -10',
           i%4===0 ? '#b184596b':'#271b1999',i%4===0 ? 2.5:1.8);
    }
    shade(79,62,78,'#c98f595a');
  });

  const tunic=texture([[0,'#78938f'],[.27,'#547773'],[.74,'#335052'],[1,'#273f41']],
    ({shape,line,shade})=>{
      for(const center of [64,192]) {
        shade(center,90,75,'#d1d3a362');
        shade(center-55,142,45,'#162d2e88');
        shade(center+55,142,45,'#162d2e88');
        shape('M '+(center-58)+' 16 L '+(center-44)+' 26 Q '+center+' 81 '+(center+44)+
             ' 26 L '+(center+58)+' 16 Q '+center+' 116 '+(center-58)+' 16 Z','#a49260');
        for(const side of [-1,1]) {
          line('M '+(center+side*47)+' 80 Q '+(center+side*36)+' 111 '+(center+side*47)+' 151 Q '+
               (center+side*31)+' 185 '+(center+side*37)+' 243','#263e40',4);
          line('M '+(center+side*45)+' 90 Q '+(center+side*30)+' 137 '+(center+side*42)+' 162',
               '#b1b28b56',2);
        }
        for(let y=88; y<204; y+=15) {
          line('M '+(center-25)+' '+(y+6)+' Q '+center+' '+(y-6)+' '+(center+28)+' '+(y+4),
               y%2===0 ? '#9fb29457':'#122e3060',2.2);
        }
      }
      shape('M 0 238 L 256 238 L 256 248 L 0 248Z','#9b8150');
      line('M 0 240 L 256 240','#dbc283',1.8);
    });

  const leather=texture([[0,'#9d7954'],[.20,'#73492e'],[.59,'#66422d'],[1,'#3d3028']],
    ({line,shade,shape})=>{
      for(const center of [65,194]) {
        shade(center,97,71,'#d8a46c78');
        shade(center,191,70,'#3228219a');
        line('M '+(center-40)+' 23 Q '+(center-33)+' 138 '+(center-38)+' 252','#3f2c27',3);
        line('M '+(center-36)+' 24 Q '+(center-29)+' 138 '+(center-34)+' 252','#c496596a',1.5);
        for(let i=0;i<6;i++){
          const y=78+i*17;
          line('M '+(center-23)+' '+(y+7)+' Q '+center+' '+(y-4)+' '+(center+21)+' '+y,
               i%2 ? '#c8905a73':'#3a25216a',2.4);
        }
      }
      shape('M 0 221 L 256 221 L 256 235 L 0 235Z','#554134');
      line('M 0 222 L 256 222','#a58966',2);
    });

  const steel=texture([[0,'#b3bcad'],[.25,'#778d86'],[.7,'#4c635e'],[1,'#304440']],
    ({line,shade,shape})=>{
      for (const center of [64,192]) {
        shade(center,74,74,'#f3eac18b');
        shade(center,208,64,'#132f318a');
        shape('M '+(center-41)+' 53 Q '+center+' 19 '+(center+41)+' 53 Q '+center+' 30 '+
              (center-41)+' 53Z','#d0cfab');
        line('M '+(center-37)+' 178 Q '+center+' 202 '+(center+38)+' 173','#c2c3a6',3);
        for(let i=0;i<11;i++){
          const x=center-35+i*6, y=78+(i*43)%91;
          line('M '+x+' '+y+' l 8 -11','#e6e1c14a',1.1);
        }
      }
      line('M 0 227 L 256 227','#b2ac8c',3);
    });
  const mantle=texture([[0,'#a87758'],[.32,'#905940'],[.78,'#653d31'],[1,'#55332b']],
    ({line,shade,shape})=>{
      for(let i=0;i<13;i++){
        const x=i*21;
        shade(x,121,28,i%2 ? '#edb08046':'#422a2375');
        line('M '+x+' 38 Q '+(x-11)+' 99 '+(x+2)+' 205','#4527247a',3);
        line('M '+(x+3)+' 51 Q '+(x-4)+' 120 '+(x+7)+' 182','#d0936e70',2);
      }
      shape('M 0 226 L 256 226 L 256 236 L 0 236Z','#55322b');
      line('M 0 228 L 256 228','#d4a775',2.6);
      line('M 0 235 L 256 235','#c1855c',1.4);
    });
  return {face,hair,tunic,leather,steel,mantle};
}
