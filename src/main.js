import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

document.querySelector('#app').innerHTML = `
  <div class="hud">
    <div class="brand">NEON <b>DISTRICT</b></div>
    <div class="mission"><small>현재 임무</small><strong id="mission">노란 빛 기둥으로 이동하세요</strong></div>
    <div class="bottom">
      <div class="stat"><span>상태</span><strong id="mode">도보</strong></div>
      <div class="stat"><span>속도</span><strong><i id="speed">0</i> km/h</strong></div>
    </div>
    <div class="controls"><span class="key">WASD</span> <span class="key">방향키</span> 이동 / 운전<br><span class="key">Shift</span> 달리기 &nbsp;<span class="key">F</span> 탑승·하차<br><span class="key">마우스</span> 카메라 회전</div>
    <div class="prompt" id="prompt"><span class="key">F</span> 스포츠카 탑승</div>
    <div class="crosshair"></div>
  </div>`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91c4df);
scene.fog = new THREE.Fog(0x91c4df, 75, 210);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 450);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.querySelector('#app').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xcde9ff, 0x45552d, 2.1));
const sun = new THREE.DirectionalLight(0xfff1cc, 3.2);
sun.position.set(-55, 80, 25); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = sun.shadow.camera.bottom = -90; sun.shadow.camera.right = sun.shadow.camera.top = 90;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: 0x5d884c, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const obstacles = [];
const box = (w,h,d,color,x,y,z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color, roughness:.82}));
  m.position.set(x,y,z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
};

// Road grid
const asphalt = new THREE.MeshStandardMaterial({color:0x262c35, roughness:.92});
[-52,0,52].forEach(x => { const r=new THREE.Mesh(new THREE.PlaneGeometry(16,180),asphalt); r.rotation.x=-Math.PI/2; r.position.set(x,.025,0); r.receiveShadow=true; scene.add(r); });
[-52,0,52].forEach(z => { const r=new THREE.Mesh(new THREE.PlaneGeometry(180,16),asphalt); r.rotation.x=-Math.PI/2; r.position.set(0,.03,z); r.receiveShadow=true; scene.add(r); });
const stripeMat = new THREE.MeshBasicMaterial({color:0xffd84a});
for(let n=-80;n<=80;n+=8){
  [-52,0,52].forEach(x=>{const s=new THREE.Mesh(new THREE.PlaneGeometry(.18,4),stripeMat);s.rotation.x=-Math.PI/2;s.position.set(x,.045,n);scene.add(s)});
  [-52,0,52].forEach(z=>{const s=new THREE.Mesh(new THREE.PlaneGeometry(4,.18),stripeMat);s.rotation.x=-Math.PI/2;s.position.set(n,.05,z);scene.add(s)});
}

// City blocks and windows
const buildingColors=[0xb95861,0xe4c381,0x7798a8,0x8b789e,0xd27651,0x667b72];
for(const bx of [-78,-26,26,78]) for(const bz of [-78,-26,26,78]) {
  if (Math.abs(bx)===26 && Math.abs(bz)===26) continue;
  const w=22+Math.random()*12,d=22+Math.random()*12,h=10+Math.random()*30;
  const b=box(w,h,d,buildingColors[Math.floor(Math.random()*buildingColors.length)],bx,h/2,bz); obstacles.push({x:bx,z:bz,rx:w/2+1,rz:d/2+1});
  const roof=box(w*.25,1.2,d*.25,0x404b55,bx,h+.6,bz);
  for(let yy=4;yy<h-2;yy+=4) for(const side of [-1,1]){
    const win=box(w*.62,.8,.08,0xbfe9f4,bx,yy,bz+side*(d/2+.05)); win.material.emissive.setHex(0x274554);
  }
}

// Central park details
for(let i=0;i<14;i++){
  const a=i/14*Math.PI*2, x=Math.cos(a)*21,z=Math.sin(a)*21;
  box(.8,4,.8,0x6d462e,x,2,z); const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.5,1),new THREE.MeshStandardMaterial({color:0x39844b})); crown.position.set(x,5,z); crown.castShadow=true; scene.add(crown);
}
const fountain=new THREE.Mesh(new THREE.CylinderGeometry(6,7,1,32),new THREE.MeshStandardMaterial({color:0x9ba4aa})); fountain.position.y=.5; fountain.receiveShadow=true; scene.add(fountain);
const water=new THREE.Mesh(new THREE.CylinderGeometry(5.2,5.2,.25,32),new THREE.MeshStandardMaterial({color:0x35bddd,metalness:.2,roughness:.15}));water.position.y=1.05;scene.add(water);
obstacles.push({x:0,z:0,rx:7,rz:7});

function makeCharacter(color=0xff3c77){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.65,1.15,5,10),new THREE.MeshStandardMaterial({color})); body.position.y=1.45; body.castShadow=true; g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),new THREE.MeshStandardMaterial({color:0xf0b99b})); head.position.y=2.75;head.castShadow=true;g.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x1b1520}));hair.position.y=2.86;g.add(hair);
  return g;
}
const player=new THREE.Group();
const playerFallback=makeCharacter();
player.add(playerFallback);
player.position.set(-8,0,9);
scene.add(player);

let playerMixer=null;
let playerActions={};
let activePlayerAction=null;
let playerMoving=false;

function setPlayerAnimation(name){
  const next=playerActions[name];
  if(!next||next===activePlayerAction)return;
  next.reset().fadeIn(.18).play();
  if(activePlayerAction)activePlayerAction.fadeOut(.18);
  activePlayerAction=next;
}

new GLTFLoader().load('/models/Soldier.glb',gltf=>{
  const model=gltf.scene;
  model.traverse(child=>{
    if(child.isMesh){child.castShadow=true;child.receiveShadow=true;}
  });

  // 모델 크기와 원점을 게임의 캐릭터 컨테이너에 자동 정렬한다.
  const rawBounds=new THREE.Box3().setFromObject(model);
  const modelHeight=rawBounds.max.y-rawBounds.min.y;
  model.scale.setScalar(3.1/modelHeight);
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  model.position.set(
    -(bounds.min.x+bounds.max.x)/2,
    -bounds.min.y,
    -(bounds.min.z+bounds.max.z)/2
  );
  model.rotation.y=Math.PI;
  playerFallback.visible=false;
  player.add(model);

  if(gltf.animations.length){
    playerMixer=new THREE.AnimationMixer(model);
    playerActions=Object.fromEntries(gltf.animations.map(clip=>[clip.name,playerMixer.clipAction(clip)]));
    setPlayerAnimation('Idle');
  }
},undefined,error=>console.warn('Character model fallback in use:',error));

function makeCar(color=0x20d6d6){
  const g=new THREE.Group();
  const body=box(0,0,0,0,0,0,0); scene.remove(body);
  const base=new THREE.Mesh(new THREE.BoxGeometry(2.4,.65,4.7),new THREE.MeshStandardMaterial({color,metalness:.25,roughness:.32}));base.position.y=.78;base.castShadow=true;g.add(base);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.9,.7,2.25),new THREE.MeshStandardMaterial({color:0x23384a,metalness:.55,roughness:.18}));cabin.position.set(0,1.42,-.18);cabin.castShadow=true;g.add(cabin);
  const wheelMat=new THREE.MeshStandardMaterial({color:0x101216});
  for(const x of [-1.18,1.18]) for(const z of [-1.45,1.45]) {const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.32,14),wheelMat);w.rotation.z=Math.PI/2;w.position.set(x,.48,z);w.castShadow=true;g.add(w)}
  const lightMat=new THREE.MeshStandardMaterial({color:0xfff4b0,emissive:0xffdd88,emissiveIntensity:2});
  for(const x of [-.72,.72]){const l=new THREE.Mesh(new THREE.BoxGeometry(.38,.25,.08),lightMat);l.position.set(x,.85,2.36);g.add(l)}
  return g;
}
const car=makeCar();car.position.set(-4.5,0,9);car.rotation.y=Math.PI/2;scene.add(car);
const traffic=[];
[[52,-60,0x5468ff],[0,-68,0xffaa35],[-52,62,0xffffff]].forEach(([x,z,c],i)=>{const v=makeCar(c);v.scale.setScalar(.88);v.position.set(x,0,z);v.rotation.y=i===1?Math.PI/2:0;scene.add(v);traffic.push({mesh:v,axis:i===1?'x':'z',dir:i===2?-1:1,speed:5+i});});

const npcs=[];
for(let i=0;i<9;i++){const n=makeCharacter(buildingColors[i%buildingColors.length]);n.scale.setScalar(.82);n.position.set((Math.random()-.5)*80,0,(Math.random()-.5)*80);scene.add(n);npcs.push({mesh:n,angle:Math.random()*6.28,speed:.5+Math.random()*.7});}

// Mission beam
const marker=new THREE.Group(); marker.position.set(52,0,-36); scene.add(marker);
const ring=new THREE.Mesh(new THREE.TorusGeometry(2.5,.13,10,36),new THREE.MeshBasicMaterial({color:0xf7ff3c}));ring.rotation.x=Math.PI/2;ring.position.y=.18;marker.add(ring);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.4,2.7,18,24,1,true),new THREE.MeshBasicMaterial({color:0xf7ff3c,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=9;marker.add(beam);

const keys={}; let driving=false,carSpeed=0,camYaw=.75,camPitch=.34,dragging=false,lastX=0,lastY=0,missionDone=false;
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if (e.code.startsWith('Arrow')) e.preventDefault();
  if(e.code==='KeyF'&&!e.repeat)toggleVehicle();
});
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{if(!dragging)return;camYaw-=(e.clientX-lastX)*.005;camPitch=Math.max(.12,Math.min(.7,camPitch-(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY});

function toggleVehicle(){
  if(!driving && player.position.distanceTo(car.position)<4.2){driving=true;player.visible=false;document.querySelector('#mode').textContent='운전';}
  else if(driving){driving=false;player.visible=true;player.position.copy(car.position).add(new THREE.Vector3(2.4,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),car.rotation.y));document.querySelector('#mode').textContent='도보';}
}
function collides(p,r=.6){if(Math.abs(p.x)>91||Math.abs(p.z)>91)return true;return obstacles.some(o=>Math.abs(p.x-o.x)<o.rx+r&&Math.abs(p.z-o.z)<o.rz+r)}
function updatePlayer(dt){
  playerMoving=false;
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0), side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0); if(!forward&&!side)return;
  const dir=new THREE.Vector3(side,0,forward).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),camYaw); const next=player.position.clone().addScaledVector(dir,dt*(keys.ShiftLeft?9:5));
  if(!collides(next)){
    playerMoving=true;
    player.position.copy(next);
    player.rotation.y=Math.atan2(dir.x,dir.z);
    if(playerFallback.visible)playerFallback.children[0].position.y=1.45+Math.sin(performance.now()*.012)*.08;
  }
}
function updateCar(dt){
  const gas=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);carSpeed+=gas*18*dt;carSpeed*=Math.pow(.84,dt*10);carSpeed=THREE.MathUtils.clamp(carSpeed,-9,24);
  if(keys.Space)carSpeed*=Math.pow(.45,dt*10);
  const steer=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);if(Math.abs(carSpeed)>.25)car.rotation.y+=steer*dt*1.5*Math.sign(carSpeed)*(Math.min(Math.abs(carSpeed),8)/8);
  const next=car.position.clone();next.x+=Math.sin(car.rotation.y)*carSpeed*dt;next.z+=Math.cos(car.rotation.y)*carSpeed*dt;
  if(collides(next,1.35))carSpeed*=-.22;else car.position.copy(next);
}
function updateCamera(dt){
  const target=driving?car.position:player.position;const dist=driving?10:7;const desired=target.clone().add(new THREE.Vector3(Math.sin(camYaw)*Math.cos(camPitch)*dist,Math.sin(camPitch)*dist+2,Math.cos(camYaw)*Math.cos(camPitch)*dist));camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+(driving?1:1.6),target.z);
}

const clock=new THREE.Clock();
function animate(){
  const dt=Math.min(clock.getDelta(),.05);if(driving){playerMoving=false;updateCar(dt)}else updatePlayer(dt);updateCamera(dt);
  if(playerMixer){
    setPlayerAnimation(playerMoving?(keys.ShiftLeft?'Run':'Walk'):'Idle');
    playerMixer.update(dt);
  }
  traffic.forEach(t=>{t.mesh.position[t.axis]+=t.dir*t.speed*dt;if(t.mesh.position[t.axis]>86)t.mesh.position[t.axis]=-86;if(t.mesh.position[t.axis]<-86)t.mesh.position[t.axis]=86;});
  npcs.forEach((n,i)=>{n.angle+=Math.sin(performance.now()*.0002+i)*.003;const next=n.mesh.position.clone();next.x+=Math.sin(n.angle)*n.speed*dt;next.z+=Math.cos(n.angle)*n.speed*dt;if(collides(next)||Math.random()<.002)n.angle+=Math.PI*(.4+Math.random());else{n.mesh.position.copy(next);n.mesh.rotation.y=n.angle}});
  ring.rotation.z+=dt;beam.material.opacity=.12+Math.sin(performance.now()*.004)*.05;
  const active=driving?car:player;const dist=active.position.distanceTo(marker.position);
  if(dist<5&&!missionDone){missionDone=true;document.querySelector('#mission').textContent='완료! 도시를 자유롭게 탐험하세요';document.querySelector('#mission').classList.add('flash');marker.visible=false;}
  const near=!driving&&player.position.distanceTo(car.position)<4.2;const prompt=document.querySelector('#prompt');prompt.classList.toggle('show',near||driving);prompt.innerHTML=driving?'<span class="key">F</span> 차량에서 내리기':'<span class="key">F</span> 스포츠카 탑승';
  document.querySelector('#speed').textContent=driving?Math.round(Math.abs(carSpeed)*5):0;
  renderer.render(scene,camera);requestAnimationFrame(animate);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
