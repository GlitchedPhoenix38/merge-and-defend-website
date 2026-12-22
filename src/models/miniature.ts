import * as THREE from 'three';
import type { TowerId } from '../data/towers';

// Small three-dimensional studies of the eight base silhouettes. Keep the
// painted game illustrations for the exact level and specialization details.
export function miniature(id: TowerId) {
  const root = new THREE.Group();
  const wood = 0x914321, oak = 0xc47736, steel = 0x293542, gold = 0xe6a44b;
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  function part(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({
      color, roughness: .55, metalness: color === gold || color === steel ? .42 : 0, flatShading: true,
    }));
    const mesh = new THREE.Mesh(shape, materials.get(color));
    mesh.position.set(x,y,z);
    root.add(mesh);
    return mesh;
  }
  function box(c: number, w: number, h: number, d: number, x: number, y: number, z: number) {
    return part(new THREE.BoxGeometry(w,h,d), c,x,y,z);
  }
  function drum(c: number, top: number, bottom: number, h: number, y: number, x=0,z=0) {
    return part(new THREE.CylinderGeometry(top,bottom,h,24),c,x,y,z);
  }
  function orb(c: number, r: number, y: number, x=0,z=0) {
    return part(new THREE.SphereGeometry(r,20,14),c,x,y,z);
  }
  function barrel(c: number, r: number, length: number, y: number, z: number) {
    drum(c,r,r,length,y,0,z).rotation.x = Math.PI/2;
  }
  drum(0xbba884,1,.93,.14,.06);
  drum(0xe7d5a9,.96,1,.07,.16);
  if (id === 'archer') {
    for (const x of [-1,1]) for (const z of [-1,1]) {
      box(wood,.18,1.12,.18,x*.49,.73,z*.49).rotation.z = x*.12;
      box(oak,.13,.59,.13,x*.59,1.48,z*.59);
      box(gold,.15,.065,.15,x*.59,1.78,z*.59);
    }
    box(wood,1.42,.15,1.42,0,1.18,0);
    for (const side of [-1,1]) {
      box(oak,1.3,.18,.10,0,1.56,.59*side);
      box(oak,.10,.18,1.3,.59*side,1.56,0);
      box(wood,1,.11,.10,0,.59,.47*side);
      box(oak,.065,1,.065,side*.17,.72,.66);
    }
    for(let i=0;i<5;i++) box(oak,.38,.048,.06,0,.31+i*.18,.66);
    orb(0x125836,.27,1.77);
    orb(0xf3bc80,.19,1.75,0,.13);
    for(const x of [-.07,.07]) orb(steel,.026,1.77,x,.31);
    part(new THREE.TorusGeometry(.34,.025,6,18,Math.PI),wood,.21,1.76,.28).rotation.y = Math.PI/2;
  } else if (id === 'cannon') {
    box(wood,1.05,.33,1.34,0,.6,0);
    for(const x of [-1,1]) {
      box(oak,.16,.55,1.15,x*.4,.88,0);
      for(const z of [-.43,.43]) {
        drum(wood,.29,.29,.16,.47,x*.58,z).rotation.z = Math.PI/2;
        drum(gold,.09,.09,.19,.47,x*.58,z).rotation.z = Math.PI/2;
      }
    }
    orb(steel,.4,1.15,0,-.36);
    barrel(steel,.39,1.21,1.15,.17);
    for(const z of [-.32,.7]) barrel(gold,.43,.13,1.15,z);
    barrel(0x090f15,.29,.02,1.15,.79);
  } else if (id === 'laser') {
    drum(steel,.62,.76,.32,.35);
    orb(0xd9e5e9,.72,1.12);
    barrel(steel,.44,.32,1.15,.56);
    barrel(gold,.36,.06,1.15,.74);
    orb(0x26ebfc,.25,1.15,0,.72);
  } else if (id === 'sniper') {
    drum(0x283e60,.86,.86,.16,.26);
    for(const x of [-1,1]) box(gold,.08,1,.08,x*.24,.76,.2).rotation.z=x*.43;
    barrel(steel,.13,1.9,1.22,.1);
    barrel(wood,.19,.8,1.22,-.48);
    box(wood,.15,.26,.16,0,1,-.35);
    barrel(steel,.12,.76,1.48,-.2);
    for(const z of [-.54,.1]) barrel(gold,.14,.08,1.48,z);
    barrel(gold,.16,.12,1.22,.78);
  } else if (id === 'lightning') {
    drum(0x524486,.48,.67,.34,.36);
    const coil = Array.from({length:81},(_,i) => new THREE.Vector3(.42*Math.sin(i*.19),.51+i*.018,.42*Math.cos(i*.19)));
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil),80,.073,8,false),0xd67232,0,0,0);
    orb(gold,.13,coil[80].y,coil[80].x,coil[80].z);
  } else if (id === 'ice-mage') {
    drum(steel,.62,.76,.34,.37);
    drum(0x28cacf,.4,.44,.04,.56);
    part(new THREE.OctahedronGeometry(.46),0x54dafd,0,1.42,0).scale.y=1.45;
  } else {
    const fire = id === 'fire-mage';
    orb(fire ? wood : steel,.72,.86).scale.y=.87;
    drum(0xb65a2e,.77,.62,.22,1.24);
    drum(gold,.8,.8,.07,1.37);
    drum(fire ? 0xe34912 : 0x9ce126,.69,.69,.04,1.41);
    if (fire) {
      for(const x of [-.23,0,.23]) part(new THREE.ConeGeometry(.19,x===0?.8:.45,8),x===0?0xff9d12:0xff5712,x,1.58,0).rotation.z=-x;
    } else {
      orb(0xc3ff26,.12,1.46,.16,.16);
      orb(0xc3ff26,.08,1.57,-.21);
    }
  }
  root.position.y=.43;
  return root;
}
