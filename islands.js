/* One orthographic scene, with the active island centred and its neighbours
   set back. All positions are in island units, independent of screen size. */
function createIslands(host, reduced){
  if (typeof THREE === 'undefined') return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({alpha:true, antialias:true});
  } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6,6,3,-3,.1,80);
  camera.position.z = 25;
  scene.add(new THREE.HemisphereLight(0xfff7ec,0xf1b4ff,.87));
  const key = new THREE.DirectionalLight(0xfff5e7,.86);
  key.position.set(-5,8,6);
  scene.add(key);

  const materials = new Map();
  function shape(parent, geometry, color, x,y,z){
    if (!materials.has(color)) materials.set(color,new THREE.MeshLambertMaterial({color,flatShading:true}));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  function group(parent,x=0,y=0,z=0){
    const g = new THREE.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  }
  const cube = new THREE.BoxGeometry();
  const sphere = new THREE.IcosahedronGeometry(1,1);
  function box(g,c,x,y,z,w,h,d){
    const m = shape(g,cube,c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function puff(g,c,x,y,z,w,h=w,d=w){
    const m = shape(g,sphere,c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function drum(g,c,x,y,z,top,bottom,h,n=16){
    return shape(g,new THREE.CylinderGeometry(top,bottom,h,n),c,x,y,z);
  }
  function rod(g,c,a,b,r){
    const delta = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const m = drum(g,c,...a,r,r,delta.length(),8);
    m.position.addScaledVector(delta,.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    return m;
  }
  const rose=0xff4877, plum=0x592968, gold=0xffb631, mint=0x32b89a, cream=0xfff0c6;
  function tree(g,x,z,size,color=mint){
    const t = group(g,x,0,z);
    t.scale.setScalar(size);
    drum(t,0x74394a,0,.36,0,.065,.09,.72,7);
    puff(t,color,0,.93,0,.42,.63,.42);
    puff(t,color,-.26,.79,.09,.28,.32,.3);
  }
  function cloud(parent,x,y,z,s){
    const g = group(parent,x,y,z);
    g.scale.setScalar(s);
    puff(g,0xfff6ff,0,0,0,1,.26,.5);
    puff(g,0xfff6ff,-.23,.24,0,.44,.4,.42);
    puff(g,0xfff6ff,.32,.14,0,.38,.34,.4);
    return g;
  }

  const islands = [0x595394,0x49c6ae,0x9ed950,0xffae84,0x635093,0xffbc60].map((surface,i)=>{
    const g = group(scene);
    drum(g,0x825085,0,-.82,0,1.66,.65,1.1,10);
    drum(g,0xba6994,0,-.34,0,1.94,1.66,.38,12);
    drum(g,surface,0,-.10,0,1.95,1.95,.22,32);
    for (let j=0;j<9;j++){
      const a = j*2.4, s = .25 + .18 * (j%3);
      drum(g,j%2 ? 0x77477d : 0xa96292,Math.sin(a)*1.12,-.85,Math.cos(a)*1.12,s,.03,s*1.8,5);
    }
    for (let j=0;j<8;j++){
      const a = .28 + j*.36;
      puff(g,j%3 ? mint : rose,Math.cos(a)*1.84,.04,Math.sin(a)*1.84,.14,.12,.15);
    }
    cloud(g,-1.56,-.95,.6,.55);
    cloud(g,1.51,-.6,.8,.7);
    return g;
  });

  // City lights: a stepped skyline, lit windows, taxi and a crescent.
  const city = islands[0];
  for (const [x,z,h,c] of [[-1.32,.1,1.12,rose],[-.97,-.6,1.85,0x7167cd],[-.29,-.65,2.48,0x2b73ac],[.4,-.74,1.65,0xfa678a],[1.08,-.45,2.08,0x7452ab],[1.37,.24,1.12,0x45bfc2],[-.5,.21,1.23,0x9255b3],[.35,.19,.94,0xff9357]]){
    box(city,c,x,h/2,z,.57,h,.62);
    box(city,cream,x,h,z,.61,.065,.68);
    box(city,c,x,h+.1,z,.39,.16,.41);
    for (let y=.3;y<h-.09;y+=.31){
      for(const side of [-1,1]) box(city,gold,x+side*.14,y,z+.32,.12,.16,.04);
      box(city,cream,x+.29,y,z,.035,.15,.26);
    }
  }
  rod(city,gold,[-.29,2.5,-.65],[-.29,3.07,-.65],.034);
  puff(city,rose,-.29,3.1,-.65,.09);
  box(city,0x483759,0,.04,1.04,2.89,.07,.58);
  const taxi = group(city,.15,.13,1.05);
  box(taxi,gold,0,.21,0,1.13,.31,.46);
  box(taxi,gold,0,.45,0,.67,.27,.41);
  for(const side of [-1,1]){
    box(taxi,0x423369,side*.166,.45,.215,.26,.17,.02);
    drum(taxi,0x302346,side*.36,.11,.22,.14,.14,.12).rotation.x=Math.PI/2;
    puff(taxi,cream,side*.36,.11,.3,.06);
  }
  tree(city,-1.42,.7,.56);
  tree(city,1.4,.73,.57,0xf54c88);

  // Fairground: a spinning wheel with independently upright gondolas.
  const fair = islands[1];
  const wheel = group(fair,-.3,1.55,-.25);
  for (const side of [-1,1]){
    rod(fair,plum,[side*.74-.3,0,-.03],[-.3,1.55,-.05],.085);
    shape(wheel,new THREE.TorusGeometry(side===1?1.19:1.05,.058,8,48),side===1?rose:cream,0,0,0);
  }
  const gondolas=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,x=Math.sin(a)*1.18,y=Math.cos(a)*1.18;
    rod(wheel,cream,[0,0,0],[x,y,0],.025);
    const seat=group(wheel,x,y,.14);
    puff(seat,[gold,mint,rose][i%3],0,-.08,0,.21,.18,.18);
    box(seat,cream,0,0,.14,.28,.095,.08);
    gondolas.push(seat);
  }
  puff(wheel,gold,0,0,.18,.27);
  const tent = group(fair,1.02,0,.64);
  drum(tent,cream,0,.35,0,.46,.5,.7);
  drum(tent,rose,0,.98,0,0,.66,.64);
  box(tent,plum,0,.23,.46,.34,.47,.04);
  for(let i=0;i<5;i++) puff(fair,[rose,gold,0x5595ee][i%3],-1.3+i*.14,.94+Math.sin(i)*.2,.85,.18,.25,.18);
  rod(fair,plum,[-1.1,0,.85],[-1.1,.9,.85],.025);

  const lake = islands[2];
  for(const [x,z,h] of [[-.72,-.64,2.5],[.25,-1,1.8],[1,-.5,1.34]]){
    drum(lake,0x499992,x,h/2,z,0,.93,h,7);
    drum(lake,0xfff7ff,x,h*.84,z,.01,.315,h*.34,7);
  }
  puff(lake,0x42ceff,.4,.02,.41,1.02,.065,1.18);
  for(let i=0;i<3;i++) box(lake,cream,.34+.22*Math.sin(i*3),.095,.6+i*.24,.39,.012,.046);
  tree(lake,-1.41,.09,.93,0x188367);
  tree(lake,1.43,.23,.83,0xff798a);
  box(lake,rose,-.83,.055,.89,.85,.05,.76);
  for(let i=0;i<3;i++) box(lake,cream,-1.13+.28*i,.085,.89,.09,.012,.75);
  box(lake,0xc96f35,-.91,.24,.85,.36,.31,.34);
  shape(lake,new THREE.TorusGeometry(.14,.033,6,18),gold,-.91,.4,.85);

  // A striped patisserie and oversized scoops.
  const cafe = islands[3];
  box(cafe,0xffd597,0,.83,-.3,2.25,1.66,1.52);
  box(cafe,plum,0,.62,.48,.55,1.24,.09);
  for(const side of [-1,1]) box(cafe,0x56d0d9,side*.69,.8,.49,.55,.71,.08);
  for(let i=-4;i<=4;i++){
    const c=i%2?cream:rose;
    box(cafe,c,i*.28,1.65,.1,.281,.14,1.95).rotation.x=.24;
    puff(cafe,c,i*.28,1.36,1.02,.145,.15,.12);
  }
  shape(cafe,new THREE.TorusGeometry(.51,.22,12,32),0xb95f38,0,2.36,-.21);
  shape(cafe,new THREE.TorusGeometry(.51,.198,12,32),rose,0,2.38,-.13);
  for(let i=0;i<13;i++){
    const a=i*2.4;
    box(cafe,i%2?gold:cream,.51*Math.sin(a),2.38+.51*Math.cos(a),.07,.14,.05,.05).rotation.z=a;
  }
  for(const side of [-1,1]){
    drum(cafe,0xef9743,side*1.39,.48,.73,.29,0,.88);
    puff(cafe,side===1?mint:rose,side*1.39,.95,.73,.34);
    puff(cafe,cream,side*1.39,1.31,.73,.23);
  }

  const movie = islands[4];
  box(movie,plum,0,1.45,-.58,2.97,1.96,.15);
  box(movie,0x3b387e,0,1.45,-.49,2.75,1.76,.04);
  puff(movie,cream,.57,1.77,-.43,.41,.41,.02);
  for(let i=0;i<12;i++){
    puff(movie,gold,1.2*Math.sin(i*7),1.5+.7*Math.cos(i*11),-.45,.04);
  }
  for(const side of [-1,1]){
    drum(movie,0x7265bb,side*.57,.99,-.43,0,.79,.82,6).scale.z=.07;
    box(movie,plum,side*1.21,.28,-.58,.1,.56,.1);
    const chair = group(movie,side*.5,0,.88);
    box(chair,rose,0,.26,0,.92,.42,.67);
    box(chair,0xc52562,0,.6,.32,.96,.85,.2);
    for(const s of [-1,1]) box(chair,0xfd769d,s*.45,.48,0,.15,.17,.67);
    tree(movie,side*1.52,0,.68);
  }

  const studio = islands[5];
  for(const side of [-1,1]) rod(studio,0x93482a,[side*.98,0,0],[0,2.89,0],.085);
  box(studio,0x9e4d27,0,1.62,0,2.15,1.85,.2);
  box(studio,cream,0,1.62,.12,1.96,1.69,.07);
  puff(studio,gold,.44,2,.18,.3,.3,.02);
  puff(studio,mint,-.25,1.24,.19,.7,.38,.02);
  puff(studio,0x5694d1,.33,1.09,.2,.61,.23,.02);
  for(const side of [-1,1]){
    const pot=group(studio,side*1.17,0,.78);
    puff(pot,side===1?0x409eea:rose,0,.41,0,.37,.48,.37);
    drum(pot,cream,0,.83,0,.33,.29,.15);
    for(const j of [-1,1]){
      rod(pot,plum,[0,.79,0],[j*.28,1.59,0],.044);
      puff(pot,j===1?gold:mint,j*.28,1.62,0,.1,.18,.1);
    }
  }

  for(const side of [-1,1]){
    cloud(scene,side*3.8,1.6,-3,.65);
    cloud(scene,side*5,-.63,-4,.84);
    cloud(scene,side*8,1.2,-4,.84);
  }
  const starPoints=[];
  for(let i=1;i<=165;i++) starPoints.push(15*Math.sin(i*36.73),3.5*Math.cos(i*41.33),-6);
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position',new THREE.Float32BufferAttribute(starPoints,3));
  scene.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xffecac,size:.045})));

  let frame, target=0, position=0, last=0, time=0, dragStart=null;
  const gap=()=>Math.max(4.3,Math.min(7,camera.right*.66));
  function draw(){
    const spacing=gap();
    islands.forEach((g,i)=>{
      const n=islands.length;
      const delta=THREE.MathUtils.euclideanModulo(i-position+n/2,n)-n/2;
      const distance=Math.abs(delta);
      g.visible=distance < 2.5;
      g.position.set(delta*spacing, -.56 - .3*Math.min(1,distance) + Math.sin(time*1.35+i)*.065,0);
      g.rotation.set(.32,-.21 - .26*delta + Math.sin(time*.76)*.08,0);
      g.scale.setScalar(Math.max(.4,1-.39*distance));
    });
    wheel.rotation.z=time*.32;
    gondolas.forEach(g=>g.rotation.z=-wheel.rotation.z);
    renderer.render(scene,camera);
  }
  function resize(){
    const w=host.clientWidth, h=host.clientHeight;
    const half=Math.max(3.06,3.05*h/w);
    camera.top=half;
    camera.bottom=-half;
    camera.right=half*w/h;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    draw();
  }
  new ResizeObserver(resize).observe(host);
  function tick(now){
    frame=0;
    if (!host.closest('.screen.active')) return;
    const dt=Math.min(.055,(now-last)/1000);
    last=now;
    time+=dt;
    if (dragStart===null){
      position+=(target-position)*(1-Math.exp(-dt*14));
      if (Math.abs(target-position)<.001) position=target;
    }
    draw();
    frame=requestAnimationFrame(tick);
  }
  return {
    start(){
      resize();
      last=performance.now();
      if (!reduced && !frame) frame=requestAnimationFrame(tick);
    },
    drag(dx){
      // Convert CSS pixels to the same island spacing used by the camera.
      if (dragStart===null) dragStart=position;
      const step=gap()*host.clientWidth/(2*camera.right);
      const distance=Math.abs(dx)/step;
      // Resist pulling beyond the next island without losing contact.
      const travel=distance<=1 ? distance : 1+.12*Math.tanh((distance-1)/.12);
      position=dragStart-Math.sign(dx)*travel;
      if (reduced) draw();
    },
    move(index,direction){
      dragStart=null;
      const n=islands.length;
      target+=direction*THREE.MathUtils.euclideanModulo((index-target)*direction,n);
      if (reduced){ position=target; draw(); }
    }
  };
}
